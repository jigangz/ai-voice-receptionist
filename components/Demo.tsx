"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BUSINESSES } from "@/lib/businesses";
import type { ChatMessage, Lead, Score } from "@/lib/types";
import { emptyLead } from "@/lib/types";
import { ding, tick } from "@/lib/sounds";
import { primeVoices, speak, stopSpeaking } from "@/lib/speech";
import BusinessSite from "./BusinessSite";
import OwnerConsole from "./OwnerConsole";

export interface FeedEvent {
  id: number;
  time: string;
  kind: "visitor" | "capture" | "score" | "mail" | "info";
  text: string;
}

interface VoiceData {
  transcript: string;
  reply: string;
  lead: Lead;
  score: Score;
  captured: { field: string; label: string; value: string }[];
  done: boolean;
  error?: string;
}

const now = () =>
  new Date().toLocaleTimeString("en-CA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

let eventId = 0;
const nextId = () => ++eventId;

export default function Demo() {
  const [bizId, setBizId] = useState(BUSINESSES[0].id);
  const biz = BUSINESSES.find((b) => b.id === bizId)!;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lead, setLead] = useState<Lead>(emptyLead());
  const [score, setScore] = useState<Score>("cold");
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [mailed, setMailed] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [pulses, setPulses] = useState<number[]>([]);
  const [bellKey, setBellKey] = useState(0);

  const leadRef = useRef(lead);
  const scoreRef = useRef(score);
  const mutedRef = useRef(muted);
  const mailedRef = useRef(mailed);
  const msgRef = useRef(messages);
  useEffect(() => {
    leadRef.current = lead;
    scoreRef.current = score;
    mutedRef.current = muted;
    mailedRef.current = mailed;
    msgRef.current = messages;
  }, [lead, score, muted, mailed, messages]);

  useEffect(() => {
    primeVoices();
  }, []);

  const pushEvents = useCallback((items: Omit<FeedEvent, "id" | "time">[]) => {
    if (items.length === 0) return;
    const time = now();
    setEvents((prev) =>
      [...items.map((e) => ({ ...e, id: nextId(), time })), ...prev].slice(0, 40)
    );
  }, []);

  const firePulse = useCallback(() => {
    const id = nextId();
    setPulses((p) => [...p, id]);
    setTimeout(() => setPulses((p) => p.filter((x) => x !== id)), 900);
  }, []);

  const switchBusiness = useCallback((id: string) => {
    stopSpeaking();
    setBizId(id);
    setMessages([]);
    setLead(emptyLead());
    setScore("cold");
    setEvents([]);
    setMailed(false);
    setProcessing(false);
    setSpeaking(false);
    setError(null);
  }, []);

  const handleTurn = useCallback(
    async (blob: Blob) => {
      if (processing) return;
      setError(null);
      setProcessing(true);
      stopSpeaking();

      try {
        const form = new FormData();
        const ext = blob.type.includes("mp4")
          ? "m4a"
          : blob.type.includes("ogg")
            ? "ogg"
            : "webm";
        form.append("audio", blob, `turn.${ext}`);
        form.append("businessId", bizId);
        form.append("lead", JSON.stringify(leadRef.current));
        form.append("history", JSON.stringify(msgRef.current));

        const res = await fetch("/api/voice", { method: "POST", body: form });
        const data = (await res.json()) as VoiceData;
        if (!res.ok) {
          setError(data.error ?? "Something went wrong — try again.");
          return;
        }
        if (!data.transcript.trim()) {
          setError("Didn't catch that — try speaking again.");
          return;
        }

        setMessages((prev) => [
          ...prev,
          { role: "user", content: data.transcript },
          { role: "assistant", content: data.reply },
        ]);
        setLead(data.lead);

        const clip =
          data.transcript.length > 60
            ? data.transcript.slice(0, 60) + "…"
            : data.transcript;
        const feed: Omit<FeedEvent, "id" | "time">[] = [
          { kind: "visitor", text: `caller: “${clip}”` },
          ...data.captured.map((c) => ({
            kind: "capture" as const,
            text: `${c.label.toLowerCase()} captured → ${c.value}`,
          })),
        ];

        if (data.score !== scoreRef.current) {
          feed.push({
            kind: "score",
            text: `lead temperature → ${data.score.toUpperCase()}`,
          });
          setScore(data.score);
        }

        const ready = data.lead.contact !== null;
        if (ready && !mailedRef.current) {
          setMailed(true);
          feed.push({ kind: "mail", text: `lead emailed to ${biz.ownerEmail}` });
          setBellKey((k) => k + 1);
          if (!mutedRef.current) ding();
        } else if (data.captured.length > 0 && !mutedRef.current) {
          tick();
        }

        firePulse();
        pushEvents(feed);

        // speak the reply (browser TTS)
        if (!mutedRef.current) {
          setSpeaking(true);
          speak(data.reply, () => setSpeaking(false));
        }
      } catch {
        setError("Network hiccup — please try again.");
      } finally {
        setProcessing(false);
      }
    },
    [bizId, biz.ownerEmail, processing, pushEvents, firePulse]
  );

  return (
    <section
      id="demo"
      className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6"
    >
      {/* business switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-ink-faint uppercase">
            Pick a demo business
          </p>
          <div className="mt-2 inline-flex rounded-xl border border-line-strong bg-surface p-1 shadow-sm">
            {BUSINESSES.map((b) => {
              const active = b.id === bizId;
              return (
                <button
                  key={b.id}
                  onClick={() => switchBusiness(b.id)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition sm:px-4 ${
                    active
                      ? "bg-cyan text-[#04222a] shadow"
                      : "text-ink-soft hover:bg-surface-2 hover:text-ink"
                  }`}
                >
                  <span
                    className="flex size-5 items-center justify-center rounded-md font-display text-[11px] font-bold text-white"
                    style={{ backgroundColor: b.theme.accent }}
                  >
                    {b.monogram}
                  </span>
                  {b.short}
                </button>
              );
            })}
          </div>
        </div>
        <p className="hidden max-w-55 pb-1 text-right font-mono text-[11px] leading-relaxed text-ink-faint md:block">
          same brain, three businesses —<br />
          switching swaps the site, the knowledge
          <br />
          and the receptionist
        </p>
      </div>

      {/* the stage */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.16fr)_56px_minmax(0,1fr)] lg:gap-0">
        <div className="fade-swap min-w-0" key={`site-${bizId}`}>
          <PaneLabel
            num="01"
            title="What your visitor does"
            sub="taps the mic and just talks"
          />
          <BusinessSite
            biz={biz}
            messages={messages}
            processing={processing}
            speaking={speaking}
            error={error}
            onTurn={handleTurn}
          />
        </div>

        {/* the pipe */}
        <div className="relative hidden lg:block">
          <div className="absolute top-[54%] right-2 left-2">
            <div className="h-px border-t-2 border-dashed border-line-strong" />
            <div className="absolute -top-[5px] right-0 size-2.5 rotate-45 border-t-2 border-r-2 border-line-strong" />
            {pulses.map((id) => (
              <span
                key={id}
                className="pipe-flow absolute -top-[4px] left-1/2 size-2 rounded-full bg-cyan shadow-[0_0_8px_var(--cyan)]"
              />
            ))}
          </div>
          <p className="absolute top-[58%] left-1/2 mt-2 -translate-x-1/2 font-mono text-[9px] tracking-[0.14em] whitespace-nowrap text-ink-faint uppercase">
            live
          </p>
        </div>

        <div className="min-w-0" key={`console-${bizId}`}>
          <PaneLabel
            num="02"
            title="What you receive"
            sub="every call becomes a qualified lead"
            dark
          />
          <OwnerConsole
            biz={biz}
            lead={lead}
            score={score}
            events={events}
            mailed={mailed}
            muted={muted}
            bellKey={bellKey}
            onToggleMute={() => {
              if (!muted) stopSpeaking();
              setMuted((m) => !m);
            }}
            started={messages.length > 0}
          />
        </div>
      </div>
    </section>
  );
}

function PaneLabel({
  num,
  title,
  sub,
  dark,
}: {
  num: string;
  title: string;
  sub: string;
  dark?: boolean;
}) {
  return (
    <div className="mb-3 flex items-baseline gap-3">
      <span
        className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${
          dark ? "bg-console text-glow" : "bg-cyan-wash text-cyan"
        }`}
      >
        {num}
      </span>
      <div>
        <span className="font-display text-lg font-semibold text-ink">
          {title}
        </span>
        <span className="ml-2 hidden text-xs text-ink-faint sm:inline">
          — {sub}
        </span>
      </div>
    </div>
  );
}
