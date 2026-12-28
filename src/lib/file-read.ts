/**
 * Android's system photo picker can hand Chrome a file that Chrome then refuses to
 * read, and that same file never becomes readable again; only a new pick helps
 * (https://issues.chromium.org/issues/586133901). Chrome opens that picker whenever
 * every accepted type is an image. This generic type opens the ordinary file chooser
 * instead, and unlike an empty accept it does not ask for camera or microphone access.
 */
export const FILES_PICKER_ACCEPT = "application/octet-stream";

/**
 * Only Chromium on Android treats the generic type as "any file"; Firefox, iOS and desktop
 * browsers may filter images out with it, so they get no filter. Android asking for the desktop site calls itself Linux, hence the touch check.
 */
export function filesPickerAccept(userAgent: string, maxTouchPoints = 0): string | undefined {
  const isAndroid = /Android/i.test(userAgent) || (/Linux/i.test(userAgent) && maxTouchPoints > 0);
  return isAndroid && /Chrome\//.test(userAgent) ? FILES_PICKER_ACCEPT : undefined;
}

export class FileReadError extends Error {
  /** An error name such as "NotReadableError", or "empty"; never the browser's message. */
  readonly reason: string;

  constructor(reason: string) {
    super("The file could not be read");
    this.reason = reason;
  }
}

const RETRY_DELAY_MS = 1000;
export const pauseBeforeRetry = () => new Promise<void>((resolve) => setTimeout(resolve, RETRY_DELAY_MS));

function readErrorName(error: unknown): string {
  const name = error instanceof Error || error instanceof DOMException ? error.name : "";
  return /^[A-Za-z]{1,40}$/.test(name) ? name : "other";
}

/** Reads a picked file. With `wait`, a failed read is tried once more after waiting. */
export async function readPickedFile(
  file: Pick<File, "arrayBuffer">,
  wait?: () => Promise<void>,
): Promise<{ buffer: ArrayBuffer; delayed: boolean }> {
  let reason = "empty";
  for (const delayed of [false, true]) {
    if (delayed) {
      if (!wait) break;
      await wait();
    }
    try {
      const buffer = await file.arrayBuffer();
      if (buffer.byteLength > 0) return { buffer, delayed };
      reason = "empty";
    } catch (error) {
      reason = readErrorName(error);
    }
  }
  throw new FileReadError(reason);
}

// Order matters: most browsers also claim to be Chrome or Safari.
const BROWSERS: [name: string, pattern: RegExp][] = [
  ["samsung", /SamsungBrowser\/(\d+)/],
  ["edge", /Edg(?:A|iOS)?\/(\d+)/],
  ["opera", /OPR\/(\d+)/],
  ["firefox", /(?:Firefox|FxiOS)\/(\d+)/],
  ["webview", /; wv\).*Chrome\/(\d+)/],
  ["chrome", /(?:Chrome|CriOS)\/(\d+)/],
  ["safari", /Version\/(\d+).*Safari\//],
];

export function getBrowser(userAgent: string): { name: string; version: number } {
  for (const [name, pattern] of BROWSERS) {
    const match = userAgent.match(pattern);
    if (match) return { name, version: Number(match[1]) };
  }
  return { name: "other", version: 0 };
}
