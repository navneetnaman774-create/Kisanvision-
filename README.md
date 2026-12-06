# KisanVision

AI-powered Indian smallholder farming assistant with Crop Doctor, Weather & Smart Irrigation, Voice Advisor, Mandi Bhav, Fasal Salah, Keet Pehchan, Soil Health Card, Kharch & Munafa, and Field Log in English, Hindi (हिन्दी), and Hinglish (HI-EN).

## Architecture (Vercel Ready)

- **Frontend**: Vite + React + TypeScript + Tailwind CSS (`dist/` output). Calls backend endpoints using relative `fetch("/api/...")`.
- **Serverless API (`/api/*.ts`)**: 10 Vercel serverless functions (compatible with the Vercel Hobby free plan limit of 12 functions) using shared server helpers in `/server-lib/gemini.js`:
  - `/api/diagnose` — Any-plant disease & pest diagnosis (up to 3 photos)
  - `/api/advisor-chat` — Location-aware multilingual Kisan advisor
  - `/api/translate-content` — Instant re-translation of existing results across EN / हिन्दी / HI-EN
  - `/api/mandi-bhav` — District/state APMC mandi rates
  - `/api/fasal-salah` — Season & water-aware top 3 crop recommendations
  - `/api/keet-identify` — Harmful pest vs. beneficial insect identification
  - `/api/climate` — Rewritten from `/api/climate-ai-tips` and `/api/climate-advisory`
  - `/api/soil` — Rewritten from `/api/soil-card-ocr` and `/api/soil-plan`
  - `/api/voice` — Rewritten from `/api/transcribe` and `/api/tts`
  - `/api/location` — Rewritten from `/api/geocode`, `/api/reverse-geocode`, and `/api/ip-location`
- **API Key Security**: `GEMINI_API_KEY` is read strictly on the server via `process.env.GEMINI_API_KEY` and never included in frontend bundles.

## Local Development

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm run dev
```

App runs on `http://localhost:3000`.

## Deploy to Vercel

### Option 1: Vercel Dashboard (GitHub / GitLab / Bitbucket)

1. Push this repository to GitHub.
2. Open [vercel.com/new](https://vercel.com/new) and import your repository.
3. Verify the project settings (auto-detected from `vercel.json`):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Open **Environment Variables** and add:
   - **Key**: `GEMINI_API_KEY`
   - **Value**: Your Gemini API key
   - **Environments**: Production, Preview, Development
5. Click **Deploy**.

### Option 2: Vercel CLI

```bash
npm i -g vercel
vercel
# Set the server-side API key
vercel env add GEMINI_API_KEY
# Deploy to production
vercel --prod
```
