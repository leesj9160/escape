import os
import asyncio
from gtts import gTTS
import edge_tts
from openai import AsyncOpenAI
import functools

class TTSService:
    def __init__(self):
        self.output_dir = "data/audio"
        os.makedirs(self.output_dir, exist_ok=True)
        self.openai_client = None

    def get_openai_client(self):
        if not self.openai_client:
            self.openai_client = AsyncOpenAI(api_key=os.environ.get("OPENAI_API_KEY"))
        return self.openai_client

    async def generate_audio(self, text, sentence_index, book_id, engine="edge", voice=None):
        book_dir = os.path.join(self.output_dir, str(book_id))
        os.makedirs(book_dir, exist_ok=True)

        filename = f"{sentence_index}.mp3"
        filepath = os.path.join(book_dir, filename)

        if os.path.exists(filepath):
            return filepath

        if not text or not text.strip():
            return None

        # Determine language/voice if missing
        try:
            is_korean = any(ord(c) >= 0xAC00 and ord(c) <= 0xD7A3 for c in text[:50])
        except:
            is_korean = False

        # Ensure engine is a string and has a default
        if engine is None: engine = "gtts"

        # Initialize voice if None - BE EXPLICIT
        if voice is None:
             if engine == "edge":
                 voice = "ko-KR-SunHiNeural" if is_korean else "en-US-AriaNeural"
             elif engine == "openai":
                 voice = "alloy"
             else: # gtts default
                 voice = "ko" if is_korean else "en"

        # Explicitly ensure voice is string after initialization
        if not isinstance(voice, str):
             voice = "ko" if is_korean else "en"

        if engine == "edge":
            try:
                communicate = edge_tts.Communicate(text, voice)
                await communicate.save(filepath)
                return filepath
            except Exception as e:
                print(f"EdgeTTS failed: {e}. Falling back to gTTS.")
                engine = "gtts"
                voice = "ko" if is_korean else "en"

        if engine == "gtts":
            lang = "ko" if is_korean else "en"
            if voice in ["ko", "en"]: lang = voice

            try:
                tts = gTTS(text=text, lang=lang)
                loop = asyncio.get_running_loop()
                await loop.run_in_executor(None, functools.partial(tts.save, filepath))
                return filepath
            except Exception as e:
                print(f"gTTS failed: {e}")
                return None

        if engine == "openai":
            client = self.get_openai_client()
            try:
                openai_voice = voice if voice in ["alloy", "echo", "fable", "onyx", "nova", "shimmer"] else "alloy"
                if not openai_voice: openai_voice = "alloy"

                response = await client.audio.speech.create(
                    model="tts-1",
                    voice=openai_voice,
                    input=text
                )
                response.stream_to_file(filepath)
                return filepath
            except Exception as e:
                print(f"OpenAI TTS failed: {e}")
                return None

        return None

tts_service = TTSService()
