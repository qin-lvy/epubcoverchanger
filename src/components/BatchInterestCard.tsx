"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { captureEvent } from "@/lib/analytics";
import { useLocale, type Locale } from "@/lib/i18n";
import {
  BATCH_PROMPT_EVENTS,
  markBatchJoined,
  markBatchPromptDismissed,
} from "@/lib/batch-prompt";

type Status = "idle" | "open" | "sending" | "done" | "error";

const COPY: Record<Locale, {
  title: string;
  body: string;
  price: string;
  notBuilt: string;
  interest: string;
  emailLabel: string;
  submit: string;
  sending: string;
  done: string;
  invalid: string;
  failed: string;
  close: string;
}> = {
  en: {
    title: "Changing covers for a whole library?",
    body: "We're considering a batch mode: drop in many EPUBs and change their covers in one go.",
    price: "Planned price: $9, one-time.",
    notBuilt: "It isn't built yet. Single-book changes stay free.",
    interest: "I'd use this",
    emailLabel: "Email me once when batch mode is ready (optional):",
    submit: "Notify me",
    sending: "Sending...",
    done: "Thanks! We'll email you once when batch mode is ready.",
    invalid: "Please enter a valid email address.",
    failed: "Sorry, that didn't go through. Please try again later.",
    close: "Close",
  },
  pt: {
    title: "Trocando capas de uma biblioteca inteira?",
    body: "Estamos pensando em um modo em lote: envie vários EPUBs e troque as capas de uma vez.",
    price: "Preço previsto: US$ 9, pagamento único.",
    notBuilt: "Ainda não está pronto. Trocar a capa de um livro continua grátis.",
    interest: "Eu usaria isso",
    emailLabel: "Avise-me uma vez por e-mail quando o modo em lote estiver pronto (opcional):",
    submit: "Avise-me",
    sending: "Enviando...",
    done: "Obrigado! Enviaremos um e-mail quando o modo em lote estiver pronto.",
    invalid: "Digite um endereço de e-mail válido.",
    failed: "Desculpe, não foi possível enviar. Tente novamente mais tarde.",
    close: "Fechar",
  },
  es: {
    title: "¿Cambias portadas de toda una biblioteca?",
    body: "Estamos pensando en un modo por lotes: sube varios EPUB y cambia sus portadas de una vez.",
    price: "Precio previsto: 9 US$, pago único.",
    notBuilt: "Todavía no está listo. Cambiar la portada de un libro sigue siendo gratis.",
    interest: "Lo usaría",
    emailLabel: "Avísame una vez por correo cuando el modo por lotes esté listo (opcional):",
    submit: "Avísame",
    sending: "Enviando...",
    done: "¡Gracias! Te escribiremos cuando el modo por lotes esté listo.",
    invalid: "Introduce un correo electrónico válido.",
    failed: "Lo sentimos, no se pudo enviar. Inténtalo más tarde.",
    close: "Cerrar",
  },
};

export default function BatchInterestCard({ generationCount }: { generationCount: number }) {
  const { locale } = useLocale();
  const copy = COPY[locale] ?? COPY.en;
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
      <p className="text-sm font-semibold text-gray-800">{copy.title}</p>
      <p className="mt-1 text-sm text-gray-600">{copy.body}</p>
      <p className="mt-1 text-sm text-gray-600">
        <strong className="font-semibold text-gray-800">{copy.price}</strong> {copy.notBuilt}
      </p>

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
