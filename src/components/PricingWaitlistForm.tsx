"use client";

import { useState, type FormEvent } from "react";
import { captureEvent } from "@/lib/analytics";

const SOURCE = "pricing_page";

type Status = "idle" | "sending" | "done";

export default function PricingWaitlistForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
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
          message: "[Pricing page] Pro waitlist (batch cover replacement)",
          pageUrl: window.location.href,
          website,
        }),
      });
      if (!response.ok) throw new Error("save failed");
      captureEvent("pro_waitlist_joined", { source: SOURCE });
      setStatus("done");
    } catch {
      setError("Sorry, that didn't go through. Please try again later.");
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <p className="mt-8 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">
        Thanks! We will email you once when Pro is ready.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-2" noValidate>
      <label htmlFor="pricing-email" className="block text-sm text-gray-700">
        Email me once when Pro is ready:
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="pricing-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="min-w-0 flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm"
        />
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="hidden"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-70"
        >
          {status === "sending" ? "Sending..." : "Notify me"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
