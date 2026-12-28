export const TOOL_FUNNEL_EVENTS = [
  "tool_epub_selected",
  "tool_epub_parsed",
  "tool_cover_selected",
  "tool_cover_prepared",
  "tool_download_clicked",
  "tool_epub_generated",
] as const;

export const TOOL_SAVE_EVENT = "tool_save_clicked";

/** The fallback file chooser was opened; a pick that follows carries picker "files". */
export const TOOL_FILES_EVENT = "tool_files_clicked";

export const TOOL_FAILURE_EVENT = "tool_failed";

/** Metadata editor funnel; failures reuse TOOL_FAILURE_EVENT with tool "metadata". */
export const METADATA_EVENTS = [
  "metadata_epub_selected",
  "metadata_epub_parsed",
  "metadata_epub_generated",
] as const;

export const TOOL_FAILURE_STAGES = ["epub_validation", "epub_parse", "cover_validation", "cover_prepare", "download"] as const;
export const TOOL_FAILURE_REASONS = ["invalid_file_type", "file_too_large", "drm_protected", "parse_error", "file_unreadable", "image_load_error", "generation_error"] as const;
export const TOOL_ALLOWED_PROPERTY_KEYS = ["workflow_id", "tool", "stage", "reason", "has_existing_cover", "image_type", "target_preset", "preparation_mode", "had_language", "changed_fields", "detected_format", "file_readable", "size_bucket", "os_family", "load_retried", "read_error", "read_delayed", "picker", "browser", "browser_version"] as const;

type ToolFunnelEvent = (typeof TOOL_FUNNEL_EVENTS)[number];
type ToolFailureStage = (typeof TOOL_FAILURE_STAGES)[number];
type ToolFailureReason = (typeof TOOL_FAILURE_REASONS)[number];
export type ToolEvent =
  | ToolFunnelEvent
  | (typeof METADATA_EVENTS)[number]
  | typeof TOOL_SAVE_EVENT
  | typeof TOOL_FILES_EVENT
  | typeof TOOL_FAILURE_EVENT;
export type ToolEventProperties = {
  workflow_id: string;
  tool?: "metadata";
  stage?: ToolFailureStage;
  reason?: ToolFailureReason;
  has_existing_cover?: boolean;
  image_type?: string;
  target_preset?: string;
  preparation_mode?: string;
  had_language?: boolean;
  /** Comma-separated field names, e.g. "title,language" — never the values. */
  changed_fields?: string;
  /** Cover image diagnostics: format from the file header, never the image itself. */
  detected_format?: string;
  file_readable?: boolean;
  size_bucket?: string;
  os_family?: string;
  load_retried?: boolean;
  /** Error name only, e.g. "NotReadableError"; browser messages can hold a file address. */
  read_error?: string;
  /** The file became readable after a short pause. */
  read_delayed?: boolean;
  /** "files" when the visitor used the fallback chooser after a failed read. */
  picker?: "files";
  browser?: string;
  browser_version?: number;
};

export function sanitizeToolProperties(properties: Record<string, unknown>): Record<string, string | number | boolean | null | undefined> {
  return Object.fromEntries(TOOL_ALLOWED_PROPERTY_KEYS.flatMap((key) => key in properties ? [[key, properties[key]]] : [])) as Record<string, string | number | boolean | null | undefined>;
}


const PRODUCTION_HOSTS = ["epubcoverchanger.com", "www.epubcoverchanger.com"];

/** Vercel previews and local builds share the PostHog token, so only the live site reports. */
export function isProductionHost(hostname: string): boolean {
  return PRODUCTION_HOSTS.includes(hostname);
}

export function createWorkflowId(): string {
  if (typeof crypto?.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `workflow_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export type LandingSource = {
  referringDomain?: string;
  utmSource?: string;
};

/**
 * Where a visit came from: the linking site's domain (never its full URL) and the
 * utm_source tag. Links from our own pages are not a source.
 */
export function getLandingSource(referrer: string, search: string, ownHostname: string): LandingSource {
  const source: LandingSource = {};
  const bareHost = (host: string) => host.toLowerCase().replace(/^www\./, "");

  try {
    const host = new URL(referrer).hostname;
    if (host && bareHost(host) !== bareHost(ownHostname)) source.referringDomain = host.toLowerCase();
  } catch {
    // No referrer (typed URL, bookmark, app) or one we cannot parse.
  }

  const utmSource = new URLSearchParams(search).get("utm_source")?.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 64);
  if (utmSource) source.utmSource = utmSource;

  return source;
}
