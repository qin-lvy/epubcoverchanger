import type { Metadata } from "next";
import Link from "next/link";
import { authorPath, authorPerson } from "@/lib/author";
import { BlogFigure } from "@/components/BlogFigure";
import { Cite, SourceList, type BlogSource } from "@/components/BlogSources";
import { siteUrl } from "@/lib/localized-routes";

const pageUrl = `${siteUrl}/blog/change-epub-cover-android`;
const title = "How to Change an EPUB Cover on Android (No App to Install)";
const description =
  "Change an EPUB cover on an Android phone or tablet in Chrome, then open the new book in Google Play Books, Kindle or Kobo. Step by step, free, nothing uploaded.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  openGraph: { title, description, url: pageUrl, type: "article" },
};

const sources: BlogSource[] = [
  {
    label: "Google Play Help: Upload PDF and EPUB files to your library (Android phone & tablet)",
    url: "https://support.google.com/googleplay/answer/11012086?hl=en",
  },
  {
    label: "W3C EPUB 3.3: the cover-image property",
    url: "https://www.w3.org/TR/epub-33/#sec-cover-image",
  },
  {
    label: "MDN Web Docs: Navigator.share() (sharing files from a web page)",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share",
  },
  {
    label: "Project Gutenberg: Van Zorn by Edwin Arlington Robinson (eBook #78762, public domain)",
    url: "https://www.gutenberg.org/ebooks/78762",
  },
];

const faqs = [
  {
    q: "Can I change an EPUB cover on Android without installing an app?",
    a: "Yes. Open EpubCoverChanger.com in Chrome or another browser, choose the EPUB and a new image, and download the updated book. Everything runs in the browser, so nothing is installed and the book is not uploaded.",
  },
  {
    q: "Where does the new EPUB go on my phone?",
    a: "A normal download goes to your Downloads folder, which you can open in the Files app. If your phone supports sharing files from the browser, the tool also shows a Save or Open EPUB button that opens Android's share menu, so you can send the book straight to a reading app.",
  },
  {
    q: "How do I get the new book into Google Play Books?",
    a: "Find the EPUB in the Downloads or Files app, tap More, then Open with, then Play Books or Upload to Play Books. It appears under Library, Uploads. Google says the Enable PDF uploading setting is only needed for PDFs, not EPUBs.",
  },
  {
    q: "My reading app still shows the old cover. What now?",
    a: "You are probably looking at the old copy. Remove the old version of the book from the app's library, then open or upload the new file. If the new file shows no cover at all, the image may not be marked as the cover; our tool marks it for you.",
  },
  {
    q: "Does this work with books I bought from a store?",
    a: "Only with plain EPUB files you own, such as your own books or DRM-free downloads. Books with DRM cannot be edited.",
  },
];

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: "How to change an EPUB cover on Android",
  description,
  url: pageUrl,
  datePublished: "2026-12-02",
  dateModified: "2026-12-14",
  author: authorPerson,
  publisher: { "@type": "Organization", name: "EpubCoverChanger.com", url: siteUrl },
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

const h2 = "text-2xl font-semibold text-gray-950";
const h3 = "text-lg font-semibold text-gray-950";
const body = "mt-12 space-y-4 text-base leading-8 text-gray-700";
const link = "text-primary hover:underline";
const code = "rounded bg-gray-100 px-1 py-0.5 font-mono text-sm";

