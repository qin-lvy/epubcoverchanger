import type { Metadata } from "next";
import Link from "next/link";
import { authorPath, authorPerson } from "@/lib/author";
import { BlogFigure } from "@/components/BlogFigure";
import { Cite, SourceList, type BlogSource } from "@/components/BlogSources";
import { siteUrl } from "@/lib/localized-routes";

const pageUrl = `${siteUrl}/blog/change-epub-cover-calibre`;
const title = "How to Change an EPUB Cover in calibre (and Make It Stick)";
const description =
  "Change an EPUB cover in calibre step by step: Edit metadata, then Polish books so the new cover is written into the file. Plus the Edit book method and a no-install option.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  openGraph: { title, description, url: pageUrl, type: "article" },
};

const sources: BlogSource[] = [
  {
    label: "calibre User Manual: The Graphical User Interface (calibre copies the files you add; keyboard shortcuts)",
    url: "https://manual.calibre-ebook.com/gui.html",
  },
  {
    label: "calibre User Manual: Editing e-book metadata, All about covers",
    url: "https://manual.calibre-ebook.com/metadata.html#all-about-covers",
  },
  {
    label: "calibre source code: cover buttons in the Edit metadata dialog (basic_widgets.py)",
    url: "https://github.com/kovidgoyal/calibre/blob/master/src/calibre/gui2/metadata/basic_widgets.py",
  },
  {
    label: "calibre source code: Polish books dialog and its help text (actions/polish.py)",
    url: "https://github.com/kovidgoyal/calibre/blob/master/src/calibre/gui2/actions/polish.py",
  },
  {
    label: "calibre User Manual: Editing e-books, Adding a cover",
    url: "https://manual.calibre-ebook.com/edit.html#adding-a-cover",
  },
  {
    label: "calibre User Manual: Save to disk",
    url: "https://manual.calibre-ebook.com/gui.html#save-to-disk",
  },
  {
    label: "W3C EPUB 3.3: the cover-image property",
    url: "https://www.w3.org/TR/epub-33/#sec-cover-image",
  },
  {
    label: "W3C EPUB 3.3: the container file (META-INF/container.xml)",
    url: "https://www.w3.org/TR/epub-33/#sec-container-metainf-container.xml",
  },
  {
    label: "W3C EPUB 3.3: the EPUB 2 meta element and the cover image",
    url: "https://www.w3.org/TR/epub-33/#sec-opf2-meta",
  },
  {
    label: "Project Gutenberg: Van Zorn by Edwin Arlington Robinson (eBook #78762, public domain)",
    url: "https://www.gutenberg.org/ebooks/78762",
  },
];

const faqs = [
  {
    q: "I changed the cover in calibre, but my e-reader still shows the old one. Why?",
    a: "The Edit metadata dialog changes the cover in your calibre library. To be sure the image is written into the EPUB file itself, run Polish books with \"Update the cover in the book files\" ticked. Then copy the polished file to your reader again.",
  },
  {
    q: "Does calibre change my original EPUB file?",
    a: "No. The calibre manual says calibre creates copies of the files you add, and your original files are left untouched. The new cover goes into calibre's copy. Use Save to disk to get that copy out of calibre.",
  },
  {
    q: "Which calibre method should I use?",
    a: "Edit metadata plus Polish books is the quickest for one book or many. Edit book, Tools, Add cover gives you more control: you can pick an image that is already inside the book and see exactly which files change.",
  },
  {
    q: "Can I change an EPUB cover without installing calibre?",
    a: "Yes. EpubCoverChanger.com changes the cover in your browser on Windows, Mac, Chromebook, iPhone or Android. The book is not uploaded, and the tool marks the image as the cover so readers find it.",
  },
  {
    q: "What size should the new cover be?",
    a: "A JPG or PNG with a 2:3 shape works on most readers; 1600 x 2400 pixels is a common choice. Our EPUB cover size guide compares sizes for Kindle, Kobo and Apple Books.",
  },
];

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  headline: "How to change an EPUB cover in calibre",
  description,
  url: pageUrl,
  datePublished: "2026-12-01",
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

