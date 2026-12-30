import type { ImageDimensions } from "./cover-sizes.ts";
import { FileReadError, readPickedFile } from "./file-read.ts";

export type OsFamily = "ios" | "android" | "other";
export type DetectedImageFormat = "jpeg" | "png" | "webp" | "gif" | "heic" | "avif" | "unknown";

const HEIC_BRANDS = ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"];
const AVIF_BRANDS = ["avif", "avis"];

/** Identifies an image by its first bytes; the browser-reported type only reflects the file name. */
export function detectImageFormat(bytes: Uint8Array): DetectedImageFormat {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(0, 4) === "GIF8") return "gif";
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (AVIF_BRANDS.includes(brand)) return "avif";
    if (HEIC_BRANDS.includes(brand)) return "heic";
  }
  return "unknown";
}

export function sizeBucket(bytes: number): "under_1mb" | "1_5mb" | "over_5mb" {
  if (bytes < 1024 * 1024) return "under_1mb";
  if (bytes < 5 * 1024 * 1024) return "1_5mb";
  return "over_5mb";
}

export function getOsFamily(userAgent: string, maxTouchPoints = 0): OsFamily {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  if (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "other";
}

export class CoverLoadError extends Error {
  readonly detectedFormat: DetectedImageFormat;
  readonly fileReadable: boolean;
  readonly readError?: string;

  constructor(detectedFormat: DetectedImageFormat, fileReadable: boolean, readError?: string) {
    super("Failed to load image");
    this.detectedFormat = detectedFormat;
    this.fileReadable = fileReadable;
    this.readError = readError;
  }
}

export interface LoadedCover {
  file: File;
  dimensions: ImageDimensions;
  retried: boolean;
  /** The bytes only became readable after a short pause. */
  delayed: boolean;
}

/**
 * Loads a chosen cover image and keeps its bytes in memory. A phone can refuse to read a
 * picked photo at any later moment, so cropping and downloading must not go back to the file.
 * With `wait`, unreadable bytes are tried once more. If the picked file does not decode,
 * the in-memory copy is tried, since the bytes may have become readable by then.
 */
export async function loadCoverImage(
  file: File,
  getDimensions: (file: File) => Promise<ImageDimensions>,
  wait?: () => Promise<void>,
): Promise<LoadedCover> {
  const decoded = await getDimensions(file).catch(() => null);

  const { buffer, delayed } = await readPickedFile(file, wait).catch((error) => {
    throw new CoverLoadError("unknown", false, error instanceof FileReadError ? error.reason : undefined);
  });
  const copy = new File([buffer], file.name, { type: file.type, lastModified: file.lastModified });
  if (decoded) return { file: copy, dimensions: decoded, retried: false, delayed };

  try {
    return { file: copy, dimensions: await getDimensions(copy), retried: true, delayed };
  } catch {
    const format = detectImageFormat(new Uint8Array(buffer, 0, Math.min(32, buffer.byteLength)));
    throw new CoverLoadError(format, true);
  }
}
