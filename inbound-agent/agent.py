import json
import logging
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from google.genai import types as google_types


def _bootstrap_venv() -> None:
    project_dir = Path(__file__).resolve().parent
    venv_python = project_dir / ".venv" / "Scripts" / "python.exe"
    if not venv_python.exists():
        return
    try:
        current_python = Path(sys.executable).resolve()
        target_python = venv_python.resolve()
    except Exception:
        return
    if current_python == target_python:
        return
    os.execv(str(target_python), [str(target_python), str(Path(__file__).resolve()), *sys.argv[1:]])


_bootstrap_venv()
load_dotenv()

from livekit.agents import JobContext, WorkerOptions, cli
from livekit.agents.voice import Agent, AgentSession

try:
    from livekit.plugins import google as google_plugin
except ImportError:
    google_plugin = None

try:
    from livekit.plugins import silero as silero_plugin
except ImportError:
    silero_plugin = None


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("voice-agent")

CONFIG_FILE = Path(__file__).resolve().parent / "config.json"
DEFAULT_CONFIG = {
    "first_line": "Namaste! Main Aryan hoon Digital Sutra AI se — hum businesses ko AI se automate karte hain. Aapka kya business hai?",
    "agent_instructions": "",
    "gemini_live_model": "gemini-2.5-flash-native-audio-preview-12-2025",
    "gemini_live_voice": "Puck",
    "gemini_live_language": "",
    "gemini_live_temperature": 0.8,
}

CONVERSATION_STYLE = (
    "\n\nCONVERSATION STYLE: Sound warm and natural — like a friendly, confident "
    "Indian sales professional on a phone call. Keep each reply to 1-2 short sentences. "
    "Brief warm phrases like 'Sure!', 'Absolutely!', 'Got it!' are welcome before answering. "
    "Never give lists or long explanations. Ask only one question at a time."
)


def read_config() -> dict:
    if not CONFIG_FILE.exists():
        return dict(DEFAULT_CONFIG)
    try:
        data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    except Exception:
        return dict(DEFAULT_CONFIG)
    merged = dict(DEFAULT_CONFIG)
    merged.update({k: v for k, v in data.items() if v is not None})
    return merged


def build_vad():
    """Silero VAD — balanced settings that work well for Indian speech rhythms."""
    if silero_plugin is None:
        logger.warning("livekit-plugins-silero not available — interruptions will be slower")
        return None
    return silero_plugin.VAD.load(
        # 150 ms of confirmed speech before treating it as real speech.
        # This prevents a short cough, click, or background noise spike
        # from being classified as user speech and triggering a turn.
        min_speech_duration=0.15,
        # 300 ms of silence → end of speech. Slightly looser than 250ms to
        # avoid cutting off sentences that have a natural mid-thought pause.
        min_silence_duration=0.30,
        # High activation threshold → more resistant to background noise.
        # 0.65 means the model needs to be 65% confident it's hearing speech
        # before activating. Default is 0.5; 0.45 was too sensitive.
        activation_threshold=0.65,
        deactivation_threshold=0.45,
    )


def build_realtime_model(config: dict):
    if google_plugin is None:
        raise RuntimeError("livekit-plugins-google is required.")
    api_key = str(os.environ.get("GOOGLE_API_KEY") or config.get("google_api_key") or "").strip()
    if not api_key:
        raise RuntimeError("Set GOOGLE_API_KEY so Gemini Live can connect.")

    instructions = str(config.get("agent_instructions") or "").strip()
    first_line = str(config.get("first_line") or DEFAULT_CONFIG["first_line"]).strip()
    lang_note = str(config.get("lang_note") or "").strip()

    parts = []
    if instructions:
        parts.append(instructions)
    if lang_note:
        parts.append(f"LANGUAGE: {lang_note}")
    if first_line:
        parts.append(f"OPENING: Start every call with: {first_line}")
    parts.append(CONVERSATION_STYLE)
    full_instructions = "\n\n".join(parts).strip()

    model = str(config.get("gemini_live_model") or DEFAULT_CONFIG["gemini_live_model"]).strip()
    voice = str(config.get("gemini_live_voice") or DEFAULT_CONFIG["gemini_live_voice"]).strip()
    try:
        temperature = float(config.get("gemini_live_temperature", DEFAULT_CONFIG["gemini_live_temperature"]))
    except (TypeError, ValueError):
        temperature = float(DEFAULT_CONFIG["gemini_live_temperature"])
    language_raw = str(config.get("gemini_live_language") or "").strip()

    kwargs: dict = dict(
        api_key=api_key,
        model=model,
        voice=voice,
        temperature=temperature,
        instructions=full_instructions,
        modalities=[google_types.Modality.AUDIO],
        # Disable internal chain-of-thought "thinking".
        # Gemini 2.5 Flash's thinking step adds 500 ms–2 s of invisible
        # delay before the first audio word. Budget=0 removes it entirely.
        thinking_config=google_types.ThinkingConfig(thinking_budget=0),
    )
    if language_raw:
        kwargs["language"] = language_raw

    logger.info(
        "Gemini Live: model=%s voice=%s language=%r temperature=%.1f thinking=OFF",
        model, voice, language_raw or "auto", temperature,
    )
    return google_plugin.realtime.RealtimeModel(**kwargs)


