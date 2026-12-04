export type LanguageCode = "en" | "hi" | "mr" | "bn" | "kn" | "te" | "ta";
export type SourceLanguageCode = LanguageCode | "auto";

export interface Language {
  code: LanguageCode;
  name: string;
  nativeName: string;
  speechLocale: string;
}

export const languages: Language[] = [
  { code: "en", name: "English", nativeName: "English", speechLocale: "en-IN" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", speechLocale: "hi-IN" },
  { code: "mr", name: "Marathi", nativeName: "मराठी", speechLocale: "mr-IN" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", speechLocale: "bn-IN" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", speechLocale: "kn-IN" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", speechLocale: "te-IN" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", speechLocale: "ta-IN" },
];

export const sourceLanguages = [
  { code: "auto" as const, name: "Detect language", nativeName: "Auto-detect" },
  ...languages.map(({ code, name, nativeName }) => ({ code, name, nativeName })),
];

interface TranslationResponse {
  translated_text: string;
}

async function getError(response: Response): Promise<Error> {
  try {
    const body: { detail?: string } = await response.json();
    return new Error(body.detail ?? "Something went wrong. Please try again.");
  } catch {
    return new Error("Something went wrong. Please try again.");
  }
}

export async function translateText(
  text: string,
  sourceLanguage: SourceLanguageCode,
  targetLanguage: LanguageCode,
): Promise<string> {
  const response = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      source_language: sourceLanguage,
      target_language: targetLanguage,
    }),
  });

  if (!response.ok) {
    throw await getError(response);
  }

  const result = (await response.json()) as TranslationResponse;
  return result.translated_text;
}

export async function generateSpeech(
  text: string,
  language: LanguageCode,
): Promise<Blob> {
  const response = await fetch("/api/speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language }),
  });

  if (!response.ok) {
    throw await getError(response);
  }

  return response.blob();
}
