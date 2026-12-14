import { NextResponse } from "next/server";
import { cleanLicenseKey } from "@/lib/batch";

// Checks a batch license key with Dodo Payments. Dodo's validate endpoint needs no
// API key; it is called from here rather than from the browser because Dodo does
// not document CORS for it. DODO_LICENSE_API_BASE is https://test.dodopayments.com
// while testing and defaults to the live API.
const DEFAULT_API_BASE = "https://live.dodopayments.com";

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
  try {
    const response = await fetch(`${apiBase}/licenses/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ license_key: licenseKey }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      // 4xx: Dodo does not know the key or rejects its format.
      const reason = response.status >= 500 ? "unavailable" : "invalid";
      return NextResponse.json({ valid: false, reason }, { status: response.status >= 500 ? 502 : 200 });
    }
    const data = (await response.json()) as { valid?: unknown };
    return NextResponse.json({ valid: data.valid === true, reason: data.valid === true ? undefined : "invalid" });
  } catch {
    return NextResponse.json({ valid: false, reason: "unavailable" }, { status: 502 });
  }
}
