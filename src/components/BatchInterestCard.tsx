"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { captureEvent } from "@/lib/analytics";
import {
  BATCH_PROMPT_EVENTS,
  markBatchJoined,
  markBatchPromptDismissed,
} from "@/lib/batch-prompt";

type Status = "idle" | "open" | "sending" | "done" | "error";

// English only for the first test round (pt/es samples are too small to read).
const COPY = {
  title: (n: number) => `${n} covers changed here. We're testing a batch mode.`,
  body: "Drop in many EPUB files and give them new covers in one go. It isn't built yet; single-book changes stay free.",
  question: "Would $9, one-time (no subscription), be fair for that?",
  interest: "Yes, I'd use it at $9",
  emailLabel: "Email me once if batch mode gets built (optional):",
  submit: "Notify me",
  sending: "Sending...",
  done: "Thanks! We'll email you once if batch mode is built.",
  invalid: "Please enter a valid email address.",
  failed: "Sorry, that didn't go through. Please try again later.",
  close: "Close",
};

export default function BatchInterestCard({ generationCount }: { generationCount: number }) {
  const copy = COPY;
  const locale = "en";
  const [visible, setVisible] = useState(true);
  const [status, setStatus] = useState<Status>("idle");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const shownSent = useRef(false);

  useEffect(() => {
    if (shownSent.current) return;
    shownSent.current = true;
    captureEvent(BATCH_PROMPT_EVENTS.shown, { generation_count: generationCount, locale });
  }, [generationCount, locale]);

  if (!visible) return null;

  function dismiss() {
    captureEvent(BATCH_PROMPT_EVENTS.dismissed, { stage: status, locale });
    markBatchPromptDismissed(window.localStorage, window.sessionStorage);
    setVisible(false);
  }

  function showInterest() {
    captureEvent(BATCH_PROMPT_EVENTS.interest, { generation_count: generationCount, locale });
    setStatus("open");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError(copy.invalid);
      return;
    }
    setError("");
    setStatus("sending");
    try {
      const response = await fetch("/api/pro-waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          message: `[Batch cover mode] interest after ${generationCount} books (${locale})`,
          pageUrl: window.location.href,
          website,
        }),
      });
      if (!response.ok) throw new Error("save failed");
      captureEvent(BATCH_PROMPT_EVENTS.joined, { generation_count: generationCount, locale });
      markBatchJoined(window.localStorage);
      setStatus("done");
    } catch {
      setError(copy.failed);
      setStatus("error");
    }
  }

  return (
    <aside className="relative mx-auto mt-4 max-w-[560px] rounded-xl border border-gray-200 bg-white p-4 pr-10 text-left shadow-sm">
      <button
        type="button"
        onClick={dismiss}
        aria-label={copy.close}
        className="absolute top-2 right-2 rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
      >
        <X className="h-4 w-4" />
      </button>
      <p className="text-sm font-semibold text-gray-800">{copy.title(generationCount)}</p>
      <p className="mt-1 text-sm text-gray-600">{copy.body}</p>
      <p className="mt-1 text-sm font-medium text-gray-800">{copy.question}</p>

      {status === "idle" && (
        <button
          type="button"
          onClick={showInterest}
          className="mt-3 rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white"
        >
          {copy.interest}
        </button>
      )}

      {(status === "open" || status === "sending" || status === "error") && (
        <form onSubmit={handleSubmit} className="mt-3 space-y-2" noValidate>
          <label htmlFor="batch-email" className="block text-sm text-gray-700">
            {copy.emailLabel}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="batch-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="you@example.com"
            />
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
              name="website"
            />
            <button
              type="submit"
              disabled={status === "sending"}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70"
            >
              {status === "sending" ? copy.sending : copy.submit}
            </button>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>
      )}

      {status === "done" && <p className="mt-3 text-sm text-green-700">{copy.done}</p>}
    </aside>
  );
}
