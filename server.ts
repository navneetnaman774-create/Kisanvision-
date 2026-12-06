import "dotenv/config";
import express, { type Request, type Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import type { ApiRequest, ApiResponse } from "./server-lib/gemini.js";
import advisorChatHandler from "./api/advisor-chat.ts";
import climateHandler from "./api/climate.ts";
import diagnoseHandler from "./api/diagnose.ts";
import fasalSalahHandler from "./api/fasal-salah.ts";
import keetIdentifyHandler from "./api/keet-identify.ts";
import locationHandler from "./api/location.ts";
import mandiBhavHandler from "./api/mandi-bhav.ts";
import soilHandler from "./api/soil.ts";
import translateContentHandler from "./api/translate-content.ts";
import voiceHandler from "./api/voice.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

type ServerlessHandler = (req: ApiRequest, res: ApiResponse) => Promise<void> | void;

function mount(handler: ServerlessHandler) {
  return async (req: Request, res: Response) => {
    await handler(req as unknown as ApiRequest, res as unknown as ApiResponse);
  };
}

const app = express();
app.use(express.json({ limit: "15mb" }));

// Local Express dev server mounts the exact same Vercel serverless handlers from /api
app.all("/api/diagnose", mount(diagnoseHandler));
app.all("/api/translate-content", mount(translateContentHandler));
app.all("/api/advisor-chat", mount(advisorChatHandler));
app.all("/api/mandi-bhav", mount(mandiBhavHandler));
app.all("/api/fasal-salah", mount(fasalSalahHandler));
app.all("/api/keet-identify", mount(keetIdentifyHandler));

app.all("/api/climate", mount(climateHandler));
app.all("/api/climate-ai-tips", mount(climateHandler));
app.all("/api/climate-advisory", mount(climateHandler));

app.all("/api/soil", mount(soilHandler));
app.all("/api/soil-card-ocr", mount(soilHandler));
app.all("/api/soil-plan", mount(soilHandler));

app.all("/api/voice", mount(voiceHandler));
app.all("/api/transcribe", mount(voiceHandler));
app.all("/api/tts", mount(voiceHandler));

app.all("/api/location", mount(locationHandler));
app.all("/api/geocode", mount(locationHandler));
app.all("/api/reverse-geocode", mount(locationHandler));
app.all("/api/ip-location", mount(locationHandler));

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`KisanVision server running at http://localhost:${PORT}`);
  });
}

startServer();
