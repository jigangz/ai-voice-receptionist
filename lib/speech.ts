"use client";

/**
 * Browser TTS via the Web Speech API (SpeechSynthesis). Zero-cost, no key,
 * cross-browser. Groq's PlayAI TTS was decommissioned (2026), so the demo
 * speaks with the native voice; production swaps in ElevenLabs / Deepgram /
 * Cartesia for a real-human voice (see README).
 */

let cachedVoice: SpeechSynthesisVoice | null = null;

function supported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Prefer a natural-sounding English voice; fall back to any English voice. */
function pickVoice(): SpeechSynthesisVoice | null {
  if (!supported()) return null;
  if (cachedVoice) return cachedVoice;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null; // not loaded yet
  const prefer = [
    "Samantha",
    "Google US English",
    "Microsoft Aria",
    "Microsoft Jenny",
    "Microsoft Michelle",
    "Karen",
    "Moira",
    "Daniel",
  ];
  for (const name of prefer) {
    const v = voices.find((x) => x.name.includes(name));
    if (v) return (cachedVoice = v);
  }
  return (cachedVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? voices[0]);
}

/** Some browsers load voices async; warm the cache on first interaction. */
export function primeVoices(): void {
  if (!supported()) return;
  pickVoice();
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null;
    pickVoice();
  };
}

export function speak(text: string, onEnd?: () => void): void {
  if (!supported() || !text.trim()) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) u.voice = v;
  u.rate = 1.02;
  u.pitch = 1.0;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
}

export function stopSpeaking(): void {
  if (supported()) window.speechSynthesis.cancel();
}

/**
 * iOS Safari only lets the FIRST speak() produce audio if it runs synchronously
 * inside a user gesture. Call this from the mic-tap handler (before any await)
 * with a silent utterance so the later async reply is audible on iOS.
 */
export function unlockSpeech(): void {
  if (!supported()) return;
  try {
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    window.speechSynthesis.speak(u);
  } catch {
    /* no-op */
  }
}

export function speechSupported(): boolean {
  return supported();
}
