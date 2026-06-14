import Demo from "@/components/Demo";

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col">
      {/* nav */}
      <nav className="relative z-10 mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-5 sm:px-6">
        <span className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-surface text-cyan ring-1 ring-line-strong">
            <MicIcon className="size-4.5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-ink">
            AI Voice Receptionist
          </span>
        </span>
        <a
          href="https://github.com/jigangz/ai-voice-receptionist"
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto rounded-lg border border-line-strong bg-surface px-3 py-1.5 font-mono text-[11px] text-ink-soft transition hover:border-cyan hover:text-cyan"
        >
          GitHub ↗
        </a>
      </nav>

      {/* hero */}
      <header className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-8 pb-10 sm:px-6 sm:pt-12 sm:pb-14">
        <p className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface px-3 py-1 font-mono text-[10px] tracking-wide text-ink-soft uppercase">
          <span className="pulse-dot inline-block size-1.5 rounded-full bg-ok" />
          Live demo · talk to it with your mic
        </p>

        <h1 className="mt-6 max-w-3xl font-display text-[2.6rem] leading-[1.03] font-bold tracking-tight text-ink sm:text-6xl">
          Your phone rings. Nobody&apos;s free to answer.
          <span className="mt-2 block text-cyan">This one always is.</span>
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
          An AI receptionist that <em className="text-ink not-italic">talks</em> —
          it answers callers out loud from{" "}
          <em className="text-ink not-italic">your business info</em> (and only
          that), asks the right questions, and drops a qualified lead in your
          inbox. <span className="text-ink">Tap the mic on the left and just
          talk.</span> Watch the lead build itself on the right.
        </p>

        <div className="mt-7 flex flex-wrap gap-x-7 gap-y-2.5 font-mono text-xs text-ink-soft">
          {[
            ["62%", "of calls to small businesses go unanswered"],
            ["80%", "of callers won't leave a voicemail"],
            ["24/7", "this one never misses a ring"],
          ].map(([n, t]) => (
            <span key={t} className="flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-cyan">
                {n}
              </span>
              <span>{t}</span>
            </span>
          ))}
        </div>
        <p className="mt-2 font-mono text-[10px] text-ink-faint">
          industry estimates — sources in the README
        </p>
      </header>

      {/* stage */}
      <main className="pb-14">
        <Demo />
      </main>

      {/* how it works */}
      <section className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line-strong bg-line-strong sm:grid-cols-3">
          {[
            [
              "1 · A caller speaks",
              "They tap the mic and ask in plain speech — pricing, hours, “can someone come today?” Groq Whisper transcribes it.",
            ],
            [
              "2 · It answers out loud",
              "Grounded in your business info and nothing else. When it doesn't know, it says so and takes a message — never invents a price or a slot.",
            ],
            [
              "3 · You get a lead",
              "Name, callback number, what they want, how urgent — scored hot / warm / cold and delivered to email, Slack, SMS or your CRM.",
            ],
          ].map(([h, b]) => (
            <div key={h} className="bg-surface p-5">
              <p className="font-mono text-xs font-semibold tracking-wide text-cyan uppercase">
                {h}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{b}</p>
            </div>
          ))}
        </div>

        {/* web now, phone when ready */}
        <div className="mt-6 rounded-2xl border border-line-strong bg-surface p-6">
          <p className="font-display text-base font-semibold text-ink">
            Web voice now · a real phone line when you&apos;re ready
          </p>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-soft">
            This demo runs entirely in the browser (mic → Groq Whisper → Llama
            3.3 → browser speech), so it&apos;s free to try and always on. The
            exact same brain — your knowledge base and lead logic — drops onto a
            real phone number via{" "}
            <span className="text-ink">Vapi or Retell + Twilio</span>: the repo
            ships the assistant config, the webhook handler, and a step-by-step
            in <code className="text-cyan">docs/phone-integration.md</code>.
          </p>
        </div>
      </section>

      {/* CTA footer */}
      <footer className="relative z-10 border-t border-line-strong bg-surface">
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
          <h2 className="max-w-xl font-display text-3xl font-bold text-ink sm:text-4xl">
            Want it answering <span className="text-cyan">your</span> calls?
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
            I build these end-to-end: your business knowledge, your voice, your
            delivery channel — live on your website in days, on a real phone line
            when you want it. A missed call is a customer someone else books
            tomorrow.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="mailto:zjg0907008@gmail.com?subject=AI%20Voice%20Receptionist"
              className="rounded-xl bg-cyan px-5 py-3 text-sm font-semibold text-[#04222a] transition hover:bg-cyan-deep"
            >
              Get this built → zjg0907008@gmail.com
            </a>
            <a
              href="https://github.com/jigangz/ai-voice-receptionist"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-line-strong px-5 py-3 text-sm font-medium text-ink transition hover:border-cyan"
            >
              Source on GitHub
            </a>
          </div>

          <p className="mt-10 text-xs leading-relaxed text-ink-soft">
            Built by <span className="text-ink">Harry Zhou</span> — full-stack
            &amp; ML engineer, Vancouver. The voice sibling of{" "}
            <a
              href="https://github.com/jigangz/ai-front-desk"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan hover:underline"
            >
              AI Front Desk
            </a>{" "}
            (same brain, text chat). More demos:{" "}
            <a
              href="https://github.com/jigangz/ask-your-docs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan hover:underline"
            >
              Ask Your Docs
            </a>{" "}
            ·{" "}
            <a
              href="https://github.com/jigangz/inbox-autopilot"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan hover:underline"
            >
              Inbox Autopilot
            </a>{" "}
            ·{" "}
            <a
              href="https://github.com/jigangz/url-to-spreadsheet"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan hover:underline"
            >
              URL → Spreadsheet
            </a>
            .
          </p>
          <p className="mt-3 font-mono text-[10px] leading-relaxed text-ink-faint">
            Next.js · Groq Whisper (STT) + Llama 3.3 70B · browser SpeechSynthesis
            (TTS) · the 3 businesses are fictional · stats: Numa missed-call
            study, BIA/Kelsey small-business call research. Production voice swaps
            in ElevenLabs / Deepgram and goes on-phone via Vapi / Retell.
          </p>
        </div>
      </footer>
    </div>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}
