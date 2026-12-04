import { useEffect, useRef, useState } from "react";
import {
  generateSpeech,
  languages,
  sourceLanguages,
  translateText,
  type LanguageCode,
  type SourceLanguageCode,
} from "./api";

const MAX_CHARACTERS = 1000;

function App() {
  const [sourceLanguage, setSourceLanguage] =
    useState<SourceLanguageCode>("en");
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>("hi");
  const [input, setInput] = useState("");
  const [translation, setTranslation] = useState("");
  const [isTranslating, setIsTranslating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioUrlRef = useRef("");
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const target = languages.find((language) => language.code === targetLanguage)!;
  const source = sourceLanguages.find(
    (language) => language.code === sourceLanguage,
  )!;

  useEffect(
    () => () => {
      recognitionRef.current?.stop();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    },
    [],
  );

  function updateInput(value: string) {
    setInput(value.slice(0, MAX_CHARACTERS));
    setError("");
    setNotice("");
  }

  async function handleTranslate() {
    if (!input.trim()) {
      setError("Add a message first, then translate it.");
      return;
    }

    setError("");
    setNotice("");
    setIsTranslating(true);
    try {
      const result = await translateText(
        input.trim(),
        sourceLanguage,
        targetLanguage,
      );
      setTranslation(result);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Translation failed. Please try again.",
      );
    } finally {
      setIsTranslating(false);
    }
  }

  function handleSwapLanguages() {
    if (sourceLanguage === "auto") {
      setNotice("Choose a source language before swapping.");
      return;
    }
    setSourceLanguage(targetLanguage);
    setTargetLanguage(sourceLanguage);
    setInput(translation || input);
    setTranslation("");
    setNotice("");
  }

  function handleRecord() {
    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      setError(
        "Speech recognition is not available in this browser. Try a recent version of Chrome or Edge.",
      );
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const recognition = new Recognition();
    const selectedSource = languages.find(
      (language) => language.code === sourceLanguage,
    );
    recognition.lang = selectedSource?.speechLocale ?? "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index++) {
        transcript += event.results[index][0].transcript;
      }
      if (transcript) updateInput(transcript);
    };
    recognition.onerror = (event) => {
      setError(
        event.error === "not-allowed"
          ? "Allow microphone access in your browser to record a message."
          : "We couldn't transcribe that recording. Please try again.",
      );
      setIsRecording(false);
    };
    recognition.onend = () => setIsRecording(false);

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setError("");
      setNotice("");
      setIsRecording(true);
    } catch {
      setError("The microphone could not be started. Please try again.");
      setIsRecording(false);
    }
  }

  async function handleSpeech() {
    if (!translation) return;
    setError("");
    setIsSpeaking(true);
    try {
      const audio = await generateSpeech(translation, targetLanguage);
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = URL.createObjectURL(audio);
      if (audioRef.current) {
        audioRef.current.src = audioUrlRef.current;
        await audioRef.current.play();
        setIsPlaying(true);
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Audio generation failed. Please try again.",
      );
    } finally {
      setIsSpeaking(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(translation);
      setNotice("Translation copied to clipboard.");
      setError("");
    } catch {
      setError("Clipboard access is unavailable in this browser.");
    }
  }

  function handleDownload() {
    const file = new Blob([translation], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bhashalink-${targetLanguage}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="BhashaLink home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
          </span>
          <span className="brand-name">bhasha<span>link</span></span>
        </a>
        <span className="topbar-note">
          <span className="status-dot" /> Made for every voice
        </span>
      </header>

      <section className="hero">
        <div className="eyebrow"><span /> YOUR WORDS, EVERYWHERE</div>
        <h1>Words bring us <span>closer.</span></h1>
        <p>Say it your way. We’ll help it find its way to someone else.</p>
        <div className="language-chips" aria-label="Available languages">
          {languages.map((language) => (
            <span className="language-chip" key={language.code}>
              {language.nativeName}
            </span>
          ))}
        </div>
      </section>

      <section className="translator" aria-label="Translator">
        <div className="language-bar">
          <label className="language-select">
            <span>FROM</span>
            <select
              value={sourceLanguage}
              onChange={(event) =>
                setSourceLanguage(event.target.value as SourceLanguageCode)
              }
              aria-label="Source language"
            >
              {sourceLanguages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="swap-button"
            type="button"
            onClick={handleSwapLanguages}
            aria-label="Swap source and target languages"
            title="Swap languages"
          >
            ⇄
          </button>
          <label className="language-select language-select-right">
            <span>TO</span>
            <select
              value={targetLanguage}
              onChange={(event) =>
                setTargetLanguage(event.target.value as LanguageCode)
              }
              aria-label="Target language"
            >
              {languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.name}
                </option>
              ))}
            </select>
          </label>
          <span className="secure-label"><span /> READY WHEN YOU ARE</span>
        </div>

        <div className="translation-panels">
          <section className="text-panel input-panel" aria-label="Your message">
            <div className="panel-heading">
              <span className="panel-icon input-icon" aria-hidden="true">Aa</span>
              <span>Your message</span>
            </div>
            <textarea
              value={input}
              onChange={(event) => updateInput(event.target.value)}
              placeholder="Type something you’d like to say..."
              maxLength={MAX_CHARACTERS}
              aria-label="Message to translate"
            />
            <div className="panel-footer">
              <span className="character-count">
                {input.length.toLocaleString()} / {MAX_CHARACTERS.toLocaleString()}
              </span>
              <button
                type="button"
                className={`record-button${isRecording ? " is-recording" : ""}`}
                onClick={handleRecord}
                aria-pressed={isRecording}
              >
                <span className="mic-icon" aria-hidden="true">●</span>
                {isRecording ? "Stop recording" : "Record voice"}
              </button>
            </div>
          </section>

          <div className="panel-divider" aria-hidden="true">
            <span>↓</span>
          </div>

          <section className="text-panel output-panel" aria-label="Translation">
            <div className="panel-heading">
              <span className="panel-icon output-icon" aria-hidden="true">文</span>
              <span>Your translation</span>
              <span className="output-language">{target.nativeName}</span>
            </div>
            <div className={`translation-text${translation ? "" : " is-empty"}`} aria-live="polite">
              {translation || "Your translation will appear here..."}
            </div>
            {translation && (
              <div className="output-actions">
                <button type="button" className="icon-action" onClick={handleCopy} aria-label="Copy translation" title="Copy translation">
                  <CopyIcon />
                </button>
                <button type="button" className="icon-action" onClick={handleDownload} aria-label="Download translation" title="Download translation">
                  <DownloadIcon />
                </button>
                <button
                  type="button"
                  className={`icon-action${isPlaying ? " is-active" : ""}`}
                  onClick={handleSpeech}
                  disabled={isSpeaking}
                  aria-label={isSpeaking ? "Generating audio" : "Listen to translation"}
                  title="Listen to translation"
                >
                  {isSpeaking ? <span className="spinner small-spinner" /> : <SpeakerIcon />}
                </button>
              </div>
            )}
          </section>
        </div>

        <div className="translate-row">
          <div className="message-area" aria-live="polite">
            {error && <span className="error-message">{error}</span>}
            {!error && notice && <span className="notice-message">{notice}</span>}
            {!error && !notice && (
              <span className="connection-note"><span /> Translation works best online</span>
            )}
          </div>
          <button
            type="button"
            className="translate-button"
            onClick={handleTranslate}
            disabled={isTranslating || !input.trim()}
          >
            {isTranslating ? (
              <>
                <span className="spinner" /> Finding the words...
              </>
            ) : (
              <>
                Translate <span aria-hidden="true">↗</span>
              </>
            )}
          </button>
        </div>
      </section>

      <footer className="page-footer">
        <span>Built on the belief that every language deserves to be heard.</span>
        <span><span className="footer-heart">♥</span> भारत से, दिल से</span>
      </footer>
      <audio
        ref={audioRef}
        className="visually-hidden"
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />
      <span className="visually-hidden">Source language: {source.name}</span>
    </main>
  );
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13" />
    </svg>
  );
}

export default App;
