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
  /** The bytes only became readable after a short pause. */
  delayed: boolean;
}

/**
 * Loads a chosen cover image. A phone can refuse to read a picked photo at any moment after
 * the pick, so its bytes are copied into memory before anything else, and the preview, the
 * crop and the download all use that copy. With `wait`, unreadable bytes are tried once more.
 */
export async function loadCoverImage(
  file: File,
  getDimensions: (file: File) => Promise<ImageDimensions>,
  wait?: () => Promise<void>,
): Promise<LoadedCover> {
  const { buffer, delayed } = await readPickedFile(file, wait).catch((error) => {
    throw new CoverLoadError("unknown", false, error instanceof FileReadError ? error.reason : undefined);
  });
  const copy = new File([buffer], file.name, { type: file.type, lastModified: file.lastModified });
  try {
    return { file: copy, dimensions: await getDimensions(copy), delayed };
  } catch {
    const format = detectImageFormat(new Uint8Array(buffer, 0, Math.min(32, buffer.byteLength)));
    throw new CoverLoadError(format, true);
  }
}
