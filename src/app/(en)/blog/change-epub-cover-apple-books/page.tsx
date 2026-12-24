import type { Metadata } from "next";
import Link from "next/link";
import { authorPath, authorPerson } from "@/lib/author";
import { BlogFigure } from "@/components/BlogFigure";
import { Cite, SourceList, type BlogSource } from "@/components/BlogSources";
import { siteUrl } from "@/lib/localized-routes";

const pageUrl = `${siteUrl}/blog/change-epub-cover-apple-books`;
const title = "How to Change an EPUB Cover in Apple Books (Mac, iPhone, iPad)";
const description =
  "Apple Books on newer Macs has no Change Cover option. Here is how to give an EPUB a new cover that shows up in Apple Books on every device.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  openGraph: { title, description, url: pageUrl, type: "article" },
};

const sources: BlogSource[] = [
  {
    label: "iDownloadBlog: How to change the cover of a book in the Apple Books app (updated November 2022)",
    url: "https://www.idownloadblog.com/2017/10/12/how-to-change-book-cover-ibooks/",
  },
  {
    label: "Apple Books User Guide for Mac: Import books, audiobooks, or PDFs",
    url: "https://support.apple.com/guide/books/import-books-audiobooks-or-pdfs-ibkseed72068/mac",
  },
  {
    label: "Apple Books User Guide for Mac: Delete books or audiobooks from your Mac",
    url: "https://support.apple.com/guide/books/delete-books-or-audiobooks-ibks67184a3a/mac",
  },
  {
    label: "Apple Books User Guide for Mac: Use iCloud to read and listen on all your devices",
    url: "https://support.apple.com/guide/books/icloud-read-listen-devices-ibks86dab303/mac",
  },
  {
    label: "Apple Books Asset Guide: Interior image requirements",
    url: "https://help.apple.com/itc/booksassetguide/en.lproj/itca71ad3c33.html",
  },
  {
    label: "Apple Books Asset Guide: Book cover art",
    url: "https://help.apple.com/itc/booksassetguide/en.lproj/itc1bda991ba.html",
  },
  {
    label: "W3C EPUB 3.3: the cover-image property",
    url: "https://www.w3.org/TR/epub-33/#sec-cover-image",
  },
];

const faqs = [
  {
    q: "Can I change a book cover inside Apple Books on my Mac?",
    a: "Not on current macOS. According to iDownloadBlog, you can no longer change book covers in the Books app if your Mac runs macOS Monterey or later. On older versions you could drag an image onto a book, but that only changed the cover on that Mac.",
  },
  {
    q: "Can I change a cover in Apple Books on iPhone or iPad?",
    a: "The Books app on iPhone and iPad has no option to replace a cover. Change the cover inside the EPUB file, then add the new file to Books.",
  },
  {
    q: "I replaced the cover but Apple Books still shows the old one. Why?",
    a: "Books keeps the copy of the book that is already in your library. Remove the old copy from Books first, then import the file with the new cover, so Books reads the cover again from the new file.",
  },
  {
    q: "Does this work for books I bought from the Apple Books Store?",
    a: "No. Store purchases are protected and cannot be edited. This guide is for EPUB files you own as plain files, such as your own books or DRM-free downloads.",
  },
  {
    q: "What image should I use for the cover?",
    a: "A JPG or PNG in RGB color. Apple's guide for publishers caps images inside an EPUB at 5.6 million pixels, so 1600 x 2400 (3.84 million pixels) is a safe 2:3 size.",
  },
];

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: "How to change an EPUB cover in Apple Books",
  description,
  url: pageUrl,
  datePublished: "2026-11-30",
  dateModified: "2026-12-29",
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

