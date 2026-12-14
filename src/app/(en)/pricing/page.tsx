import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pricing: Free Cover Changer, $2.99 Batch Mode | Epub Cover Changer",
  description:
    "Changing one EPUB cover at a time is free, with no account, watermark or upload. Batch mode for many books at once is $2.99 once. Compare with calibre and Sigil.",
  alternates: { canonical: "https://epubcoverchanger.com/pricing" },
};

const included = [
  "Change the cover of one EPUB at a time, as often as you like",
  "EPUB files up to 100MB",
  "Files stay in your browser and are never uploaded",
  "Cover size presets for Kindle, Apple Books, Kobo, and Google Play Books",
  "Fit and Fill positioning before you save",
  "No watermark, no quality downgrade, no account",
  "The EPUB metadata editor (title, author, and other book details)",
];

const comparison = [
  { label: "Price", us: "Free; batch mode $2.99 once", calibre: "Free, open source", sigil: "Free, open source" },
  { label: "Install", us: "None, runs in the browser", calibre: "Desktop app", sigil: "Desktop app" },
  { label: "Works on a phone", us: "Yes, in the phone's browser", calibre: "No", sigil: "No" },
  { label: "Files leave your device", us: "No", calibre: "No", sigil: "No" },
  { label: "Many books at once", us: <>Yes, with <Link href="/batch" className="text-primary hover:underline">batch mode</Link> ($2.99 once)</>, calibre: "Yes for metadata; a custom cover is set one book at a time", sigil: "No, one book at a time" },
  { label: "Edit the book's HTML and CSS", us: "No", calibre: "Yes, with its book editor", sigil: "Yes" },
];

export default function PricingPage() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold tracking-[0.2em] text-primary uppercase">
          Pricing
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-950 md:text-5xl">
          The cover changer is free. Batch mode is $2.99 once.
        </h1>
        <p className="mt-5 text-lg leading-8 text-gray-600">
          Changing one book at a time has no limit and no sign-up. The tools run in
          your browser, so a cover change costs us almost nothing to serve. If you
          need to change many books at once, batch mode pairs your books with their
          covers and downloads them in one zip, for a single payment.
        </p>
      </div>

      <div className="mt-14 rounded-3xl border border-primary bg-blue-50 p-8 shadow-sm">
        <h2 className="text-2xl font-semibold text-gray-950">What you get for $0</h2>
        <ul className="mt-6 space-y-3 text-gray-700">
          {included.map((item) => (
            <li key={item} className="flex gap-3">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <Link
          href="/"
          className="mt-8 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Change an EPUB cover
        </Link>
      </div>

      <div className="mt-10 rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-semibold text-gray-950">Batch mode: $2.99 once</h2>
        <p className="mt-4 leading-7 text-gray-600">
          Add many EPUBs and their cover images together; they pair up by file name,
          every book gets one screen size, and you download them all in one zip. The
          first 3 books are free in each browser. One payment unlocks the rest: no
          subscription, no account, and the books never leave your browser.
        </p>
        <Link
          href="/batch"
          className="mt-6 inline-flex items-center justify-center rounded-xl border border-primary px-5 py-3 text-sm font-semibold text-primary hover:bg-blue-50"
        >
          Open batch mode
        </Link>
      </div>

      <div className="mt-10 rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-semibold text-gray-950">
          How it compares with calibre and Sigil
        </h2>
        <p className="mt-4 leading-7 text-gray-600">
          calibre and Sigil are free desktop programs that can also change an EPUB
          cover. They do more, but you have to install them. Here is where each one
          fits.
        </p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm text-gray-700">
            <thead>
              <tr className="border-b border-gray-200 text-gray-950">
                <th className="py-3 pr-4 font-semibold"> </th>
                <th className="py-3 pr-4 font-semibold">Epub Cover Changer</th>
                <th className="py-3 pr-4 font-semibold">calibre</th>
                <th className="py-3 font-semibold">Sigil</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row.label} className="border-b border-gray-100">
                  <th scope="row" className="py-3 pr-4 font-medium text-gray-950">
                    {row.label}
                  </th>
                  <td className="py-3 pr-4">{row.us}</td>
                  <td className="py-3 pr-4">{row.calibre}</td>
                  <td className="py-3">{row.sigil}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-10 rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-semibold text-gray-950">
          When a desktop tool is the better choice
        </h2>
        <div className="mt-4 space-y-4 leading-7 text-gray-600">
          <p>
            Use this site when you have one book, or a few, and want the new cover
            in a minute without installing anything, including on a phone.
          </p>
          <p>
            If you look after hundreds of books, calibre is worth installing: it
            keeps a library and can edit the metadata of many books at once. Our
            guide to{" "}
            <Link href="/blog/change-epub-cover-calibre" className="text-primary hover:underline">
              changing an EPUB cover in calibre
            </Link>{" "}
            walks through it. If you already have a cover image for each book and
            only want the EPUB files fixed,{" "}
            <Link href="/batch" className="text-primary hover:underline">batch mode</Link>{" "}
            does that without installing anything. If you want to edit the book&apos;s own HTML and CSS,
            Sigil is the better fit.
          </p>
        </div>
      </div>
    </section>
  );
}