export default function ChangeEpubCoverAndroidPage() {
  return (
    <article className="mx-auto max-w-4xl px-6 py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <p className="text-sm font-semibold tracking-[0.2em] text-primary uppercase">
        Android guide
      </p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-950 md:text-5xl">
        How to change an EPUB cover on Android
      </h1>
      <p className="mt-4 text-sm text-gray-500">
        Last updated: December 2026 · By <Link href={authorPath} className="text-primary hover:underline">Qin</Link>
      </p>

      <div className="mt-8 rounded-3xl border border-blue-100 bg-blue-50 p-6">
        <h2 className="text-xl font-semibold text-gray-950">Quick answer</h2>
        <p className="mt-3 leading-8 text-gray-700">
          Open{" "}
          <Link href="/" className={link}>
            EpubCoverChanger.com
          </Link>{" "}
          in Chrome on your phone, choose your EPUB, choose a new cover image
          and tap <strong>Download Updated EPUB</strong>. Then open the new
          file from your Downloads folder in your reading app. In Google Play
          Books: tap the file, then <strong>More &gt; Open with &gt; Play
          Books</strong>, and find it under <strong>Library &gt; Uploads</strong>
          <Cite n={1} />. No app to install, and the book never leaves your
          phone.
        </p>
      </div>

      <section className={body}>
        <h2 className={h2}>Why there is no &quot;change cover&quot; button on Android</h2>
        <p>
          Most Android reading apps let you read an EPUB, not rewrite it. The
          cover lives inside the EPUB file: it is an image that the book&apos;s
          package file marks as the cover. In EPUB 3 that mark is the{" "}
          <code className={code}>cover-image</code> property
          <Cite n={2} />. To get a new cover that shows up in every app, you
          change the file itself, then open the new file in your app.
        </p>
        <p>
          This works for EPUB files you own as plain files, such as your own
          books or DRM-free downloads. Store-bought books with DRM cannot be
          edited.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Step 1: Change the cover in your browser</h2>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            Open <strong>epubcoverchanger.com</strong> in Chrome (or any modern
            browser) on your phone or tablet.
          </li>
          <li>
            Tap to choose your EPUB. Android opens its file picker; the book is
            usually in <strong>Downloads</strong>.
          </li>
          <li>
            Choose the new cover: a JPG, PNG or WebP from your gallery or
            files. A tall 2:3 image looks best on most readers.
          </li>
          <li>
            Tap <strong>Download Updated EPUB</strong>. The tool writes the
            image into the book and marks it with both the EPUB 3{" "}
            <code className={code}>cover-image</code> property and the older{" "}
            <code className={code}>&lt;meta name=&quot;cover&quot;&gt;</code>{" "}
            entry, so apps can find it.
          </li>
        </ol>
        <p>
          The download goes to your Downloads folder. On phones whose browser
          can share files from a web page, you will also see{" "}
          <strong>Save or Open EPUB</strong>. It opens Android&apos;s share menu
          <Cite n={3} />, so you can send the book straight to a reading app
          and skip Step 2&apos;s file hunting.
        </p>
        <p>
          Everything runs in your browser. The book is not uploaded to our
          server.
        </p>

        <h3 className={h3}>What changes inside your book</h3>
        <p>
          Only the cover. We ran Van Zorn, a public-domain play from Project
          Gutenberg
          <Cite n={4} />, through these steps and compared every file inside
          the EPUB before and after. Of its 26 files, two changed: the cover
          image (99,255 bytes before, 164,135 after) and{" "}
          <code className={code}>content.opf</code>, where the only edit was
          the book&apos;s last-modified date. The chapters, styles and table of
          contents came out byte for byte the same.
        </p>
        <BlogFigure
          src="/blog/epub-files-before-after-cover-change.webp"
          width={1240}
          height={1012}
          alt="Table of all 26 files inside the Van Zorn EPUB with their sizes before and after a cover change. 24 files, including mimetype, container.xml, every chapter, the CSS files and the table of contents, have the same bytes. Only OEBPS/cover.jpg and OEBPS/content.opf changed."
        >
          Every file in the Van Zorn EPUB, before and after the cover change.
          Long file-name prefixes are shortened.
        </BlogFigure>
      </section>

      <section className={body}>
        <h2 className={h2}>Step 2: Open the new EPUB in your reading app</h2>

        <h3 className={h3}>Google Play Books</h3>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            Open the <strong>Downloads</strong> or <strong>Files</strong> app
            and find the new EPUB
            <Cite n={1} />.
          </li>
          <li>
            Tap <strong>More</strong>, then <strong>Open with</strong>, then{" "}
            <strong>Play Books</strong> or <strong>Upload to Play Books</strong>
            <Cite n={1} />.
          </li>
          <li>
            In Play Books, tap <strong>Library</strong>, then{" "}
            <strong>Uploads</strong>, to find it
            <Cite n={1} />.
          </li>
        </ol>
        <p>
          You do not need the &quot;Enable PDF uploading&quot; setting for an
          EPUB; Google says it is only for PDFs
          <Cite n={1} />. Google also says uploaded books can be read on any
          device where you sign in
          <Cite n={1} />, so the new cover follows you to your tablet and
          computer.
        </p>

        <h3 className={h3}>Kindle app</h3>
        <p>
          To read the new EPUB in the Kindle app, send it to your Kindle
          library with Amazon&apos;s Send to Kindle; our{" "}
          <Link href="/blog/send-epub-to-kindle" className={link}>
            guide to sending an EPUB to Kindle
          </Link>{" "}
          walks through it. If the cover is still missing after that, see{" "}
          <Link href="/blog/kindle-cover-not-showing" className={link}>
            Kindle cover not showing
          </Link>
          .
        </p>

        <h3 className={h3}>Kobo and other reading apps</h3>
        <p>
          Most other apps have their own import or &quot;open file&quot;
          button, or appear in the <strong>Open with</strong> list when you tap
          the EPUB in the Files app. Use that with the new file. Reading on a
          Kobo e-reader? Our{" "}
          <Link href="/blog/epub-cover-not-showing-on-kobo" className={link}>
            Kobo cover guide
          </Link>{" "}
          covers the device side.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>If you still see the old cover</h2>
        <ul className="list-disc space-y-3 pl-6">
          <li>
            <strong>You are looking at the old copy.</strong> If you added the
            book to the app before, remove that old version from the app&apos;s
            library, then open or upload the new file. Otherwise you end up
            with two copies and may be opening the wrong one.
          </li>
          <li>
            <strong>You opened the original file.</strong> The new EPUB has a
            new file name. Check the newest file in Downloads.
          </li>
          <li>
            <strong>The cover is blank.</strong> The image may not be marked as
            the cover. Run the book through{" "}
            <Link href="/" className={link}>
              the cover changer
            </Link>{" "}
            again; it adds the marks for you.
          </li>
        </ul>
      </section>

      <section className={body}>
        <h2 className={h2}>Frequently asked questions</h2>
        {faqs.map((item) => (
          <div key={item.q} className="space-y-2">
            <h3 className={h3}>{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}
        <p>
          Picking a size? Our{" "}
          <Link href="/blog/best-epub-cover-size" className={link}>
            EPUB cover size guide
          </Link>{" "}
          compares sizes for Kindle, Kobo and Apple Books.
        </p>
      </section>

      <div className="mt-12 rounded-3xl border border-blue-100 bg-blue-50 p-8">
        <h2 className="text-2xl font-semibold text-gray-950">
          Change an EPUB cover on your phone
        </h2>
        <p className="mt-3 text-gray-700">
          Works in Chrome on Android, and on iPhone, Windows, Mac and
          Chromebook. Free, no account, nothing uploaded.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Change an EPUB cover
        </Link>
      </div>

      <section className={body}>
        <h2 className={h2}>Related guides</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <Link href="/blog/how-to-change-epub-cover" className={link}>
              How to change an EPUB cover
            </Link>
          </li>
          <li>
            <Link href="/blog/change-epub-cover-apple-books" className={link}>
              Change an EPUB cover in Apple Books (iPhone, iPad, Mac)
            </Link>
          </li>
          <li>
            <Link href="/blog/change-epub-cover-calibre" className={link}>
              Change an EPUB cover in calibre
            </Link>
          </li>
          <li>
            <Link href="/blog/add-cover-to-epub" className={link}>
              How to add a cover to an EPUB
            </Link>
          </li>
        </ul>
      </section>

      <SourceList sources={sources} />
    </article>
  );
}
