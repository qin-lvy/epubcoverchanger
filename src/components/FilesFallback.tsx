"use client";

import { useEffect, useRef } from "react";
import { filesPickerAccept } from "@/lib/file-read";
import { useLocale } from "@/lib/i18n";

/** Shown only after a failed read, so the everyday picker stays as it is. */
export default function FilesFallback({
  onOpen,
  onFileSelect,
}: {
  onOpen: () => void;
  onFileSelect: (file: File) => void;
}) {
  const { t } = useLocale();
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { userAgent, maxTouchPoints } = window.navigator;

  // On a phone the button would otherwise appear below the visible part of the page.
  useEffect(() => {
    boxRef.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <div ref={boxRef} className="mt-4 scroll-mb-6 rounded-xl border border-gray-200 bg-white p-4 text-center">
      <p className="text-sm text-gray-600">{t("uploader.filesHelp")}</p>
      <input
        ref={inputRef}
        type="file"
        accept={filesPickerAccept(userAgent, maxTouchPoints)}
        aria-label={t("uploader.filesButton")}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelect(file);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        className="mt-3 inline-flex min-h-11 items-center rounded-[24px] border border-primary px-6 py-2.5 text-sm font-semibold text-primary transition-colors duration-150 hover:bg-primary-light"
        onClick={() => {
          onOpen();
          inputRef.current?.click();
        }}
      >
        {t("uploader.filesButton")}
      </button>
    </div>
  );
}
