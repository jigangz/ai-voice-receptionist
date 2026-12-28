# Putting this on a real phone line

The web demo runs in the browser (mic → Groq Whisper → GPT-OSS → browser speech). The **same brain** — the business KB in `lib/businesses.ts` and the lead logic in `lib/lead.ts` — goes onto a real phone number with Vapi (or Retell) + Twilio. This is the wiring; it is **not deployed** (a phone number + voice platform is ongoing cost).

## How it fits together

```
caller dials Twilio number
      │
      ▼
  Vapi assistant  ── speech-to-text + TTS + turn-taking (managed)
      │   model = GPT-OSS 120B on Groq, systemPrompt = business KB
      │   tool: capture_lead
      ▼
  POST  /api/vapi   ← this repo's webhook (app/api/vapi/route.ts)
      │   runs the SAME mergeLead / sanitizeScore as the web demo
      ▼
  lead persisted + owner notified (email / Slack / CRM)
```

The web demo and the phone path share `lib/businesses` + `lib/lead`, so the receptionist behaves identically on either channel.

## Steps

1. **Create the assistant** — import `vapi/assistant.json` via the Vapi dashboard or API. It declares the Groq model, the business KB as `systemPrompt`, and a `capture_lead` tool.
2. **Add provider keys in Vapi** — your Groq key (for the model) and an ElevenLabs/Cartesia voice (for TTS). Set `voice.voiceId`.
3. **Deploy this app** (Vercel/Render) so `/api/vapi` is publicly reachable. Set `server.url` in the assistant to `https://your-app/api/vapi`.
4. **Buy/point a Twilio number** at the Vapi assistant (Vapi → Phone Numbers → import Twilio or buy through Vapi).
5. **Pass `businessId`** — set it in the assistant's `metadata` (or one assistant per business) so `/api/vapi` loads the right KB.
6. **Handle end-of-call** — extend `/api/vapi` to act on Vapi's `end-of-call-report`: persist the final lead and email `biz.ownerEmail`.

## What `/api/vapi` does today

`app/api/vapi/route.ts` is a working skeleton: it accepts Vapi `tool-calls`, runs `capture_lead` through the same `mergeLead`/`sanitizeScore`, and returns a tool result string the assistant can speak. It's shape-verified, not run against a live call.

## Cost note

Vapi (or Retell) + a Twilio number is **ongoing $$** — number rental plus per-minute STT/LLM/TTS. That's deliberately why the live demo stays in the browser (free, always-on). Turn this on when a paying client wants a real line.

## Swapping platforms

Retell is a drop-in alternative to Vapi (same idea: managed voice loop + a webhook to your logic). The webhook contract differs slightly; `/api/vapi`'s parsing is small and easy to adapt.
