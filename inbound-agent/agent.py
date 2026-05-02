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
    """Load Silero VAD with tight settings for fast interruption detection."""
    if silero_plugin is None:
        logger.warning("livekit-plugins-silero not available — interruptions will be slower")
        return None
    return silero_plugin.VAD.load(
        # Detect speech start after just 50 ms of voice activity
        min_speech_duration=0.05,
        # Declare end-of-speech after 300 ms of silence (vs default ~500 ms)
        # This is the single biggest lever for perceived response latency
        min_silence_duration=0.3,
        # Standard sensitivity — catches speech reliably without false triggers
        activation_threshold=0.5,
        deactivation_threshold=0.35,
    )


def build_realtime_model(config: dict):
    if google_plugin is None:
        raise RuntimeError("livekit-plugins-google is required to start the voice agent.")
    api_key = str(os.environ.get("GOOGLE_API_KEY") or config.get("google_api_key") or "").strip()
    if not api_key:
        raise RuntimeError("Set GOOGLE_API_KEY so Gemini Live can connect.")

    instructions = str(config.get("agent_instructions") or "").strip()
    first_line = str(config.get("first_line") or DEFAULT_CONFIG["first_line"]).strip()
    if first_line:
        greeting_hint = (
            f"Start every call with this exact opening line: {first_line}\n"
            "After the greeting, listen and respond naturally. Keep answers short."
        )
        instructions = f"{instructions}\n\n{greeting_hint}".strip() if instructions else greeting_hint

    language_raw = str(config.get("gemini_live_language") or "").strip()
    model = str(config.get("gemini_live_model") or DEFAULT_CONFIG["gemini_live_model"]).strip()
    voice = str(config.get("gemini_live_voice") or DEFAULT_CONFIG["gemini_live_voice"]).strip()
    temperature = config.get("gemini_live_temperature", DEFAULT_CONFIG["gemini_live_temperature"])
    try:
        temperature = float(temperature)
    except (TypeError, ValueError):
        temperature = float(DEFAULT_CONFIG["gemini_live_temperature"])

    kwargs: dict = dict(
        api_key=api_key,
        model=model,
        voice=voice,
        temperature=temperature,
        instructions=instructions,
        modalities=[google_types.Modality.AUDIO],
    )
    if language_raw:
        kwargs["language"] = language_raw

    return google_plugin.realtime.RealtimeModel(**kwargs)


class InboundVoiceAgent(Agent):
    def __init__(self, config: dict) -> None:
        instructions = str(config.get("agent_instructions") or "").strip() or (
            "You are a concise, polite Indian inbound voice assistant. "
            "Keep replies short, ask one question at a time, and stay helpful."
        )
        self._first_line = str(config.get("first_line") or DEFAULT_CONFIG["first_line"]).strip()
        super().__init__(
            instructions=instructions,
            turn_handling={
                # Gemini Live uses its own server-side detection but local VAD
                # fires the interruption signal before Gemini even notices
                "turn_detection": "realtime_llm",
                "endpointing": {
                    "mode": "fixed",
                    # Start processing almost immediately after speech ends
                    "min_delay": 0.05,
                    "max_delay": 0.35,
                },
                "interruption": {
                    "enabled": True,
                    # Fire interruption as soon as any speech is detected
                    "min_duration": 0.05,
                    "min_words": 0,
                },
            },
        )

    async def on_enter(self):
        self.session.generate_reply()


async def entrypoint(ctx: JobContext):
    config = read_config()
    logger.info("Worker joined room: %s", ctx.room.name)
    await ctx.connect()

    vad = build_vad()
    if vad:
        logger.info("Silero VAD loaded — fast local interruption detection enabled")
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