class InboundVoiceAgent(Agent):
    """Thin wrapper — all instructions live in the RealtimeModel system prompt."""

    def __init__(self, instructions: str) -> None:
        # Pass the same full instructions so Agent and RealtimeModel are in sync.
        # Passing empty string here would wipe out the system prompt.
        super().__init__(instructions=instructions)

    async def on_enter(self):
        self.session.generate_reply()


def _build_instructions(config: dict) -> str:
    """Build the full system prompt (same logic as build_realtime_model)."""
    instructions = str(config.get("agent_instructions") or "").strip()
    first_line = str(config.get("first_line") or DEFAULT_CONFIG["first_line"]).strip()
    lang_note = str(config.get("lang_note") or "").strip()
    parts = []
    if instructions:
        parts.append(instructions)
    if lang_note:
        parts.append(f"LANGUAGE: {lang_note}")
    if first_line:
        parts.append(f"OPENING: Start every call with: {first_line}")
    parts.append(CONVERSATION_STYLE)
    return "\n\n".join(parts).strip()


async def entrypoint(ctx: JobContext):
    config = read_config()
    logger.info("Worker joined room: %s", ctx.room.name)
    await ctx.connect()

    vad = build_vad()
    if vad:
        logger.info("Silero VAD: silence=250ms, thinking=OFF")

    full_instructions = _build_instructions(config)

    # ── Build turn-handling from config ─────────────────────────────────────
    # Read every interruption knob from config so the dashboard can control
    # them without a code deploy.
    allow_interruptions = bool(config.get("allow_interruptions", True))
    interruption_mode = str(config.get("interruption_mode", "adaptive"))
    # min_interruption_duration: how long sound must be continuous before it
    # counts as a real interruption. Low values (0.18s) let background noise
    # (fans, traffic, door sounds) stop the agent. 0.8s filters almost all
    # ambient noise while still catching genuine "wait" / "hold on" phrases.
    min_interruption_duration = float(config.get("min_interruption_duration", 0.8))
    resume_false_interruption = bool(config.get("resume_false_interruption", True))
    false_interruption_timeout = float(config.get("false_interruption_timeout", 2.0))
    max_endpointing_delay = float(config.get("max_endpointing_delay", 0.5))

    # aec_warmup_duration: how long after the agent STARTS speaking that user
    # audio is ignored for interruption purposes (echo cancellation window).
    # 0.5s was too short — any noise in the first 0.5s stopped the agent.
    # 2.0s gives enough time for AEC to stabilise without blocking the user.
    aec_warmup = float(config.get("aec_warmup_duration", 2.0))

    session = AgentSession(
        llm=build_realtime_model(config),
        vad=vad,
        turn_handling={
            # min_delay=0.0 removes the hidden 500ms wait on top of VAD.
            "endpointing": {"min_delay": 0.0, "max_delay": max_endpointing_delay},
            "interruption": {
                "enabled": allow_interruptions,
                # "adaptive" uses ML to distinguish real speech from noise.
                # "vad" (old default) stops on ANY sound — fans, traffic, etc.
                "mode": interruption_mode,
                "min_duration": min_interruption_duration,
                "resume_false_interruption": resume_false_interruption,
                "false_interruption_timeout": false_interruption_timeout,
            },
        },
        aec_warmup_duration=aec_warmup,
    )
    logger.info(
        "Session: interruption=mode:%s min_dur:%.2fs aec_warmup:%.1fs",
        interruption_mode, min_interruption_duration, aec_warmup,
    )
    await session.start(
        agent=InboundVoiceAgent(instructions=full_instructions),
        room=ctx.room,
    )


if __name__ == "__main__":
    worker_host = str(os.environ.get("AGENT_HOST") or "0.0.0.0").strip() or "0.0.0.0"
    worker_port = int(str(os.environ.get("AGENT_PORT") or "8081"))
    cli.run_app(
        WorkerOptions(
            entrypoint_fnc=entrypoint,
            agent_name="inbound-voice-agent",
            host=worker_host,
            port=worker_port,
        )
    )