export default function ChangeEpubCoverCalibrePage() {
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
        calibre guide
      </p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-950 md:text-5xl">
        How to change an EPUB cover in calibre
      </h1>
      <p className="mt-4 text-sm text-gray-500">
        Last updated: December 2026 · By <Link href={authorPath} className="text-primary hover:underline">Qin</Link>
      </p>

      <div className="mt-8 rounded-3xl border border-blue-100 bg-blue-50 p-6">
        <h2 className="text-xl font-semibold text-gray-950">Quick answer</h2>
        <p className="mt-3 leading-8 text-gray-700">
          Select the book, press <strong>E</strong> to open Edit metadata,
          click <strong>Browse</strong> under the cover and pick your image,
          then click OK. Next, press <strong>P</strong> for Polish books, tick{" "}
          <strong>Update the cover in the book files</strong> and run it. That
          writes the new cover into the EPUB. Finally use{" "}
          <strong>Save to disk</strong> to get the file out of calibre. No
          calibre? You can{" "}
          <Link href="/" className={link}>
            change the cover in your browser
          </Link>{" "}
          instead.
        </p>
      </div>

      <section className={body}>
        <h2 className={h2}>Before you start: calibre works on a copy</h2>
        <p>
          When you add a book, calibre copies it into its own library folder.
          The calibre manual says your original files are left untouched
          <Cite n={1} />. So every change below happens to calibre&apos;s copy.
          That is why the last step is getting the file back out.
        </p>
        <p>
          This works for EPUB files you own as plain files, such as your own
          books or DRM-free downloads. Store-bought books with DRM cannot be
          edited.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Method 1: Edit metadata, then Polish books</h2>
        <h3 className={h3}>Step 1: Set the new cover</h3>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            Click the book in your library and press <strong>E</strong> (or
            click <strong>Edit metadata</strong>)
            <Cite n={1} />.
          </li>
          <li>
            Under the cover picture, click <strong>Browse</strong> and choose a
            JPG or PNG
            <Cite n={3} />. You can also drag an image onto the cover, or
            right-click it to paste one
            <Cite n={2} />.
          </li>
          <li>
            Optional: <strong>Trim borders</strong> removes empty edges,{" "}
            <strong>Download</strong> fetches a cover when the book has a known
            ISBN, and <strong>Generate</strong> makes a default cover with the
            book&apos;s basic details on it
            <Cite n={2} />
            <Cite n={3} />.
          </li>
          <li>Click OK.</li>
        </ol>

        <h3 className={h3}>Step 2: Write the cover into the EPUB file</h3>
        <p>
          The Edit metadata dialog sets the cover in your calibre library.
          calibre&apos;s Polish books tool has a separate option whose help
          text says it will update the covers in the e-book files to match the
          current cover in the calibre library
          <Cite n={4} />.
        </p>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            With the book still selected, press <strong>P</strong> (or click{" "}
            <strong>Polish books</strong>)
            <Cite n={1} />.
          </li>
          <li>
            Tick <strong>Update the cover in the book files</strong>. If the
            file has no cover it can find, calibre inserts a new one
            <Cite n={4} />.
          </li>
          <li>
            Optional: tick <strong>Update metadata in the book files</strong>{" "}
            too, so a corrected title or author also goes into the file. Note
            that this option updates everything except the cover, which is why
            the cover has its own box
            <Cite n={4} />.
          </li>
          <li>Click OK and wait for the job to finish.</li>
        </ol>
        <p>
          When calibre keeps the unpolished file, it tells you after the job
          and stores it as an extra format named{" "}
          <code className={code}>ORIGINAL_EPUB</code>
          <Cite n={4} />. Keep it if you might want the old cover back.
        </p>

        <h3 className={h3}>Step 3: Get the file out of calibre</h3>
        <p>
          Right-click the book and choose <strong>Save to disk</strong>, or
          press <strong>S</strong>. calibre saves the book files, with their
          metadata, into a folder you pick
          <Cite n={6} />. Copy that EPUB to your e-reader or app.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>Method 2: Edit book, Tools, Add cover</h2>
        <p>
          calibre&apos;s book editor changes the EPUB directly. Select the book
          and press <strong>T</strong> (Edit book)
          <Cite n={1} />, then go to <strong>Tools &gt; Add cover</strong>.
          The manual says you can choose an image that is already in the book
          or import a new one. For EPUB files calibre builds the cover page
          for you, replaces an existing cover, and marks the cover files as
          covers in the package file
          <Cite n={5} />. Save the book when you are done, then use Save to
          disk as in Step 3.
        </p>
        <p>
          Marking matters: in EPUB 3 the cover image is the one flagged with
          the <code className={code}>cover-image</code> property
          <Cite n={7} />. Readers that do not find that flag may show a blank
          or generic cover.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>How to check that the cover is really in the file</h2>
        <p>
          You can confirm the result yourself after Polish books or Edit book,
          without installing anything else. An EPUB is a ZIP archive with a
          fixed layout inside:
        </p>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            Make a copy of the saved EPUB and rename the copy from{" "}
            <code className={code}>.epub</code> to{" "}
            <code className={code}>.zip</code>. Open it.
          </li>
          <li>
            Open <code className={code}>META-INF/container.xml</code>. Its{" "}
            <code className={code}>rootfile</code> line names the package
            file, usually <code className={code}>content.opf</code>
            <Cite n={8} />.
          </li>
          <li>
            Open that <code className={code}>.opf</code> file in a text editor
            and search for <code className={code}>cover</code>.
          </li>
          <li>
            Look for two entries that point at the same image: a manifest item
            with <code className={code}>properties=&quot;cover-image&quot;</code>{" "}
            for EPUB 3 readers
            <Cite n={7} />, and a{" "}
            <code className={code}>&lt;meta name=&quot;cover&quot;&gt;</code>{" "}
            whose <code className={code}>content</code> is that item&apos;s id,
            for EPUB 2 readers
            <Cite n={9} />.
          </li>
          <li>
            Check that the item&apos;s <code className={code}>href</code> is
            your new image, then open that image file to be sure.
          </li>
        </ol>
        <BlogFigure
          src="/blog/epub-content-opf-cover-markers.webp"
          width={1560}
          height={730}
          alt="content.opf of the public-domain book Van Zorn after a cover change. Line 20 is a meta tag named cover pointing to id-4478122020105547229. Line 24 is the manifest item 8975952839306949296_cover.jpg with that id and the cover-image property. Line 62 declares the cover page wrap0000.xhtml and line 65 lists it first in the spine."
        >
          The cover entries in a real EPUB: Van Zorn from Project Gutenberg
          <Cite n={10} />, after we changed its cover with EpubCoverChanger.com.
        </BlogFigure>
        <p>
          In that book both entries were already there, so changing the cover
          only replaced the image file they point to; the id and file name
          stayed the same. If the entries in your file still point at the old
          image, run Polish books again with{" "}
          <strong>Update the cover in the book files</strong> ticked, then save
          the book to disk again.
        </p>
      </section>

      <section className={body}>
        <h2 className={h2}>No calibre? Change the cover in your browser</h2>
        <p>
          calibre is a large desktop program. If you only want a new cover,{" "}
          <Link href="/" className={link}>
            EpubCoverChanger.com
          </Link>{" "}
          does the same job in a web page on Windows, Mac, Chromebook, iPhone
          or Android:
        </p>
        <ol className="list-decimal space-y-3 pl-6">
          <li>Choose your EPUB.</li>
          <li>Choose a JPG or PNG for the cover.</li>
          <li>
            Download the new EPUB. The tool marks the image with the EPUB 3{" "}
            <code className={code}>cover-image</code> property and the older{" "}
            <code className={code}>&lt;meta name=&quot;cover&quot;&gt;</code>{" "}
            entry.
          </li>
        </ol>
        <p>
          Everything runs in your browser, so the book is not uploaded. Need to
          fix the title or author too? Use the{" "}
          <Link href="/epub-metadata-editor" className={link}>
            EPUB metadata editor
          </Link>
          .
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
        <p>
          Sizes for each reader are in our{" "}
          <Link href="/blog/best-epub-cover-size" className={link}>
            EPUB cover size guide
          </Link>
          .
        </p>
      </section>

      <div className="mt-12 rounded-3xl border border-blue-100 bg-blue-50 p-8">
        <h2 className="text-2xl font-semibold text-gray-950">
          Change an EPUB cover without installing anything
        </h2>
        <p className="mt-3 text-gray-700">
          Add or replace an EPUB cover and mark it so Kindle, Kobo and Apple
          Books can find it. Free, no account, nothing uploaded.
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
            <Link href="/blog/change-epub-cover-apple-books" className={link}>
              Change an EPUB cover in Apple Books
            </Link>
          </li>
        </ul>
      </section>

      <SourceList sources={sources} />
    </article>
  );
}