export default function ChangeEpubCoverAppleBooksPage() {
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
        Apple Books guide
      </p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-950 md:text-5xl">
        How to change an EPUB cover in Apple Books
      </h1>
      <p className="mt-4 text-sm text-gray-500">
        Last updated: December 2026 · By <Link href={authorPath} className="text-primary hover:underline">Qin</Link>
      </p>

      <div className="mt-8 rounded-3xl border border-blue-100 bg-blue-50 p-6">
        <h2 className="text-xl font-semibold text-gray-950">Quick answer</h2>
        <p className="mt-3 leading-8 text-gray-700">
          Apple Books no longer lets you swap a cover inside the app on macOS
          Monterey or later, and the iPhone and iPad app never had the option.
          The way that works everywhere is to change the cover inside the EPUB
          file, remove the old copy from Books, and import the new file. The
          new cover then travels with the book to every device.
        </p>
      </div>

      <section className={body}>
        <h2 className={h2}>Why the Change Cover option is gone</h2>
        <p>
          Older versions of Books for Mac let you drag an image onto a book and
          click <strong>Change Cover</strong>. iDownloadBlog notes that this no
          longer works on macOS Monterey or later
          <Cite n={1} />. Even when it did work, the same article found that a
          cover changed on the Mac did not sync to iPhone or iPad
          <Cite n={1} />, because only the library on that Mac changed, not the
          book file.
        </p>
        <p>
          Apple Books shows the cover that the EPUB itself names. In EPUB 3 the
          cover image is marked with the{" "}
          <code className={code}>cover-image</code> property in the package
          file
          <Cite n={7} />. Change that image and every copy of the file carries
          the new cover.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Step 1: Put the new cover inside the EPUB</h2>
        <p>
          You need the EPUB file itself. If the book is only in Books on your
          Mac, use the copy you imported it from, or the original download.
          Books bought from the Apple Books Store are protected and cannot be
          edited.
        </p>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            Open{" "}
            <Link href="/" className={link}>
              EpubCoverChanger.com
            </Link>{" "}
            and choose your EPUB.
          </li>
          <li>Choose a JPG or PNG image for the new cover.</li>
          <li>
            Download the new EPUB. The tool marks the image as the cover with
            the EPUB 3 <code className={code}>cover-image</code> property and
            the older <code className={code}>&lt;meta name=&quot;cover&quot;&gt;</code>{" "}
            entry, so readers find it.
          </li>
        </ol>
        <p>
          Everything runs in your browser, so the book is not uploaded.
        </p>
        <p>
          To see what this step touches, we compared a public domain copy of{" "}
          <em>Van Zorn</em> before and after it. Only two files inside the EPUB
          were different: the cover image, and the package file, where the
          modified date was updated. The chapters, styles and table of contents
          were identical.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Step 2: Remove the old copy from Books</h2>
        <p>
          Books does not swap the old version for the new one. When both files
          of <em>Van Zorn</em> were imported on a Mac, the library showed two
          books with the same title and author, one with each cover.
        </p>
        <div className="mx-auto max-w-md">
          <BlogFigure
            src="/blog/apple-books-old-and-new-cover.webp"
            width={760}
            height={590}
            alt="An Apple Books library on a Mac with two copies of Van Zorn side by side, one with a beige cover and one with a navy cover."
          >
            The same book imported twice: Books 8.1 on macOS 26.3 kept both
            copies.
          </BlogFigure>
        </div>
        <p>
          So remove the old copy. On
          a Mac, Apple&apos;s guide says to go to your library, click the More
          button on the book, click <strong>Remove</strong> and pick an option
          <Cite n={3} />. Choose <strong>Remove Everywhere</strong> if you want
          the old copy gone from your other devices as well.
        </p>
        <p>
          Keep a copy of the original EPUB somewhere safe before you remove
          anything, in case you want the old cover back.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Step 3: Import the new file</h2>
        <h3 className={h3}>On a Mac</h3>
        <p>
          In Books, choose <strong>File &gt; Import</strong>, select the new
          EPUB and click <strong>Import</strong>. You can also drag the file
          into your library
          <Cite n={2} />. The new cover should be on the shelf right away.
        </p>
        <div className="mx-auto max-w-xs">
          <BlogFigure
            src="/blog/apple-books-new-cover-library.webp"
            width={400}
            height={590}
            alt="Van Zorn in an Apple Books library on a Mac, showing the new navy cover with thin white strips on the left and right."
          >
            The new cover in the Books library after importing the file.
          </BlogFigure>
        </div>
        <h3 className={h3}>On iPhone or iPad</h3>
        <p>
          Save the new EPUB to the Files app, open it there, tap the Share
          button and choose Books. It opens in Books with the new cover.
        </p>
        <h3 className={h3}>On all your devices</h3>
        <p>
          To have imported books show up on your other devices, turn on iCloud
          Drive and, under <strong>Apps syncing to iCloud Drive</strong>, turn
          on Books. On iPhone and iPad the switch is in Settings, your name,
          iCloud
          <Cite n={4} />.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Which image to use</h2>
        <p>
          Apple&apos;s guide for publishers asks for JPG or PNG images in RGB
          color, and caps images inside an EPUB at 5.6 million pixels (width
          times height)
          <Cite n={5} />. A 1600 x 2400 image stays well under that and has a
          common 2:3 book shape.
        </p>
        <p>
          Look closely at the picture above and you will see a thin white strip
          on each side of the cover. That artwork was a little narrower than
          2:3 and was saved with <strong>Fit entire image</strong>, which keeps
          the whole picture and fills the gap with a background color. Choose{" "}
          <strong>Fill cover</strong> in the cover changer, or start with a 2:3
          image, and the cover reaches the edges.
        </p>
        <p>
          If you also sell the book on the
          Apple Books Store, the separate store cover should be at least 1400
          pixels on its shorter side
          <Cite n={6} />. Our{" "}
          <Link href="/blog/best-epub-cover-size" className={link}>
            EPUB cover size guide
          </Link>{" "}
          compares sizes for Apple Books, Kindle and Kobo.
        </p>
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
          Give your EPUB a new cover
        </h2>
        <p className="mt-3 text-gray-700">
          Add or replace an EPUB cover and mark it so Apple Books, Kindle and
          Kobo can find it. Free, no account, nothing uploaded.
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
            <Link href="/blog/add-cover-to-epub" className={link}>
              How to add a cover to an EPUB
            </Link>
          </li>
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
        </ul>
      </section>

      <SourceList sources={sources} />
    </article>
  );
}
