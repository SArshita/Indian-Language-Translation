import unittest
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError

import app


class TranslationApiTests(unittest.TestCase):
    @patch("app._get_sarvam_client")
    def test_translate_uses_sarvam_language_codes(self, client_factory: object) -> None:
        client = client_factory.return_value
        client.text.translate.return_value.translated_text = "नमस्ते"

        result = app.translate(
            app.TranslationRequest(
                text="Hello",
                source_language="en",
                target_language="hi",
            )
        )

        self.assertEqual(result.translated_text, "नमस्ते")
        client.text.translate.assert_called_once_with(
            input="Hello",
            source_language_code="en-IN",
            target_language_code="hi-IN",
            model="mayura:v1",
        )

    @patch("app._get_sarvam_client")
    def test_auto_detect_uses_sarvam_auto_source_code(
        self, client_factory: object
    ) -> None:
        client = client_factory.return_value
        client.text.translate.return_value.translated_text = "नमस्ते"

        app.translate(
            app.TranslationRequest(
                text="Hello",
                source_language="auto",
                target_language="hi",
            )
        )

        client.text.translate.assert_called_once_with(
            input="Hello",
            source_language_code="auto",
            target_language_code="hi-IN",
            model="mayura:v1",
        )

    @patch("app._get_sarvam_client")
    def test_same_language_returns_original_text(self, client_factory: object) -> None:
        result = app.translate(
            app.TranslationRequest(
                text="Hello",
                source_language="en",
                target_language="en",
            )
        )

        self.assertEqual(result.translated_text, "Hello")
        client_factory.assert_not_called()

    @patch("app._get_sarvam_client")
    def test_provider_failure_returns_gateway_error(
        self, client_factory: object
    ) -> None:
        client_factory.return_value.text.translate.side_effect = RuntimeError(
            "provider unavailable"
        )

        with self.assertRaises(HTTPException) as raised:
            app.translate(
                app.TranslationRequest(
                    text="Hello",
                    source_language="en",
                    target_language="hi",
                )
            )

        self.assertEqual(raised.exception.status_code, 502)

    @patch("app.Path.is_file", return_value=False)
    @patch("app.os.environ.get", return_value=None)
    def test_missing_api_key_returns_service_unavailable(
        self, getenv_mock: object, env_file_mock: object
    ) -> None:
        app._get_sarvam_client.cache_clear()
        with self.assertRaises(HTTPException) as raised:
            app._get_sarvam_client()

        self.assertEqual(raised.exception.status_code, 503)
        getenv_mock.assert_called_once_with("SARVAM_API_KEY")
        env_file_mock.assert_called_once()
        app._get_sarvam_client.cache_clear()

    def test_translation_rejects_empty_or_unsupported_input(self) -> None:
        with self.assertRaises(ValidationError):
            app.TranslationRequest(
                text="",
                source_language="en",
                target_language="hi",
            )
        with self.assertRaises(ValidationError):
            app.TranslationRequest(
                text="Hello",
                source_language="en",
                target_language="fr",
            )
        with self.assertRaises(ValidationError):
            app.TranslationRequest(
                text="x" * 1001,
                source_language="en",
                target_language="hi",
            )

    @patch("app.gTTS")
    def test_speech_returns_an_mp3_response(self, speech_mock: object) -> None:
        speech_mock.return_value.write_to_fp.side_effect = (
            lambda output: output.write(b"audio bytes")
        )

        response = app.generate_speech(
            app.SpeechRequest(text="नमस्ते", language="hi")
        )

        self.assertEqual(response.media_type, "audio/mpeg")
        self.assertEqual(response.body, b"audio bytes")
        speech_mock.assert_called_once_with(text="नमस्ते", lang="hi")


if __name__ == "__main__":
    unittest.main()
