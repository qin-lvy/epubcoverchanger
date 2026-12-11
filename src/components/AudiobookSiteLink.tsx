"use client";

import { captureEvent } from "@/lib/analytics";

export function AudiobookSiteLink() {
  return (
    <a
      href="https://m4bconverter.com/"
      className="text-primary hover:underline"
      onClick={() => captureEvent("sister_site_clicked", { source: "metadata_editor_page", target: "m4bconverter" })}
    >
      M4B Converter
    </a>
  );
}
