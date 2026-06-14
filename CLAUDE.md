# AI Voice Receptionist

Voice version of ai-front-desk: a visitor speaks into the browser mic on a fake business site (left), the qualified lead assembles itself in the owner's console (right). Demo 5 of the Upwork demo kit.

## Architecture
- Next.js 16 App Router + Tailwind 4, zero extra runtime deps
- `POST /api/voice` — multipart audio → Groq Whisper (`whisper-large-v3-turbo`) STT → Groq `llama-3.3-70b` (reply + lead extraction, same concierge prompt as ai-front-desk, voice-tuned) → JSON `{transcript, reply, lead, score, captured, done}`
- TTS is **browser SpeechSynthesis** (client) — Groq PlayAI TTS was decommissioned 2026; production swaps ElevenLabs/Deepgram
- `lib/businesses.ts` + `lib/lead.ts` ported from ai-front-desk (3 businesses, KB, lead merge/score) — the shared brain
- `app/api/vapi/route.ts` + `vapi/assistant.json` + `docs/phone-integration.md` — phone-integration package (same lead logic on a real line via Vapi/Retell+Twilio), documented, not deployed
- Lead state lives on the client and round-trips through the API (stateless server)

## Conventions
- Functional components, typed props, no classes
- Design tokens in globals.css (`--bg/--cyan` = voice chrome, `--console-*`/`--glow` = back office reused by OwnerConsole, `--biz*` = per-business set inline)
- Display font Space Grotesk (next/font), body General Sans (Fontshare), mono JetBrains Mono

## Run / verify
npm run dev — needs GROQ_API_KEY in .env.local. Verify the API without a mic by POSTing a speech .wav to /api/voice. Deploys on Vercel with just GROQ_API_KEY.
