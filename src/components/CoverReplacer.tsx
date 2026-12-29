"use client";

import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  FileText,
  RefreshCw,
  Shield,
  Smartphone,
} from "lucide-react";
import type JSZip from "jszip";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  checkDRM,
  extractCover,
  formatFileSize,
  isCoverTooLarge,
  isValidCoverImage,
  isValidEpub,
} from "@/lib/epub";
import {
  formatDimensions,
  getBlobDimensions,
  getImageDimensions,
  FREE_SIZES,
  type CoverSize,
  type CoverTransform,
  type ImageDimensions,
} from "@/lib/cover-sizes";
import { captureToolEvent } from "@/lib/analytics";
import { CoverLoadError, getOsFamily, loadCoverImage, sizeBucket } from "@/lib/cover-image-load";
import { FileReadError, getBrowser, pauseBeforeRetry } from "@/lib/file-read";
import { useLocale } from "@/lib/i18n";
import {
  createWorkflowId,
  TOOL_FAILURE_EVENT,
  TOOL_FILES_EVENT,
  TOOL_FUNNEL_EVENTS,
} from "@/lib/tool-analytics";
import BeforeAfterSlider from "./BeforeAfterSlider";
import CoverCropEditor from "./CoverCropEditor";
import CoverSizeSelector from "./CoverSizeSelector";
import CoverUploader from "./CoverUploader";
import DownloadButton from "./DownloadButton";
import EpubUploader from "./EpubUploader";
import FilesFallback from "./FilesFallback";
import Toast from "./Toast";

type ToolState = "initial" | "cover-select" | "preview";

// English UI contract retained for the localized labels: "Output size" and
// "Centered automatically. Adjust if needed."

const MAX_EPUB_FILE_SIZE = 100 * 1024 * 1024;

/** Which browser and system opened a file; some of them cannot read what their picker returns. */
function deviceDetails() {
  const { userAgent, maxTouchPoints } = window.navigator;
  const browser = getBrowser(userAgent);
  return {
    os_family: getOsFamily(userAgent, maxTouchPoints),
    browser: browser.name,
    browser_version: browser.version,
  };
}

