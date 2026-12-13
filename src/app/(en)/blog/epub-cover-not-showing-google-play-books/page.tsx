import type { Metadata } from "next";
import Link from "next/link";
import { authorPath, authorPerson } from "@/lib/author";
import { BlogFigure } from "@/components/BlogFigure";
import { Cite, SourceList, type BlogSource } from "@/components/BlogSources";
import { siteUrl } from "@/lib/localized-routes";

const pageUrl = `${siteUrl}/blog/epub-cover-not-showing-google-play-books`;
const title = "EPUB Cover Not Showing in Google Play Books? How to Fix It";
const description =
  "Uploaded an EPUB to Google Play Books and got a blank or wrong cover? Why it happens, how to fix the cover inside the file, and how to re-upload on the web, Android or iPhone.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  openGraph: { title, description, url: pageUrl, type: "article" },
};

const sources: BlogSource[] = [
  {
    label: "Google Play Help: Upload PDF and EPUB files to your library (Computer, Android, iPhone & iPad)",
    url: "https://support.google.com/googleplay/answer/11012086?hl=en",
  },
  {
    label: "W3C EPUB 3.3: the cover-image property",
    url: "https://www.w3.org/TR/epub-33/#sec-cover-image",
  },
  {
    label: "bmaupin wiki (archived): Fixing EPUB covers",
    url: "https://bmaupin.github.io/wiki/archive/other/ebooks/fixing-epub-covers.html",
  },
  {
    label: "Project Gutenberg: Van Zorn by Edwin Arlington Robinson (eBook #78762, public domain)",
    url: "https://www.gutenberg.org/ebooks/78762",
  },
  {
    label: "W3C EPUB 3.3: the EPUB 2 meta element and the cover image",
    url: "https://www.w3.org/TR/epub-33/#sec-opf2-meta",
  },
];

const faqs = [
  {
    q: "Why does my uploaded EPUB show a blank cover in Google Play Books?",
    a: "Play Books takes the cover from the EPUB file itself. If the file has no image marked as the cover, or the mark points to the wrong image, Play Books has nothing to show. Fix the cover inside the file, then upload the fixed file.",
  },
  {
    q: "Can I change the cover of an uploaded book inside Play Books?",
    a: "Google's help page on uploading your own files does not describe any way to change the cover or replace an uploaded file. The dependable route is to change the cover in the EPUB, then upload that new file.",
  },
  {
    q: "I uploaded the fixed file but still see the old cover. Why?",
    a: "You are probably looking at the old upload. Remove the old copy from your Uploads library, then open the new one. Otherwise you have two copies of the same book and may be opening the wrong one.",
  },
  {
    q: "Do I need the Enable PDF uploading setting?",
    a: "No. On Android, Google says that setting is only needed for PDFs. EPUB files can be uploaded without it.",
  },
  {
    q: "Does this work with books I bought from the Play Store?",
    a: "No. This is for EPUB files you own as plain files, such as your own books or DRM-free downloads that you upload yourself. Store-bought books with DRM cannot be edited.",
  },
];

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: "EPUB cover not showing in Google Play Books: how to fix it",
  description,
  url: pageUrl,
  datePublished: "2026-12-03",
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

