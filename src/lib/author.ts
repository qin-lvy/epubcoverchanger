import { siteUrl } from "@/lib/localized-routes";

export const authorName = "Qin";
export const authorPath = "/author/qin";
export const authorUrl = `${siteUrl}${authorPath}`;

/** Schema.org author used by every guide's Article/BlogPosting markup. */
export const authorPerson = {
  "@type": "Person",
  name: authorName,
  url: authorUrl,
} as const;
