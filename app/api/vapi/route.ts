import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getBusiness } from "@/lib/businesses";
import { mergeLead, sanitizeLead, sanitizeScore } from "@/lib/lead";
import { emptyLead } from "@/lib/types";

/**
 * ── PHONE WEBHOOK SKELETON — documented, not wired to a live number ──────────
 *
 * This is how the SAME brain (business KB + lead logic) goes onto a real phone
 * line. The web demo (`/api/voice`) and this share `lib/businesses` + `lib/lead`.
 *
 * Production wiring (see docs/phone-integration.md):
 *   1. Create a Vapi assistant from `vapi/assistant.json` (its systemPrompt is
 *      the business KB; it declares a `capture_lead` tool).
 *   2. Point a Twilio phone number at the Vapi assistant.
 *   3. Set the assistant's server URL to this endpoint.
 *   4. Vapi POSTs tool-call events here; we run the lead logic and reply.
 *
 * Vapi sends several message types (status-update, transcript, tool-calls,
 * end-of-call-report). We only act on `tool-calls` for `capture_lead`; an
 * end-of-call-report is where you'd persist the final lead + email the owner.
 *
 * Cost note: Vapi + a Twilio number is ongoing $$ (number rental + per-minute),
 * which is why the live demo stays on the browser. This file is the bridge,
 * kept honest as a skeleton — verified for shape, not run against a real call.
 */

export const runtime = "nodejs";

interface VapiToolCall {
  id?: string;
  function?: { name?: string; arguments?: unknown };
}

function parseArgs(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object") return raw as Record<string, unknown>;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return {};
}

export async function POST(req: NextRequest) {
  // Verify Vapi's shared secret when configured (set VAPI_SECRET + the same value
  // on the assistant's server config). Without it the webhook is public.
  const secret = process.env.VAPI_SECRET;
  if (secret) {
    const provided = Buffer.from(req.headers.get("x-vapi-secret") ?? "");
    const expected = Buffer.from(secret);
    if (
      provided.length !== expected.length ||
      !timingSafeEqual(provided, expected)
    ) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const message = (body.message ?? body) as Record<string, unknown>;
  const type = message.type as string | undefined;

  // We only handle tool-calls here; acknowledge everything else.
  if (type && type !== "tool-calls") {
    return NextResponse.json({ received: type });
  }

  // Resolve the business from assistant metadata — NOT message.assistantId,
  // which is a Vapi UUID that would never match a business key and silently
  // collapse all routing to "dental".
  const meta = (message.assistant as Record<string, unknown> | undefined)
    ?.metadata as Record<string, unknown> | undefined;
  const businessId =
    (meta?.businessId as string) ??
    ((body.metadata as Record<string, unknown> | undefined)
      ?.businessId as string) ??
    "dental";
  const biz = getBusiness(String(businessId)) ?? getBusiness("dental")!;

  // Cap the tool-call array so the endpoint can't be turned into an amplifier.
  const toolCalls = ((message.toolCalls ??
    message.tool_calls ??
    []) as VapiToolCall[])
    .filter(Boolean)
    .slice(0, 16);

  const results = toolCalls.map((call) => {
    const name = call.function?.name;
    if (name !== "capture_lead") {
      return { toolCallId: call.id, result: `Unknown tool: ${name}` };
    }
    const args = parseArgs(call.function?.arguments);
    const { lead } = mergeLead(emptyLead(), sanitizeLead(args.lead ?? args));
    const score = sanitizeScore(args.score, lead);
    // In production: persist `lead` + email biz.ownerEmail on end-of-call-report.
    return {
      toolCallId: call.id,
      result: `Lead captured for ${biz.name} (${score}): ${lead.name ?? "caller"} — ${lead.service ?? "inquiry"}. The team will follow up at ${lead.contact ?? "the number on file"}.`,
    };
  });

  return NextResponse.json({ results });
}

export async function GET() {
  return NextResponse.json({
    status: "Vapi webhook skeleton — see docs/phone-integration.md. Not wired to a live number.",
  });
}
