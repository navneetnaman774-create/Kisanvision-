import {
  type ApiRequest,
  type ApiResponse,
  type SupportedLang,
  enforceMethod,
  getAiClient,
  getJsonBody,
  getQueryParam,
  getRetriesForRequest,
  getTtsAiClient,
  sendApiError,
  withRetry,
} from "../server-lib/gemini.js";

const ALLOWED_AUDIO_MIMES = [
  "audio/webm",
  "audio/webm;codecs=opus",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
];

async function handleTranscribe(req: ApiRequest, res: ApiResponse) {
  const {
    audioBase64,
    mimeType = "audio/webm",
    language = "hinglish",
    locale = "hi-IN",
  } = getJsonBody<{
    audioBase64?: string;
    mimeType?: string;
    language?: SupportedLang;
    locale?: "hi-IN" | "en-IN";
  }>(req);

  if (!audioBase64 || typeof audioBase64 !== "string") {
    res.status(400).json({ error: "No audio recording received." });
    return;
  }

  const safeLocale = locale === "en-IN" ? "en-IN" : "hi-IN";
  const safeMime = ALLOWED_AUDIO_MIMES.includes(String(mimeType).toLowerCase())
    ? String(mimeType)
    : "audio/webm";

  const hint =
    language === "hi"
      ? `Transcribe this ${safeLocale} farmer's agricultural voice question accurately in pure Hindi (Devanagari script only). Return only the transcript.`
      : language === "hinglish"
        ? `Transcribe this ${safeLocale} farmer's agricultural voice question accurately in Roman Hindi (Hinglish). Return only the transcript.`
        : `Transcribe this ${safeLocale} agricultural voice question accurately in simple English. Return only the transcript.`;

  const ai = getAiClient();
  const response = await withRetry(
    () =>
      ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: audioBase64,
              },
            },
            { text: hint },
          ],
        },
      }),
    getRetriesForRequest(req)
  );

  res.status(200).json({ transcript: (response.text ?? "").trim() });
}

async function handleTts(req: ApiRequest, res: ApiResponse) {
  const {
    text,
    language = "hi",
    locale,
  } = getJsonBody<{
    text?: string;
    language?: SupportedLang;
    locale?: "hi-IN" | "en-IN";
  }>(req);

  const cleanText = String(text ?? "")
    .replace(/[*#_`]/g, "")
    .trim()
    .slice(0, 1200);
  if (!cleanText) {
    res.status(400).json({ error: "No text provided for voice guidance." });
    return;
  }

  const effectiveLocale = locale || (language === "en" ? "en-IN" : "hi-IN");

  const stylePrompt =
    effectiveLocale === "hi-IN"
      ? "Warm, clear, reassuring Indian agricultural extension advisor speaking natural hi-IN Hindi at a calm farmer-friendly pace"
      : "Warm, clear, reassuring Indian agricultural advisor speaking natural en-IN English at a steady pace";

  const ttsAi = getTtsAiClient();
  const response = await withRetry(
    () =>
      ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: stylePrompt,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      }),
    getRetriesForRequest(req)
  );

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

  if (!base64Audio) {
    res.status(502).json({ error: "Voice synthesis did not return audio." });
    return;
  }

  res.status(200).json({ audioBase64: base64Audio, mimeType: "audio/wav" });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, "POST")) return;

  try {
    const action = getQueryParam(req, "action").toLowerCase();
    const urlPath = (req.url ?? "").toLowerCase();

    if (action === "tts" || urlPath.endsWith("/tts") || urlPath.includes("/tts?")) {
      await handleTts(req, res);
      return;
    }

    await handleTranscribe(req, res);
  } catch (error) {
    sendApiError(res, error);
  }
}
