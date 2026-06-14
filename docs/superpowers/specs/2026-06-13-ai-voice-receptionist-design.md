# AI Voice Receptionist — Design Spec

**Date:** 2026-06-13
**Status:** Approved (brainstorming)
**Author:** Harry Zhou (with Claude)

## Goal

The **voice version of [ai-front-desk](https://github.com/jigangz/ai-front-desk)**: a visitor speaks into their mic on a business website, the AI hears them, answers out loud, and assembles a qualified lead in the owner's panel — both sides on one screen. Demo 5 of the Upwork demo kit; portfolio + bidding ammo for **voice AI / AI receptionist** jobs.

Two parts:
1. **Zero-cost web-voice agent** (the live demo).
2. **Phone-integration package** (docs + skeleton) showing how the same brain goes onto a real phone number via Vapi/Retell + Twilio — documented, not deployed.

## Locked decisions (from brainstorming)

| Decision | Choice | Why |
|---|---|---|
| Direction | Web-voice (zero-cost) **+** phone-integration package | Live + verifiable now; proves phone know-how without ongoing $ / credentials |
| STT | **Groq Whisper** (`whisper-large-v3-turbo`) | Verified available; accurate; free tier |
| LLM | **Groq** `llama-3.3-70b-versatile` (reply + lead extraction) | Reuse ai-front-desk concierge logic |
| TTS | **Browser `SpeechSynthesis`** (Web Speech API) | ⚠️ Groq PlayAI TTS was **decommissioned 2026** (live-verified); browser TTS keeps it zero-cost / no-key / cross-browser. Production can swap ElevenLabs / Deepgram / Cartesia. |
| Content | Reuse ai-front-desk's **3 businesses** (dental / law / HVAC) + KB + lead logic | Same brain, voice front-end; "AI front desk, now it talks" |
| Layout | Double-pane (voice left, lead console right) | ai-front-desk's proven "what you receive" framing |
| Repo | Standalone `ai-voice-receptionist` | Clean voice-AI project; GitHub language Python/TS; bid link |
| Visual | Dark + waveform animation + electric cyan | Distinct from the prior 4 (paper / radar-green / ledger-green / warm-brass) |

## Architecture

```
ai-voice-receptionist/
├── app/
│   ├── api/voice/route.ts     # audio → Groq Whisper STT → Groq LLM (reply+lead) → JSON
│   ├── api/vapi/route.ts      # phone webhook skeleton (same lead logic; documented, not wired)
│   ├── layout.tsx · page.tsx · globals.css · icon.svg
├── components/
│   ├── Demo.tsx               # orchestrator: business switch, turn state, lead state
│   ├── BusinessSite.tsx       # fake business site (browser chrome) hosting the voice widget
│   ├── VoiceWidget.tsx        # mic capture (MediaRecorder), waveform, transcript, TTS playback
│   └── OwnerConsole.tsx       # live lead card (port from ai-front-desk)
├── lib/
│   ├── businesses.ts          # 3 businesses + KB (port from ai-front-desk)
│   ├── lead.ts                # lead merge/score (port from ai-front-desk)
│   ├── types.ts
│   └── speech.ts              # browser SpeechSynthesis wrapper (voice pick, speak, cancel)
├── vapi/assistant.json        # Vapi assistant config (KB system prompt)
├── docs/phone-integration.md  # how to put this on a real phone
└── README.md · LICENSE · .env.example
```

## Voice pipeline (one turn)

1. **Client** — `MediaRecorder` captures mic → webm/opus blob; a waveform animates while recording.
2. **POST `/api/voice`** (multipart: audio + businessId + prior lead + short history).
3. **Server** — Groq Whisper (`whisper-large-v3-turbo`) transcribes → Groq `llama-3.3-70b` (same system prompt + KB as ai-front-desk's concierge) returns `{reply, lead, score, captured, done}`.
4. **Response** — `{transcript, reply, lead, score, captured, done}`.
5. **Client** — renders the user transcript + assistant reply bubbles, updates the lead console (fields light up), and **speaks the reply via `SpeechSynthesis`** (a calm voice picked per platform). Mic re-arms for the next turn.

Server is stateless; lead state round-trips through the client (same pattern as ai-front-desk). Rate-limited per IP; audio size capped.

## Reuse from ai-front-desk

`businesses.ts`, `lib/lead.ts`, the concierge system prompt, and `OwnerConsole` are ported with minimal change — this demo swaps the **input modality** (text → voice) and adds TTS output. The shared brain is the selling point: "same receptionist, now on voice / on the phone."

## Phone-integration package (not deployed)

- `vapi/assistant.json` — a Vapi assistant whose `systemPrompt` is the business KB; declares a `capture_lead` tool.
- `app/api/vapi/route.ts` — webhook skeleton: receives Vapi tool-calls, runs the **same lead logic**, returns a tool result. Documented and unit-shaped, not connected to a live number.
- `docs/phone-integration.md` — step-by-step: create Vapi assistant, point a Twilio number at it, set the webhook URL. Cost note included.

## Testing

- **STT** — feed a known speech sample to Groq Whisper; assert the transcript contains expected words.
- **LLM + lead** — text-level: a transcript through the concierge yields the right category/lead fields (reuse ai-front-desk-style checks).
- **Lead logic** — merge/score unit tests (ported).
- **TTS / mic** — browser `SpeechSynthesis` + `MediaRecorder` are manual (Harry, with a real mic). The API path is verifiable without a mic by posting a sample audio file.
- **Definition of done** — `npm run build` clean; `/api/voice` returns a correct transcript+reply for a posted sample; Vercel-deployable with only `GROQ_API_KEY`; README + Loom (Harry).

## Non-goals (YAGNI)

- Real phone deployment (documented, deferred — no Vapi/Twilio account or spend).
- Paid TTS (browser SpeechSynthesis only; swap documented).
- Streaming/barge-in (turn-based push-to-talk is enough for a demo).
- Auth, persistence, multi-tenancy.

## Relationship to other projects

- **ai-front-desk** — same brain (KB + lead logic + concierge prompt), text vs voice front-end. READMEs cross-link.
- **Natively / Deepgram** — noted in README as the production-grade STT/TTS upgrade path.
