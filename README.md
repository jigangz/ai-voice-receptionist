# AI Voice Receptionist 🎙️

**The demo:** tap the mic on a (fictional) business website and just *talk* — the AI receptionist hears you, answers out loud from the business's own info, and assembles a qualified lead in the owner's panel on the other half of the screen. The **voice sibling** of [AI Front Desk](https://github.com/jigangz/ai-front-desk) (same brain, text chat). There is no hosted copy: you run it on your own computer.

> Your phone rings. Nobody's free to answer. This one always is.

![stack: Next.js · Groq Whisper + GPT-OSS · Web Speech](https://img.shields.io/badge/stack-Next.js%20%C2%B7%20Groq%20Whisper%20%2B%20GPT--OSS%20%C2%B7%20Web%20Speech-22d3ee)

## What it does

| | |
|---|---|
| 🎤 **Listens** | Browser mic (`MediaRecorder`) → **Groq Whisper** (`whisper-large-v3-turbo`) transcribes the turn. |
| 🗣️ **Answers out loud** | **GPT-OSS 120B on Groq** replies in a short, spoken style — grounded in the business's info and *only* that — then the browser speaks it (`SpeechSynthesis`). |
| 🤚 **Honest** | Off-script questions become "let me have the team confirm" + a request for a callback number. Never invents a price or books a slot it can't see. |
| 🎯 **Qualifies → lead** | Name, callback number, service, timing, urgency — scored **hot / warm / cold**, lit up live in the owner console, deliverable to email / Slack / SMS / CRM. |

Three demo businesses are built in (dental, family-law, plumbing) — switching swaps the website, the knowledge base, and the receptionist in one click. Same brain, any business.

## Two-sided, on purpose

Clients don't buy the chat — they buy **what lands in their inbox**. So the page shows both: the caller's side (mic + transcript) on the left, and the owner's back office (the lead assembling itself, hot/warm/cold, activity feed, email notification, counter bell) on the right.

## Web voice now · real phone when you're ready

The demo is **100% browser + Groq** (zero-cost, nothing to run but a Next.js app). The exact same brain — `lib/businesses` (KB) + `lib/lead` (lead logic) — drops onto a **real phone number** via Vapi/Retell + Twilio. This repo ships the bridge:

- `vapi/assistant.json` — a Vapi assistant whose system prompt is the business KB, with a `capture_lead` tool.
- `app/api/vapi/route.ts` — the webhook handler (runs the **same** `mergeLead`/`score` logic), a shape-verified skeleton.
- `docs/phone-integration.md` — step-by-step (Vapi assistant → Twilio number → webhook), with the cost note.

> ⚠️ **TTS note:** Groq's PlayAI TTS was decommissioned (2026, verified), so the demo speaks with the browser's built-in voice — zero-cost and cross-browser, but robotic. Production swaps in **ElevenLabs / Deepgram / Cartesia** (or Vapi's managed voice on the phone path) for a real-human voice. STT (Groq Whisper) and the reply/lead brain are production-grade as-is.

## How it works

```
mic (MediaRecorder, webm)
   → POST /api/voice
        ├─ Groq Whisper  → transcript
        ├─ GPT-OSS 120B on Groq (business KB + lead playbook) → { reply, lead, score, captured }
        └─ JSON back
   → browser renders bubbles + lead console + speaks the reply (SpeechSynthesis)
```

One stateless API route; lead state round-trips through the client (same pattern as AI Front Desk). Per-IP rate-limited; audio size capped.

## Run it

```bash
npm install
cp .env.example .env.local   # add GROQ_API_KEY (free at console.groq.com)
npm run dev
```

Deploys on Vercel with that single env var. A modern browser with mic access is needed for the live mic; the `/api/voice` path is verifiable without a mic by POSTing an audio file (see below).

## Verify without a mic

```bash
# any speech .wav/.mp3 works; e.g. generate one on Windows via SAPI, then:
curl -s -X POST http://localhost:3000/api/voice \
  -F "audio=@sample.wav" -F "businessId=dental" -F "history=[]"
# → { transcript, reply, lead, score, captured, done }
```

Verified end-to-end: a spoken "I cracked a tooth this morning… my name is Sarah, my number is 604 555 7788" transcribes correctly, the reply offers a same-day emergency slot, and the lead comes back **hot** with name + number + service captured.

---

Built by [Harry Zhou](https://github.com/jigangz) — full-stack & ML engineer, Vancouver. Same brain as a text front desk: [AI Front Desk](https://github.com/jigangz/ai-front-desk). More demos: [Ask Your Docs](https://github.com/jigangz/ask-your-docs) · [Inbox Autopilot](https://github.com/jigangz/inbox-autopilot) · [URL → Spreadsheet](https://github.com/jigangz/url-to-spreadsheet).
