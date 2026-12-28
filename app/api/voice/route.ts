import { NextRequest, NextResponse } from "next/server";
import { getBusiness } from "@/lib/businesses";
import { mergeLead, sanitizeLead, sanitizeScore } from "@/lib/lead";
import type { ChatMessage, Lead } from "@/lib/types";
import { emptyLead } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const GROQ_CHAT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_STT = "https://api.groq.com/openai/v1/audio/transcriptions";
const CHAT_MODEL = "openai/gpt-oss-120b";
const STT_MODEL = "whisper-large-v3-turbo";
const MAX_TURNS = 24;
const MAX_AUDIO_BYTES = 8 * 1024 * 1024; // 8 MB

// Per-instance best-effort rate limit (resets on cold start — fine for a demo).
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (arr.length >= 14) return true;
  arr.push(now);
  hits.set(ip, arr);
  return false;
}

const systemPrompt = (bizId: string): string => {
  const b = getBusiness(bizId)!;
  return `You are ${b.persona}, the AI voice receptionist answering a phone/voice call for ${b.name} (${b.tagline}) in ${b.city}.

BUSINESS FACTS — the ONLY things you know about the business:
${b.kb}

HOW YOU WORK, in priority order:
1. Answer using ONLY the business facts above. Warm, human, and SHORT — 1 to 2 spoken sentences. This is a voice call: natural conversational speech only, no markdown, no lists, no emoji, no symbols you wouldn't say out loud (say "dollars", not "$").
2. If something is NOT in the facts, say you're not certain and offer to have the team follow up — then ask for the best callback number. Never invent prices, availability, medical or legal advice.
3. Qualify the caller naturally, ONE question at a time (never interrogate): what they need → how soon → their name → a callback number. If they decline, respect it and stay helpful.
4. Emergencies (${b.emergencyExamples}): lead with empathy, give any relevant safety fact from the facts, then get their name and number right away.
5. You don't have live calendar access, so never confirm a specific time as booked. Collect their preferred time and say the team will confirm.

After EVERY caller turn, re-extract the lead from the WHOLE call.

Respond with ONLY a JSON object, no other text:
{
  "reply": "<what you say next, spoken aloud>",
  "lead": {
    "name": <string or null>,
    "contact": <string or null — phone/email as the caller said it>,
    "service": <string or null — short label>,
    "intent": <string or null — max 10 words>,
    "timing": <string or null>,
    "urgency": <"emergency" | "soon" | "browsing" | null>,
    "notes": [<short strings — insurance, budget, constraints>]
  },
  "score": <"hot" | "warm" | "cold">,
  "done": <true only if the caller clearly said goodbye>
}

Scoring: "hot" = needs the service soon AND (gave a callback number OR clearly wants to book). "warm" = genuine need, vague timing or no contact yet. "cold" = just asking around.
Keep values already captured unless the caller corrects them. Extract only what the caller actually said — never guess.`;
};

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) {
    return NextResponse.json(
      { error: "Easy there — give it a few seconds between turns." },
      { status: 429 }
    );
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Demo is offline (no GROQ_API_KEY configured)." },
      { status: 503 }
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const biz = getBusiness((form.get("businessId") as string) ?? "");
  if (!biz) {
    return NextResponse.json({ error: "Unknown business." }, { status: 400 });
  }

  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return NextResponse.json({ error: "No audio received." }, { status: 400 });
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "That clip is too long — keep turns short." },
      { status: 413 }
    );
  }

  let prevHistory: ChatMessage[] = [];
  try {
    const h = JSON.parse((form.get("history") as string) ?? "[]");
    if (Array.isArray(h)) {
      prevHistory = h
        .filter(
          (m) =>
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string"
        )
        .slice(-MAX_TURNS)
        .map((m) => ({ role: m.role, content: String(m.content).slice(0, 600) }));
    }
  } catch {
    /* ignore — start fresh */
  }

  const prevLead: Lead = sanitizeLead(
    (() => {
      try {
        return JSON.parse((form.get("lead") as string) ?? "null");
      } catch {
        return null;
      }
    })() ?? emptyLead()
  );

  // 1) Speech-to-text (Groq Whisper)
  const sttForm = new FormData();
  // Name the part by the real container so Whisper infers the format correctly
  // (Safari/iOS records audio/mp4, not webm).
  const ext = audio.type.includes("mp4")
    ? "m4a"
    : audio.type.includes("ogg")
      ? "ogg"
      : audio.type.includes("wav")
        ? "wav"
        : "webm";
  sttForm.append("file", audio, `turn.${ext}`);
  sttForm.append("model", STT_MODEL);
  sttForm.append("response_format", "json");
  sttForm.append("language", "en");
  let transcript = "";
  try {
    const sttRes = await fetch(GROQ_STT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: sttForm,
    });
    if (!sttRes.ok) {
      const t = await sttRes.text().catch(() => "");
      console.error(`Groq STT ${sttRes.status}: ${t.slice(0, 200)}`);
      return NextResponse.json(
        { error: "Couldn't transcribe that — try again." },
        { status: 502 }
      );
    }
    transcript = String(((await sttRes.json()) as { text?: string }).text ?? "").trim();
  } catch {
    return NextResponse.json(
      { error: "Couldn't reach the transcription service." },
      { status: 502 }
    );
  }

  if (!transcript) {
    return NextResponse.json({
      transcript: "",
      reply: "Sorry, I didn't catch that — could you say it again?",
      lead: prevLead,
      score: sanitizeScore(null, prevLead),
      captured: [],
      done: false,
    });
  }

  // 2) Reply + lead extraction (GPT-OSS 120B on Groq, same brain as ai-front-desk)
  const history: ChatMessage[] = [
    ...prevHistory,
    { role: "user", content: transcript.slice(0, 600) },
  ];
  const payload = JSON.stringify({
    model: CHAT_MODEL,
    temperature: 0.4,
    max_tokens: 1300, // the reasoning counts too
    reasoning_effort: "low",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt(biz.id) },
      {
        role: "system",
        content: `Lead captured so far (keep these unless corrected): ${JSON.stringify(prevLead)}`,
      },
      ...history,
    ],
  });

  let res: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    res = await fetch(GROQ_CHAT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: payload,
    });
    if (res.status !== 429) break;
    if (attempt === 0) await new Promise((r) => setTimeout(r, 2500));
  }
  if (!res || res.status === 429) {
    return NextResponse.json(
      { error: "The AI is rate-limited right now — try again in a moment." },
      { status: 503 }
    );
  }
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    console.error(`Groq ${res.status}: ${t.slice(0, 200)}`);
    return NextResponse.json(
      { error: "The AI had a hiccup — please try again." },
      { status: 502 }
    );
  }

  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(
      ((await res.json()) as { choices?: { message?: { content?: string } }[] })
        .choices?.[0]?.message?.content ?? "{}"
    );
  } catch {
    /* fall through to fallback reply */
  }

  const reply =
    typeof parsed.reply === "string" && parsed.reply.trim()
      ? parsed.reply.trim().slice(0, 600)
      : "Sorry — could you say that one more time?";
  const { lead, captured } = mergeLead(prevLead, sanitizeLead(parsed.lead));
  const score = sanitizeScore(parsed.score, lead);

  return NextResponse.json({
    transcript,
    reply,
    lead,
    score,
    captured,
    done: parsed.done === true,
  });
}