export default function EpubCoverNotShowingGooglePlayBooksPage() {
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
        Google Play Books guide
      </p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-950 md:text-5xl">
        EPUB cover not showing in Google Play Books
      </h1>
      <p className="mt-4 text-sm text-gray-500">
        Last updated: December 2026 · By <Link href={authorPath} className="text-primary hover:underline">Qin</Link>
      </p>

      <div className="mt-8 rounded-3xl border border-blue-100 bg-blue-50 p-6">
        <h2 className="text-xl font-semibold text-gray-950">Quick answer</h2>
        <p className="mt-3 leading-8 text-gray-700">
          Google Play Books shows the cover that is inside your EPUB file. A
          blank or wrong cover usually means the file has no image marked as
          the cover. Run the book through{" "}
          <Link href="/" className={link}>
            EpubCoverChanger.com
          </Link>{" "}
          with the cover you want, remove the old copy from your{" "}
          <strong>Uploads</strong> library, and upload the new file. On a
          computer that is <strong>Your books &gt; Upload files</strong> at
          play.google.com/books
          <Cite n={1} />.
        </p>
      </div>

      <section className={body}>
        <h2 className={h2}>Why the cover is missing</h2>
        <p>
          When you upload your own EPUB, Play Books reads the cover from the
          file. There is no separate cover upload for personal files: Google&apos;s
          help page on uploading your own books covers adding the file and
          finding it in your library, and says nothing about choosing a cover
          <Cite n={1} />.
        </p>
        <p>
          Inside an EPUB, the cover is an image that the book&apos;s package
          file marks as the cover. In EPUB 3 that mark is the{" "}
          <code className={code}>cover-image</code> property
          <Cite n={2} />; older EPUB 2 books use a{" "}
          <code className={code}>&lt;meta name=&quot;cover&quot;&gt;</code>{" "}
          entry. Common reasons the mark is missing or wrong:
        </p>
        <ul className="list-disc space-y-3 pl-6">
          <li>
            The book was converted from a PDF or Word file and the converter
            never marked an image as the cover.
          </li>
          <li>
            The first page shows a picture, but that picture is just an image
            on a page, not the marked cover.
          </li>
          <li>
            The cover was edited in one tool and only one of the two marks
            (EPUB 3 or EPUB 2) was updated.
          </li>
        </ul>
        <p>
          This is a known problem with uploads to Play Books. One long-standing
          fix guide sends Play Books users to a separate fix for exactly this,
          and otherwise suggests rebuilding the cover page by hand in Sigil
          <Cite n={3} />. You do not need to go that far for most books.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Step 1: Fix the cover inside the EPUB</h2>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            Open{" "}
            <Link href="/" className={link}>
              EpubCoverChanger.com
            </Link>{" "}
            on your computer or phone.
          </li>
          <li>Choose your EPUB.</li>
          <li>
            Choose the cover image you want: JPG, PNG or WebP. A tall 2:3
            image looks best in the Play Books library grid. If the book will
            also go to an e-reader, JPG is the safest choice.
          </li>
          <li>
            Download the updated EPUB. The tool writes the image into the book
            and adds both the EPUB 3{" "}
            <code className={code}>cover-image</code> property and the older{" "}
            <code className={code}>&lt;meta name=&quot;cover&quot;&gt;</code>{" "}
            entry, so readers that look for either one find it
            <Cite n={2} />
            <Cite n={5} />.
          </li>
        </ol>
        <p>
          Everything runs in your browser. The book is not uploaded to our
          server.
        </p>
        <BlogFigure
          src="/blog/van-zorn-cover-before-after.webp"
          width={1120}
          height={860}
          alt="The public-domain book Van Zorn before and after a cover change: a plain beige cover at 1600 by 2560 pixels, and a navy cover with the title, author and a gold border at 1600 by 2400 pixels."
        >
          Van Zorn from Project Gutenberg
          <Cite n={4} />, before and after we changed its cover with
          EpubCoverChanger.com.
        </BlogFigure>
        <p>
          To Play Books, the fixed file is still the same book. In the Van
          Zorn test the title, the author and the book&apos;s identifier (
          <code className={code}>dc:identifier</code>) were untouched; besides
          the picture, only the file&apos;s last-modified date moved. Our{" "}
          <Link href="/blog/change-epub-cover-android" className={link}>
            Android guide
          </Link>{" "}
          lists every file inside the book before and after.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Step 2: Remove the old upload</h2>
        <p>
          Google&apos;s help page does not describe a way to replace a file you
          already uploaded
          <Cite n={1} />, so the fixed book will arrive as a new upload. Remove
          the old copy from your <strong>Uploads</strong> library first.
          Otherwise you will have two copies with the same title and may keep
          opening the one with the blank cover.
        </p>
        <p>
          We saw the same thing in Apple Books on a Mac: with the old and the
          fixed copy of Van Zorn, importing the second file added another book
          next to the first instead of replacing it.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Step 3: Upload the fixed EPUB</h2>

        <h3 className={h3}>On a computer</h3>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            Go to your Play Books library at play.google.com/books
            <Cite n={1} />.
          </li>
          <li>
            On the left, click <strong>Your books</strong>, then at the top
            click <strong>Upload files</strong>
            <Cite n={1} />.
          </li>
          <li>
            Pick the new EPUB and click <strong>Select</strong>. It appears in
            your Uploads library
            <Cite n={1} />.
          </li>
        </ol>

        <h3 className={h3}>On Android</h3>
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
            Find it under <strong>Library &gt; Uploads</strong>
            <Cite n={1} />. You do not need the &quot;Enable PDF
            uploading&quot; setting for an EPUB
            <Cite n={1} />.
          </li>
        </ol>
        <p>
          More detail, including how to change the cover on the phone itself:{" "}
          <Link href="/blog/change-epub-cover-android" className={link}>
            change an EPUB cover on Android
          </Link>
          .
        </p>

        <h3 className={h3}>On iPhone or iPad</h3>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            Open the <strong>Files</strong> app and find the new EPUB
            <Cite n={1} />.
          </li>
          <li>
            Choose to open it with the Play Books app
            <Cite n={1} />.
          </li>
        </ol>
        <p>
          You can also email the EPUB to yourself and upload it from the
          attachment
          <Cite n={1} />.
        </p>
        <p>
          Google says uploaded books can be read on any device where you sign
          in
          <Cite n={1} />, so once the fixed copy is in your library, the new
          cover shows on your phone, tablet and computer.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Still no cover?</h2>
        <ul className="list-disc space-y-3 pl-6">
          <li>
            <strong>You are opening the old copy.</strong> Check the Uploads
            library for two books with the same title and remove the older one.
          </li>
          <li>
            <strong>You uploaded the original file.</strong> The updated EPUB
            has <code className={code}>-new-cover</code> at the end of its file
            name. Make sure you picked that one.
          </li>
          <li>
            <strong>The image itself is the problem.</strong> Use a normal JPG
            or PNG. Our{" "}
            <Link href="/blog/best-epub-cover-size" className={link}>
              EPUB cover size guide
            </Link>{" "}
            lists safe sizes.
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
      </section>

      <div className="mt-12 rounded-3xl border border-blue-100 bg-blue-50 p-8">
        <h2 className="text-2xl font-semibold text-gray-950">
          Fix the cover before you upload
        </h2>
        <p className="mt-3 text-gray-700">
          Works in any modern browser on Windows, Mac, Chromebook, Android and
          iPhone. Free, no account, nothing uploaded.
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
            <Link href="/blog/kindle-cover-not-showing" className={link}>
              Kindle cover not showing
            </Link>
          </li>
          <li>
            <Link href="/blog/epub-cover-not-showing-on-kobo" className={link}>
              EPUB cover not showing on Kobo
            </Link>
          </li>
          <li>
            <Link href="/blog/change-epub-cover-apple-books" className={link}>
              Change an EPUB cover in Apple Books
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
