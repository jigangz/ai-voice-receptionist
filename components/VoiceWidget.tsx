"use client";

import { useEffect, useRef, useState } from "react";
import type { Business, ChatMessage } from "@/lib/types";
import { unlockSpeech } from "@/lib/speech";

export default function VoiceWidget({
  biz,
  messages,
  processing,
  speaking,
  error,
  onTurn,
}: {
  biz: Business;
  messages: ChatMessage[];
  processing: boolean;
  speaking: boolean;
  error: string | null;
  onTurn: (blob: Blob) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [supported] = useState<boolean>(() =>
    typeof window === "undefined"
      ? true
      : !!navigator.mediaDevices?.getUserMedia &&
        typeof MediaRecorder !== "undefined"
  );
  const mrRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: reduce ? "auto" : "smooth",
    });
  }, [messages.length, processing]);

  // Release the mic + recorder if we unmount mid-recording (e.g. business switch
  // re-keys and unmounts this subtree). Otherwise the OS mic stays live.
  useEffect(() => {
    return () => {
      try {
        mrRef.current?.stop();
      } catch {
        /* no-op */
      }
      mrRef.current = null;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  const pickMime = (): string => {
    const cands = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg",
    ];
    for (const c of cands) {
      if (
        typeof MediaRecorder !== "undefined" &&
        MediaRecorder.isTypeSupported?.(c)
      )
        return c;
    }
    return "";
  };

  const start = async () => {
    setMicError(null);
    unlockSpeech(); // prime iOS Safari TTS inside the tap gesture (before await)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = pickMime();
      const mr = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: mr.mimeType || "audio/webm",
        });
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (blob.size > 0) onTurn(blob);
      };
      mrRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setMicError("Microphone blocked — allow mic access to talk.");
    }
  };

  const stop = () => {
    mrRef.current?.stop();
    mrRef.current = null;
    setRecording(false);
  };

  const toggle = () => {
    if (processing || speaking) return;
    if (recording) stop();
    else start();
  };

  const active = recording || speaking || processing;
  const status = micError
    ? micError
    : !supported
      ? "Voice needs a modern browser (Chrome / Edge / Safari)."
      : recording
        ? "Listening… tap to send"
        : processing
          ? "Thinking…"
          : speaking
            ? "Speaking…"
            : messages.length
              ? "Tap to reply"
              : "Tap the mic and say hello";

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-bg-2/95 backdrop-blur">
      {/* header */}
      <div
        className="flex items-center gap-2.5 px-4 py-3 text-white"
        style={{
          background: `linear-gradient(120deg, var(--biz-deep), var(--biz))`,
        }}
      >
        <span className="relative flex size-8 items-center justify-center rounded-full bg-white/20 text-sm font-semibold">
          {biz.persona[0]}
          <span className="absolute -right-0 -bottom-0 size-2 rounded-full border border-white bg-emerald-400" />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold">
            {biz.persona} · {biz.name.split(" ")[0]} front desk
          </p>
          <p className="text-[10px] text-white/75">
            AI voice receptionist — answers out loud, 24/7
          </p>
        </div>
        <span className="font-mono text-[9px] tracking-wider text-white/70 uppercase">
          ● live
        </span>
      </div>

      {/* transcript */}
      <div
        ref={listRef}
        className="stage-scroll flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3.5"
      >
        <Bubble role="assistant" accent>
          Hi! I&apos;m {biz.persona}, {biz.name}&apos;s virtual front desk. Tap the
          mic and ask me anything.
        </Bubble>

        {messages.map((m, i) => (
          <Bubble key={i} role={m.role}>
            {m.content}
          </Bubble>
        ))}

        {processing && (
          <div className="msg-pop flex w-fit items-center gap-1 rounded-2xl rounded-bl-md border border-line bg-surface px-3.5 py-2.5">
            <span className="dot size-1.5 rounded-full bg-ink-faint" />
            <span className="dot size-1.5 rounded-full bg-ink-faint" />
            <span className="dot size-1.5 rounded-full bg-ink-faint" />
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="msg-pop rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-300"
          >
            {error}
          </p>
        )}

        {messages.length === 0 && !processing && (
          <p className="px-1 pt-1 text-center text-[11px] leading-relaxed text-ink-faint">
            Try saying:{" "}
            <span className="text-ink-soft">
              “{biz.starterQuestions[0]}”
            </span>
          </p>
        )}
      </div>

      {/* mic console */}
      <div className="border-t border-line bg-bg/80 px-4 py-4">
        <div className="flex flex-col items-center gap-2.5">
          {/* equalizer */}
          <div className="flex h-6 items-end gap-[3px]">
            {Array.from({ length: 7 }).map((_, i) => (
              <span
                key={i}
                className={`w-[3px] rounded-full ${
                  recording
                    ? "eq-bar bg-hot"
                    : speaking
                      ? "eq-bar bg-cyan"
                      : "bg-line-strong"
                }`}
                style={{ height: recording || speaking ? "100%" : "22%" }}
              />
            ))}
          </div>

          {/* mic orb */}
          <button
            onClick={toggle}
            disabled={!supported || processing || speaking}
            aria-label={recording ? "Stop and send" : "Start talking"}
            className={`relative flex size-16 items-center justify-center rounded-full text-white transition disabled:opacity-50 ${
              recording
                ? "orb-rec bg-hot"
                : speaking
                  ? "orb-speak bg-cyan-deep"
                  : active
                    ? "bg-cyan-deep"
                    : "orb-breathe bg-cyan"
            }`}
            style={
              !active
                ? { boxShadow: "0 0 28px -4px var(--cyan)" }
                : undefined
            }
          >
            {recording ? (
              <svg viewBox="0 0 24 24" className="size-6" fill="currentColor">
                <rect x="7" y="7" width="10" height="10" rx="2" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                className="size-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>
            )}
          </button>

          <p
            aria-live="polite"
            className={`text-center text-xs font-medium ${
              micError ? "text-amber-300" : "text-ink-soft"
            }`}
          >
            {status}
          </p>
          <p className="text-center text-[9px] text-ink-faint">
            voice demo · answers from {biz.name.split(" ")[0]}&apos;s info only ·
            browser mic + Groq Whisper
          </p>
        </div>
      </div>
    </div>
  );
}

function Bubble({
  role,
  accent,
  children,
}: {
  role: "user" | "assistant";
  accent?: boolean;
  children: React.ReactNode;
}) {
  const user = role === "user";
  return (
    <div className={`msg-pop flex ${user ? "justify-end" : ""}`}>
      <p
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
          user
            ? "rounded-br-md bg-cyan text-[#04222a]"
            : accent
              ? "rounded-bl-md border border-cyan/25 bg-cyan-wash/40 text-ink"
              : "rounded-bl-md border border-line bg-surface text-ink"
        }`}
      >
        {children}
      </p>
    </div>
  );
}
