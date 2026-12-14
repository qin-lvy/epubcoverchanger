import {
  getLandingSource,
  isProductionHost,
  sanitizeToolProperties,
  type ToolEvent,
  type ToolEventProperties,
} from "@/lib/tool-analytics";

type AnalyticsProperties = Record<string, string | number | boolean | null | undefined>;

const DISTINCT_ID_KEY = "ecc_distinct_id";

export type DeviceCategory = "desktop" | "mobile" | "tablet";

export function getDeviceCategory(userAgent: string, maxTouchPoints = 0): DeviceCategory {
  if (/iPad|Tablet|PlayBook|Silk/i.test(userAgent)) return "tablet";
  if (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) return "tablet";
  if (/Android/i.test(userAgent) && !/Mobile/i.test(userAgent)) return "tablet";
  if (/Mobile|iPhone|iPod|Android/i.test(userAgent)) return "mobile";
  return "desktop";
}

function getPostHogConfig() {
  return {
    token: process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
  };
}

function getDistinctId() {
  if (typeof window === "undefined") return "server";

  const existing = window.localStorage.getItem(DISTINCT_ID_KEY);
  if (existing) return existing;

  const id =
    typeof window.crypto?.randomUUID === "function"
      ? window.crypto.randomUUID()
      : `anon_${Date.now()}_${Math.random().toString(16).slice(2)}`;

  window.localStorage.setItem(DISTINCT_ID_KEY, id);
  return id;
}

export function captureEvent(
  event: string,
  properties: AnalyticsProperties = {},
) {
  if (typeof window === "undefined") return;
  if (!isProductionHost(window.location.hostname)) return;

  const { token, host } = getPostHogConfig();
  if (!token || !host) return;

  const payload = {
    api_key: token,
    event,
    distinct_id: getDistinctId(),
    properties: {
      ...properties,
      app: "epubcoverchanger",
      device_category: getDeviceCategory(window.navigator.userAgent, window.navigator.maxTouchPoints),
      $current_url: window.location.pathname,
      $pathname: window.location.pathname,
      path: window.location.pathname,
    },
  };

  const body = JSON.stringify(payload);
  const endpoint = `${host.replace(/\/$/, "")}/capture/`;

  if (navigator.sendBeacon) {
    navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
    return;
  }

  void fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {
    // Analytics must never break the product experience.
  });
}

// document.referrer keeps the first page's referrer during in-app navigation, so the source is sent once per page load.
let landingSourceSent = false;

export function capturePageView(path: string) {
  const properties: AnalyticsProperties = { path };

  if (typeof window !== "undefined" && !landingSourceSent) {
    landingSourceSent = true;
    const { referringDomain, utmSource } = getLandingSource(document.referrer, window.location.search, window.location.hostname);
    properties.$referring_domain = referringDomain;
    properties.utm_source = utmSource;
  }

  captureEvent("$pageview", properties);
}

export function captureToolEvent(
  event: ToolEvent,
  properties: ToolEventProperties,
) {
  captureEvent(event, sanitizeToolProperties(properties));
}
