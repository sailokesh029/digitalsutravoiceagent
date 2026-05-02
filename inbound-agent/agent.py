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
    "gemini_live_temperature": 0.7,
}

# Appended to every system prompt — keeps responses short which directly
# cuts perceived latency (less audio to generate = first word comes faster).
LATENCY_SUFFIX = (
    "\n\nRESPONSE RULES: Reply in 1 sentence. 2 sentences max. "
    "No filler words. One question at a time. Be direct."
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
    """Silero VAD — tight settings for minimum perceived latency."""
    if silero_plugin is None:
        logger.warning("livekit-plugins-silero not available — interruptions will be slower")
        return None
    return silero_plugin.VAD.load(
        min_speech_duration=0.05,
        # 150 ms of silence → declare end-of-speech.
        # Saves 50–100 ms vs the previous 200 ms threshold.
        min_silence_duration=0.15,
        activation_threshold=0.45,
        deactivation_threshold=0.30,
    )


def _build_realtime_input_config():
    """Tell Gemini's server-side VAD to end turns as quickly as possible."""
    try:
        return google_types.RealtimeInputConfig({
            "speech_config": {
                "voice_activity_detection": {
                    # Declare end-of-speech aggressively — the main server-side
                    # latency knob. Works alongside local Silero VAD.
                    "end_of_speech_sensitivity": "END_SENSITIVITY_HIGH",
                    "start_of_speech_sensitivity": "START_SENSITIVITY_HIGH",
                }
            }
        })
    except Exception as e:
        logger.warning("Could not build realtime_input_config: %s", e)
        return None


def build_realtime_model(config: dict):
    if google_plugin is None:
        raise RuntimeError("livekit-plugins-google is required to start the voice agent.")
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
    parts.append(LATENCY_SUFFIX)
    full_instructions = "\n\n".join(parts).strip()

    model = str(config.get("gemini_live_model") or DEFAULT_CONFIG["gemini_live_model"]).strip()
    voice = str(config.get("gemini_live_voice") or DEFAULT_CONFIG["gemini_live_voice"]).strip()
    temperature = config.get("gemini_live_temperature", DEFAULT_CONFIG["gemini_live_temperature"])
    try:
        temperature = float(temperature)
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
        # ── Latency optimisations ────────────────────────────────────────────
        # Disable Gemini's internal chain-of-thought "thinking" step.
        # This is the single largest latency reduction available —
        # thinking adds 500 ms–2 s before the first audio word is generated.
        thinking_config=google_types.ThinkingConfig(thinking_budget=0),
    )

    # Aggressive server-side VAD
    ric = _build_realtime_input_config()
    if ric is not None:
        kwargs["realtime_input_config"] = ric

    if language_raw:
        kwargs["language"] = language_raw

    logger.info(
        "Gemini Live: model=%s voice=%s language=%r temperature=%.1f thinking=disabled vad=high-sensitivity",
        model, voice, language_raw or "auto", temperature,
    )
    return google_plugin.realtime.RealtimeModel(**kwargs)


class InboundVoiceAgent(Agent):
    def __init__(self) -> None:
        super().__init__(instructions="")

    async def on_enter(self):
        self.session.generate_reply()


async def entrypoint(ctx: JobContext):
    config = read_config()
    logger.info("Worker joined room: %s", ctx.room.name)
    await ctx.connect()

    vad = build_vad()
    if vad:
        logger.info("Silero VAD loaded — silence=150ms, thinking=disabled, server-VAD=high-sensitivity")
    else:
        logger.warning("Running WITHOUT VAD — interruptions will feel sluggish")

    session = AgentSession(
        llm=build_realtime_model(config),
        vad=vad,
    )
    await session.start(
        agent=InboundVoiceAgent(),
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
