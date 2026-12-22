import { NextResponse } from "next/server";
import { cleanLicenseKey, licenseVerdict } from "@/lib/batch";

// Checks a batch license key with Dodo Payments. Dodo's validate endpoint needs no
// API key; it is called from here rather than from the browser because Dodo does
// not document CORS for it. DODO_LICENSE_API_BASE is https://test.dodopayments.com
// while testing and defaults to the live API.
const DEFAULT_API_BASE = "https://live.dodopayments.com";
const ATTEMPTS = 3;
const RETRY_DELAY_MS = 1200;

export async function POST(request: Request) {
  let licenseKey = "";
  try {
    const body = await request.json();
    licenseKey = typeof body?.licenseKey === "string" ? cleanLicenseKey(body.licenseKey) : "";
  } catch {
    // Treated as a missing key below.
  }
  if (!licenseKey) {
    return NextResponse.json({ valid: false, reason: "missing" }, { status: 400 });
  }

  const apiBase = (process.env.DODO_LICENSE_API_BASE || DEFAULT_API_BASE).replace(/\/$/, "");
  // Dodo limits how often it can be asked, so a busy answer is tried again shortly.
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
    try {
      const response = await fetch(`${apiBase}/licenses/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ license_key: licenseKey }),
        signal: AbortSignal.timeout(6000),
      });
      const verdict = licenseVerdict(response.status, await response.json().catch(() => null));
      if (verdict === "valid") return NextResponse.json({ valid: true });
      if (verdict === "invalid") return NextResponse.json({ valid: false, reason: "invalid" });
    } catch {
      // Network trouble or a timeout: try again, then report it as unavailable.
    }
  }
  return NextResponse.json({ valid: false, reason: "unavailable" }, { status: 502 });
}
