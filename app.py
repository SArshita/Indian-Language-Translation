import io
import logging
import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from gtts import gTTS
from pydantic import BaseModel, Field
from sarvamai import SarvamAI

logger = logging.getLogger(__name__)

LanguageCode = Literal["en", "hi", "mr", "bn", "kn", "te", "ta"]
SourceLanguageCode = Literal["auto", "en", "hi", "mr", "bn", "kn", "te", "ta"]
SARVAM_LANGUAGE_CODES = {
    "en": "en-IN",
    "hi": "hi-IN",
    "mr": "mr-IN",
    "bn": "bn-IN",
    "kn": "kn-IN",
    "te": "te-IN",
    "ta": "ta-IN",
}

app = FastAPI(title="BhashaLink API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class TranslationRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    source_language: SourceLanguageCode
    target_language: LanguageCode


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    language: LanguageCode


class TranslationResponse(BaseModel):
    translated_text: str


@lru_cache(maxsize=1)
def _get_sarvam_client() -> SarvamAI:
    api_key = os.environ.get("SARVAM_API_KEY")
    if not api_key or not api_key.strip():
        env_file = Path(__file__).with_name(".env")
        if env_file.is_file():
            for line in env_file.read_text(encoding="utf-8").splitlines():
                name, separator, value = line.partition("=")
                if separator and name.strip() == "SARVAM_API_KEY":
                    api_key = value.strip()
                    if api_key:
                        os.environ["SARVAM_API_KEY"] = api_key
                    break
    if not api_key or not api_key.strip():
        raise HTTPException(
            status_code=503,
            detail="Sarvam translation is not configured. Set SARVAM_API_KEY in .env.",
        )
    return SarvamAI(api_subscription_key=api_key)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/translate", response_model=TranslationResponse)
def translate(request: TranslationRequest) -> TranslationResponse:
    if request.source_language == request.target_language:
        return TranslationResponse(translated_text=request.text)

    client = _get_sarvam_client()
    try:
        response = client.text.translate(
            input=request.text,
            source_language_code=(
                "auto"
                if request.source_language == "auto"
                else SARVAM_LANGUAGE_CODES[request.source_language]
            ),
            target_language_code=SARVAM_LANGUAGE_CODES[request.target_language],
            model="mayura:v1",
        )
    except Exception as error:
        logger.exception("Translation provider request failed")
        raise HTTPException(
            status_code=502,
            detail="The translation service is unavailable. Please try again.",
        ) from error

    translated_text = response.translated_text
    if not translated_text:
        raise HTTPException(
            status_code=502,
            detail="The translation service returned an empty result.",
        )
    return TranslationResponse(translated_text=translated_text)


@app.post("/api/speech")
def generate_speech(request: SpeechRequest) -> Response:
    audio = io.BytesIO()
    try:
        gTTS(text=request.text, lang=request.language).write_to_fp(audio)
    except Exception as error:
        logger.exception("Speech provider request failed")
        raise HTTPException(
            status_code=502,
            detail="The speech service is unavailable. Please try again.",
        ) from error

    return Response(
        content=audio.getvalue(),
        media_type="audio/mpeg",
        headers={"Content-Disposition": "inline; filename=translated-speech.mp3"},
    )