function getPlaceholderBefore(label: string) {
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="360" viewBox="0 0 240 360">
        <rect width="240" height="360" fill="#E5E7EB"/>
        <text x="120" y="180" text-anchor="middle" fill="#9CA3AF" font-family="sans-serif" font-size="14">${label}</text>
      </svg>`,
    )
  );
}

function revokeObjectUrl(url: string | null, preservedUrl?: string | null) {
  if (url && url !== preservedUrl && url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

function HeroLeft() {
  const { t } = useLocale();
  return (
    <div className="flex-1 max-lg:mt-6">
      <h1 className="mb-4 text-[32px] leading-[1.1] font-extrabold text-[#111827] lg:text-[48px]">
        {t("hero.title")}
      </h1>
      <p className="mb-8 text-base text-[#374151] lg:text-xl">
        {t("hero.auto")} {" "}
        <span className="ml-1.5 inline-block rounded-md bg-primary px-3 py-0.5 text-base font-bold text-white">
          {t("hero.free")}
        </span>
      </p>
      <ul className="flex flex-col gap-4">
        <li className="flex items-center">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100">
            <Shield className="h-5 w-5 text-success" />
          </span>
          <span className="ml-3 text-[15px] font-medium text-[#1F2937]">
            {t("hero.private")}
          </span>
        </li>
        <li className="flex items-center">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-light">
            <ArrowLeftRight className="h-5 w-5 text-primary" />
          </span>
          <span className="ml-3 text-[15px] font-medium text-[#1F2937]">
            {t("hero.preview")}
          </span>
        </li>
        <li className="flex items-center">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100">
            <Smartphone className="h-5 w-5 text-accent" />
          </span>
          <span className="ml-3 text-[15px] font-medium text-[#1F2937]">
            {t("hero.mobile")}
          </span>
        </li>
      </ul>
      <div className="mt-8">
        <p className="mb-3 text-sm font-semibold tracking-wide text-gray-500 uppercase">
          {t("hero.presets")}
        </p>
        <div className="flex flex-wrap gap-3">
          {[
            { name: "Amazon Kindle", color: "#FF9900", icon: "K" },
            { name: "Apple Books", color: "#007AFF", icon: "A" },
            { name: "Kobo", color: "#BF0000", icon: "K" },
            { name: "Google Play", color: "#34A853", icon: "G" },
            { name: "Standard EPUB", color: "#6B7280", icon: "E" },
          ].map((platform) => (
            <span
              key={platform.name}
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm"
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold text-white"
                style={{ backgroundColor: platform.color }}
              >
                {platform.icon}
              </span>
              {platform.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CoverReplacer() {
  const { t } = useLocale();
  const [workflowId, setWorkflowId] = useState<string | null>(null);
  const [state, setState] = useState<ToolState>("initial");
  const [isProcessingEpub, setIsProcessingEpub] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [epubZip, setEpubZip] = useState<JSZip | null>(null);
  const [epubFileName, setEpubFileName] = useState("");
  const [epubFileSize, setEpubFileSize] = useState(0);
  const [coverPath, setCoverPath] = useState<string | null>(null);
  const [beforeImageUrl, setBeforeImageUrl] = useState<string | null>(null);
  const [beforeImageDimensions, setBeforeImageDimensions] =
    useState<ImageDimensions | null>(null);
  const [afterImageUrl, setAfterImageUrl] = useState<string | null>(null);
  const [uploadedCoverFile, setUploadedCoverFile] = useState<File | null>(null);
  const [uploadedCoverPreviewUrl, setUploadedCoverPreviewUrl] = useState<
    string | null
  >(null);
  const [uploadedCoverDimensions, setUploadedCoverDimensions] =
    useState<ImageDimensions | null>(null);
  const [exportedCoverFile, setExportedCoverFile] = useState<File | null>(null);
  const [exportedCoverDimensions, setExportedCoverDimensions] =
    useState<ImageDimensions | null>(null);
  const [coverTransform, setCoverTransform] = useState<CoverTransform | null>(
    null,
  );
  const [selectedSize, setSelectedSize] = useState<CoverSize>(FREE_SIZES[0]);
  // The size can change while a cover is still loading; the crop step must follow the latest one.
  const latestSize = useRef(selectedSize);
  useEffect(() => {
    latestSize.current = selectedSize;
  }, [selectedSize]);
  const [showCropEditor, setShowCropEditor] = useState(false);
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const [offerFiles, setOfferFiles] = useState(false);
  const [isRereadingCover, setIsRereadingCover] = useState(false);
  // A slow read must not overwrite the result of a newer pick.
  const latestCoverPick = useRef(0);
  const latestEpubPick = useRef(0);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const resetAll = useCallback(() => {
    revokeObjectUrl(beforeImageUrl);
    revokeObjectUrl(afterImageUrl, uploadedCoverPreviewUrl);
    revokeObjectUrl(uploadedCoverPreviewUrl);
    setState("initial");
    setEpubZip(null);
    setEpubFileName("");
    setEpubFileSize(0);
    setCoverPath(null);
    setBeforeImageUrl(null);
    setBeforeImageDimensions(null);
    setAfterImageUrl(null);
    setUploadedCoverFile(null);
    setUploadedCoverPreviewUrl(null);
    setUploadedCoverDimensions(null);
    setExportedCoverFile(null);
    setExportedCoverDimensions(null);
    setCoverTransform(null);
    setSelectedSize(FREE_SIZES[0]);
    setShowCropEditor(false);
    setPendingCoverFile(null);
    setOfferFiles(false);
    setIsRereadingCover(false);
    latestCoverPick.current += 1;
    setWorkflowId(null);
  }, [afterImageUrl, beforeImageUrl, uploadedCoverPreviewUrl]);

  const handleChangeEpub = useCallback(() => {
    if (beforeImageUrl && beforeImageUrl.startsWith("blob:")) {
      URL.revokeObjectURL(beforeImageUrl);
    }
    setEpubZip(null);
    setEpubFileName("");
    setEpubFileSize(0);
    setCoverPath(null);
    setBeforeImageUrl(null);
    setBeforeImageDimensions(null);
    setState("initial");
  }, [beforeImageUrl]);

  const handleEpubSelect = useCallback(
    async (file: File) => {
      const pick = (latestEpubPick.current += 1);
      setIsProcessingEpub(false);
      const newWorkflowId = createWorkflowId();
      setWorkflowId(newWorkflowId);
      captureToolEvent(TOOL_FUNNEL_EVENTS[0], { workflow_id: newWorkflowId });

      if (!isValidEpub(file)) {
        captureToolEvent(TOOL_FAILURE_EVENT, {
          workflow_id: newWorkflowId,
          stage: "epub_validation",
          reason: "invalid_file_type",
        });
        showToast(t("error.invalidEpub"));
        return;
      }
      if (file.size > MAX_EPUB_FILE_SIZE) {
        captureToolEvent(TOOL_FAILURE_EVENT, {
          workflow_id: newWorkflowId,
          stage: "epub_validation",
          reason: "file_too_large",
        });
        showToast(t("error.epubLarge"));
        return;
      }

      setIsProcessingEpub(true);
      try {
        const result = await extractCover(file, pauseBeforeRetry);
        if (pick !== latestEpubPick.current) return;

        if (checkDRM(result.zip)) {
          captureToolEvent(TOOL_FAILURE_EVENT, {
            workflow_id: newWorkflowId,
            stage: "epub_parse",
            reason: "drm_protected",
          });
          showToast(
            t("error.drm"),
          );
          return;
        }

        captureToolEvent(TOOL_FUNNEL_EVENTS[1], {
          workflow_id: newWorkflowId,
          has_existing_cover: Boolean(result.coverBlob),
          ...deviceDetails(),
        });

        setEpubZip(result.zip);
        setEpubFileName(result.fileName);
        setEpubFileSize(result.fileSize);
        setCoverPath(result.coverPath);

        if (beforeImageUrl && beforeImageUrl.startsWith("blob:")) {
          URL.revokeObjectURL(beforeImageUrl);
        }

        if (result.coverBlob) {
          const url = URL.createObjectURL(result.coverBlob);
          setBeforeImageUrl(url);
          getBlobDimensions(result.coverBlob)
            .then(setBeforeImageDimensions)
            .catch(() => setBeforeImageDimensions(null));
        } else {
          setBeforeImageUrl(null);
          setBeforeImageDimensions(null);
          showToast(
            t("error.noCover"),
          );
        }

        if (exportedCoverFile && afterImageUrl) {
          setState("preview");
        } else {
          setState("cover-select");
        }
      } catch (error) {
        const readError = error instanceof FileReadError ? error.reason : null;
        captureToolEvent(TOOL_FAILURE_EVENT, {
          workflow_id: newWorkflowId,
          stage: "epub_parse",
          reason: readError ? "file_unreadable" : "parse_error",
          size_bucket: sizeBucket(file.size),
          ...deviceDetails(),
          ...(readError ? { read_error: readError } : {}),
        });
        if (pick !== latestEpubPick.current) return;
        showToast(
          t(readError ? "error.epubUnreadable" : "error.corrupt"),
        );
      } finally {
        if (pick === latestEpubPick.current) setIsProcessingEpub(false);
      }
    },
    [afterImageUrl, beforeImageUrl, exportedCoverFile, showToast, t],
  );

  const handleCoverSelect = useCallback(
    async (selectedFile: File, picker?: "files") => {
      const pick = (latestCoverPick.current += 1);
      setIsRereadingCover(false);
      const pickerDetails = picker ? { picker } : {};

      if (!isValidCoverImage(selectedFile)) {
        if (workflowId) {
          captureToolEvent(TOOL_FAILURE_EVENT, {
            workflow_id: workflowId,
            stage: "cover_validation",
            reason: "invalid_file_type",
            ...pickerDetails,
          });
        }
        showToast(t("error.invalidImage"));
        return;
      }
      if (isCoverTooLarge(selectedFile)) {
        if (workflowId) {
          captureToolEvent(TOOL_FAILURE_EVENT, {
            workflow_id: workflowId,
            stage: "cover_validation",
            reason: "file_too_large",
            ...pickerDetails,
          });
        }
        showToast(t("error.imageLarge"));
        return;
      }

      try {
        const { file, dimensions, retried, delayed } = await loadCoverImage(
          selectedFile,
          getImageDimensions,
          () => {
            if (pick === latestCoverPick.current) setIsRereadingCover(true);
            return pauseBeforeRetry();
          },
        );
        if (pick !== latestCoverPick.current) return;
        setOfferFiles(false);
        const size = latestSize.current;
        if (workflowId) {
          captureToolEvent(TOOL_FUNNEL_EVENTS[2], {
            workflow_id: workflowId,
            image_type: file.type,
            target_preset: size.id,
            ...(retried ? { load_retried: true } : {}),
            ...(delayed ? { read_delayed: true } : {}),
            ...pickerDetails,
            ...deviceDetails(),
          });
        }
        const previewUrl = URL.createObjectURL(file);
        revokeObjectUrl(afterImageUrl, uploadedCoverPreviewUrl);
        revokeObjectUrl(uploadedCoverPreviewUrl);

        setUploadedCoverFile(file);
        setUploadedCoverPreviewUrl(previewUrl);
        setUploadedCoverDimensions(dimensions);
        setCoverTransform(null);

        setAfterImageUrl(null);
        setExportedCoverFile(null);
        setExportedCoverDimensions(null);

        if (size.width === 0) {
          setAfterImageUrl(previewUrl);
          setExportedCoverFile(file);
          setExportedCoverDimensions(dimensions);
          setShowCropEditor(false);
          setPendingCoverFile(null);
          setState("preview");
          if (workflowId) {
            captureToolEvent(TOOL_FUNNEL_EVENTS[3], {
              workflow_id: workflowId,
              preparation_mode: "original",
              target_preset: size.id,
            });
          }
          return;
        }

        setPendingCoverFile(file);
        setShowCropEditor(true);
      } catch (error) {
        const loadError = error instanceof CoverLoadError ? error : null;
        if (workflowId) {
          captureToolEvent(TOOL_FAILURE_EVENT, {
            workflow_id: workflowId,
            stage: "cover_prepare",
            reason: "image_load_error",
            image_type: selectedFile.type,
            // Errors thrown after the image loaded are not decode failures; keep them apart.
            detected_format: loadError?.detectedFormat ?? "other_error",
            file_readable: loadError?.fileReadable ?? true,
            size_bucket: sizeBucket(selectedFile.size),
            ...(loadError?.readError ? { read_error: loadError.readError } : {}),
            ...pickerDetails,
            ...deviceDetails(),
          });
        }
        if (pick !== latestCoverPick.current) return;
        if (loadError && !loadError.fileReadable) setOfferFiles(true);
        showToast(
          t(
            loadError?.detectedFormat === "heic"
              ? "error.imageHeic"
              : loadError && !loadError.fileReadable
                ? "error.imageUnreadable"
                : "error.imageLoad",
          ),
        );
      } finally {
        if (pick === latestCoverPick.current) setIsRereadingCover(false);
      }
    },
    [afterImageUrl, showToast, t, uploadedCoverPreviewUrl, workflowId],
  );

  const handleCropConfirm = useCallback(
    (
      exportedFile: File,
      transform: CoverTransform,
      outputDimensions: ImageDimensions,
    ) => {
      revokeObjectUrl(afterImageUrl, uploadedCoverPreviewUrl);
      const url = URL.createObjectURL(exportedFile);
      setAfterImageUrl(url);
      setExportedCoverFile(exportedFile);
      setExportedCoverDimensions(outputDimensions);
      setCoverTransform(transform);
      setShowCropEditor(false);
      setPendingCoverFile(null);
      setState("preview");
      if (workflowId) {
        captureToolEvent(TOOL_FUNNEL_EVENTS[3], {
          workflow_id: workflowId,
          preparation_mode: transform.mode,
          target_preset: selectedSize.id,
        });
      }
    },
    [afterImageUrl, selectedSize.id, uploadedCoverPreviewUrl, workflowId],
  );
  const handleCropCancel = useCallback(() => {
    setShowCropEditor(false);
    setPendingCoverFile(null);
  }, []);

  const beforeForSlider = beforeImageUrl ?? getPlaceholderBefore(t("error.noCover"));
  const activeTargetDimensions =
    uploadedCoverDimensions && selectedSize.width === 0
      ? uploadedCoverDimensions
      : selectedSize.width > 0 && selectedSize.height > 0
        ? { width: selectedSize.width, height: selectedSize.height }
        : null;

  const previewAspectProps =
    activeTargetDimensions
      ? {
          aspectWidth: activeTargetDimensions.width,
          aspectHeight: activeTargetDimensions.height,
        }
      : {};

  if (state === "preview" && afterImageUrl && exportedCoverFile && epubZip) {
    return (
      <section className="bg-gray-50 px-6 py-12 lg:px-6 lg:py-20">
        <div className="mx-auto max-w-[1280px]">
          <h2 className="mb-6 text-center text-2xl font-bold text-gray-800">
            {t("preview.title")}
          </h2>

          <BeforeAfterSlider
            beforeImage={beforeForSlider}
            afterImage={afterImageUrl}
            showcase
            {...previewAspectProps}
          />

          <div className="mx-auto mt-4 grid max-w-[760px] gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-600 shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold tracking-wide text-gray-400 uppercase">
                {t("preview.original")}
              </p>
              <p className="mt-1 font-semibold text-gray-800">
                {formatDimensions(beforeImageDimensions)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide text-gray-400 uppercase">
                {t("preview.new")}
              </p>
              <p className="mt-1 font-semibold text-gray-800">
                {formatDimensions(exportedCoverDimensions)} ·{" "}
                {coverTransform?.mode ?? "original"}
              </p>
            </div>
          </div>

          <CoverSizeSelector
            selected={selectedSize}
            onChange={(size) => {
              setSelectedSize(size);
              if (
                uploadedCoverFile &&
                uploadedCoverDimensions &&
                uploadedCoverPreviewUrl
              ) {
                revokeObjectUrl(afterImageUrl, uploadedCoverPreviewUrl);
                if (size.width === 0) {
                  setAfterImageUrl(uploadedCoverPreviewUrl);
                  setExportedCoverFile(uploadedCoverFile);
                  setExportedCoverDimensions(uploadedCoverDimensions);
                  setCoverTransform(null);
                  return;
                }
                setAfterImageUrl(null);
                setExportedCoverFile(null);
                setExportedCoverDimensions(null);
                setPendingCoverFile(uploadedCoverFile);
                setShowCropEditor(true);
                setState("cover-select");
              }
            }}
          />

          <DownloadButton
            zip={epubZip}
            coverPath={coverPath}
            newCoverFile={exportedCoverFile}
            originalFileName={epubFileName}
            workflowId={workflowId ?? undefined}
            onError={showToast}
          />

          <div className="mt-6 flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={handleChangeEpub}
              className="cursor-pointer text-sm text-primary hover:text-primary-hover"
            >
                {t("preview.changeEpub")}
            </button>
            <button
              type="button"
              onClick={() => {
                revokeObjectUrl(afterImageUrl, uploadedCoverPreviewUrl);
                revokeObjectUrl(uploadedCoverPreviewUrl);
                setAfterImageUrl(null);
                setUploadedCoverFile(null);
                setUploadedCoverPreviewUrl(null);
                setUploadedCoverDimensions(null);
                setExportedCoverFile(null);
                setExportedCoverDimensions(null);
                setCoverTransform(null);
                setPendingCoverFile(null);
                setShowCropEditor(false);
                setState("cover-select");
              }}
              className="cursor-pointer text-sm text-primary hover:text-primary-hover"
            >
                {t("preview.changeCover")}
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="cursor-pointer text-sm text-primary hover:text-primary-hover"
            >
                {t("preview.startOver")}
            </button>
          </div>
        </div>
        {toastMessage && (
          <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
        )}
      </section>
    );
  }

  if (state === "cover-select") {
    return (
      <section className="bg-gray-50 px-6 py-12 lg:px-6 lg:py-20">
        <div className="mx-auto max-w-[1280px]">
          <div
            className={`flex flex-col items-center gap-6 ${
              showCropEditor
                ? "lg:grid lg:grid-cols-[300px_1fr] lg:items-start"
                : "lg:flex-row lg:justify-center"
            }`}
          >
            <div className="flex shrink-0 flex-col items-center gap-2">
              <div className="flex h-[240px] w-[180px] items-center justify-center overflow-hidden rounded-lg bg-white shadow-[0_4px_12px_rgba(0,0,0,0.1)] lg:h-[360px] lg:w-[260px]">
              {beforeImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={beforeImageUrl}
                  alt={t("preview.original")}
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gray-200 text-sm text-gray-400">
                  {t("error.noCover")}
                </div>
              )}
              </div>
              <p className="text-center text-xs text-gray-500">
                {t("preview.original")} · {formatDimensions(beforeImageDimensions)}
              </p>
            </div>

            <ArrowDown className="h-6 w-6 text-gray-400 lg:hidden" />
            {!showCropEditor && (
              <ArrowRight className="mx-6 hidden h-6 w-6 shrink-0 text-gray-400 lg:block" />
            )}

            {!showCropEditor && (
              <div className="w-full max-w-[480px] rounded-2xl bg-white p-8 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.02)] max-lg:max-w-full max-lg:p-6">
                <div className="mb-4">
                  <label className="mb-2 block text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    {t("size.output")}
                  </label>
                  <select
                    value={selectedSize.id}
                    onChange={(e) => {
                      const found = FREE_SIZES.find((s) => s.id === e.target.value);
                      if (found) setSelectedSize(found);
                    }}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  >
                    {FREE_SIZES.map((size) => (
                      <option key={size.id} value={size.id}>
                        {size.label}{" "}
                        {size.width > 0
                          ? `(${size.width} x ${size.height})`
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <CoverUploader onFileSelect={handleCoverSelect} isLoading={isRereadingCover} />
                {offerFiles && (
                  <FilesFallback
                    onOpen={() => {
                      if (workflowId) {
                        captureToolEvent(TOOL_FILES_EVENT, { workflow_id: workflowId, ...deviceDetails() });
                      }
                    }}
                    onFileSelect={(file) => handleCoverSelect(file, "files")}
                  />
                )}
              </div>
            )}

            {showCropEditor &&
              pendingCoverFile &&
              uploadedCoverPreviewUrl &&
              selectedSize.width > 0 && (
              <CoverCropEditor
                key={`${selectedSize.id}-${pendingCoverFile.name}-${pendingCoverFile.size}`}
                imageFile={pendingCoverFile}
                imagePreviewUrl={uploadedCoverPreviewUrl}
                imageDimensions={
                  uploadedCoverDimensions ?? {
                    width: selectedSize.width,
                    height: selectedSize.height,
                  }
                }
                targetWidth={selectedSize.width}
                targetHeight={selectedSize.height}
                targetLabel={selectedSize.label}
                onCropConfirm={handleCropConfirm}
                onCancel={handleCropCancel}
              />
            )}
          </div>

          <div className="mt-8 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <FileText className="h-4 w-4" />
              <span>
                {epubFileName} ({formatFileSize(epubFileSize)})
              </span>
            </div>
            <button
              type="button"
              onClick={resetAll}
              className="flex cursor-pointer items-center gap-1 text-sm text-primary hover:text-primary-hover"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t("preview.changeEpub")}
            </button>
          </div>
        </div>
        {toastMessage && (
          <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
        )}
      </section>
    );
  }

  return (
    <section className="bg-gray-50 px-6 pt-16 pb-16 lg:px-6 lg:pt-28 lg:pb-28">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 lg:flex-row lg:items-center lg:gap-12">
        <HeroLeft />
        <EpubUploader
          onFileSelect={handleEpubSelect}
          isLoading={isProcessingEpub}
        />
      </div>
      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
      )}
    </section>
  );
}
