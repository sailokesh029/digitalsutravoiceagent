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
    "first_line": "Namaste! This is Aryan from Digital Sutra AI. We help businesses automate with AI. May I ask what kind of business you run?",
    "agent_instructions": "",
    "gemini_live_model": "gemini-2.5-flash-native-audio-preview-12-2025",
    "gemini_live_voice": "Puck",
    "gemini_live_language": "",
    "gemini_live_temperature": 0.8,
}

# Core latency instruction appended to every system prompt.
# Keeping responses short is the single biggest lever for perceived latency —
# shorter text = less audio to synthesise = first audio chunk arrives faster.
LATENCY_INSTRUCTION = (
    "\n\nSPEED RULES (follow strictly):\n"
    "- Reply in 1 sentence whenever possible. 2 sentences maximum.\n"
    "- Never explain, never list — just answer directly.\n"
    "- If you need more info, ask only ONE short question.\n"
    "- Cut filler words: no 'certainly', 'of course', 'great question'.\n"
    "- Think fast, speak fast."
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
    """Silero VAD — tightly tuned for minimum perceived response latency."""
    if silero_plugin is None:
        logger.warning("livekit-plugins-silero not available — interruptions will be slower")
        return None
    return silero_plugin.VAD.load(
        # Declare speech start after 50 ms — fast enough not to clip words
        min_speech_duration=0.05,
        # Declare end-of-speech after only 200 ms of silence.
        # This is tighter than the default (~500 ms) and cuts perceived latency
        # by up to 300 ms without causing false end-of-speech triggers for
        # normal conversational pauses.
        min_silence_duration=0.2,
        # High enough to catch real speech, low enough to avoid false positives
        activation_threshold=0.45,
        deactivation_threshold=0.30,
    )


def build_realtime_model(config: dict):
    if google_plugin is None:
        raise RuntimeError("livekit-plugins-google is required to start the voice agent.")
    api_key = str(os.environ.get("GOOGLE_API_KEY") or config.get("google_api_key") or "").strip()
    if not api_key:
        raise RuntimeError("Set GOOGLE_API_KEY so Gemini Live can connect.")

    instructions = str(config.get("agent_instructions") or "").strip()
    first_line = str(config.get("first_line") or DEFAULT_CONFIG["first_line"]).strip()

    # Build language mixing instruction from saved preset note
    lang_note = str(config.get("lang_note") or "").strip()

    # Compose system prompt:  user instructions + language note + latency rules
    parts = []
    if instructions:
        parts.append(instructions)
    if lang_note:
        parts.append(f"LANGUAGE STYLE: {lang_note}")
    if first_line:
        parts.append(
            f"OPENING LINE: Start every call with exactly: {first_line}\n"
            "After greeting, listen and respond naturally."
        )
    parts.append(LATENCY_INSTRUCTION)

    full_instructions = "\n\n".join(parts).strip()

    model = str(config.get("gemini_live_model") or DEFAULT_CONFIG["gemini_live_model"]).strip()
    voice = str(config.get("gemini_live_voice") or DEFAULT_CONFIG["gemini_live_voice"]).strip()
    temperature = config.get("gemini_live_temperature", DEFAULT_CONFIG["gemini_live_temperature"])
    try:
        temperature = float(temperature)
    except (TypeError, ValueError):
        temperature = float(DEFAULT_CONFIG["gemini_live_temperature"])

    # gemini_live_language: empty string = multilingual auto-detect (recommended).
    # A specific code like "en-IN" forces that language and disables code-switching.
    language_raw = str(config.get("gemini_live_language") or "").strip()

    kwargs: dict = dict(
        api_key=api_key,
        model=model,
        voice=voice,
        temperature=temperature,
        instructions=full_instructions,
        modalities=[google_types.Modality.AUDIO],
    )
    if language_raw:
        kwargs["language"] = language_raw

    logger.info("Gemini Live model=%s voice=%s language=%r", model, voice, language_raw or "auto")
    return google_plugin.realtime.RealtimeModel(**kwargs)


class InboundVoiceAgent(Agent):
    def __init__(self, config: dict) -> None:
        instructions = str(config.get("agent_instructions") or "").strip() or (
            "You are a concise, polite Indian inbound voice assistant. "
            "Keep replies to 1–2 short sentences. Ask one question at a time."
        )
        self._first_line = str(config.get("first_line") or DEFAULT_CONFIG["first_line"]).strip()
        super().__init__(instructions=instructions)

    async def on_enter(self):
        self.session.generate_reply()


async def entrypoint(ctx: JobContext):
    config = read_config()
    logger.info("Worker joined room: %s", ctx.room.name)
    await ctx.connect()

    vad = build_vad()
    if vad:
        logger.info("Silero VAD loaded — silence threshold=200ms, fast interruption enabled")
    else:
        logger.warning("Running WITHOUT VAD — interruptions will feel sluggish")

    session = AgentSession(
        llm=build_realtime_model(config),
        vad=vad,
    )
    await session.start(
        agent=InboundVoiceAgent(config),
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
