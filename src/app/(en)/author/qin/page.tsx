import type { Metadata } from "next";
import Link from "next/link";
import { authorName, authorUrl } from "@/lib/author";
import { contactEmail } from "@/lib/localized-routes";

const title = "Qin, author of the EpubCoverChanger.com EPUB cover guides";
const description =
  "Qin builds EpubCoverChanger.com and writes its EPUB cover guides. How the guides are researched, what the tools can and cannot do, and how to get in touch.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: authorUrl },
  openGraph: { title, description, url: authorUrl, type: "profile" },
};

const profileSchema = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: authorUrl,
  name: title,
  mainEntity: {
    "@type": "Person",
    name: authorName,
    url: authorUrl,
    jobTitle: "Creator of EpubCoverChanger.com",
    description:
      "Builds the EpubCoverChanger.com cover tool and metadata editor and writes the site's EPUB cover guides.",
    knowsAbout: ["EPUB", "Ebook covers", "Kindle", "Kobo", "Apple Books", "Google Play Books"],
  },
};

const guides = {
  English: [
    { href: "/blog/how-to-change-epub-cover", title: "How to change an EPUB cover for Kindle (and fix missing covers)" },
    { href: "/blog/add-cover-to-epub", title: "How to add a cover to an EPUB file" },
    { href: "/blog/best-epub-cover-size", title: "EPUB cover size for Kindle, Kobo, Apple Books and Google Play" },
    { href: "/blog/send-epub-to-kindle", title: "How to send an EPUB to Kindle (and keep the cover)" },
    { href: "/blog/kindle-cover-not-showing", title: "Kindle book cover not showing? Why and how to fix it" },
    { href: "/blog/epub-cover-not-showing-on-kobo", title: "EPUB cover not showing on Kobo? How to fix it" },
    { href: "/blog/epub-cover-not-showing-google-play-books", title: "EPUB cover not showing in Google Play Books" },
    { href: "/blog/change-epub-cover-apple-books", title: "How to change an EPUB cover in Apple Books" },
    { href: "/blog/change-epub-cover-calibre", title: "How to change an EPUB cover in calibre" },
    { href: "/blog/change-epub-cover-android", title: "How to change an EPUB cover on Android" },
  ],
  Português: [
    { href: "/pt/blog/trocar-capa-epub-kindle", title: "Como trocar a capa de um EPUB para Kindle" },
    { href: "/pt/blog/tamanho-capa-epub", title: "Tamanho de capa EPUB para Kindle, Kobo, Apple Books e Google Play" },
    { href: "/pt/blog/enviar-epub-para-kindle", title: "Como enviar um EPUB para o Kindle (sem perder a capa)" },
  ],
  Español: [
    { href: "/es/blog/cambiar-portada-epub-kindle", title: "Cómo cambiar la portada de un EPUB para Kindle" },
    { href: "/es/blog/tamano-portada-epub", title: "Tamaño de portada EPUB para Kindle, Kobo, Apple Books y Google Play" },
    { href: "/es/blog/enviar-epub-a-kindle", title: "Cómo enviar un EPUB a Kindle (sin perder la portada)" },
  ],
};

const h2 = "mt-14 text-2xl font-semibold text-gray-950";
const body = "mt-4 space-y-4 text-base leading-8 text-gray-700";
const link = "text-primary hover:underline";

export default function AuthorQinPage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
      />
      <p className="text-sm font-semibold tracking-[0.2em] text-primary uppercase">
        Author
      </p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-950 md:text-5xl">
        Qin
      </h1>
      <p className="mt-6 text-lg leading-8 text-gray-600">
        I build and maintain{" "}
        <Link href="/" className={link}>
          EpubCoverChanger.com
        </Link>{" "}
        on my own, and I write every guide on it. The guides are also published
        in Portuguese and Spanish. This site is independent. It is not affiliated with Amazon,
        Kobo, Apple or Google.
      </p>

      <h2 className={h2}>Why I started</h2>
      <div className={body}>
        <p>
          I started with one job: replacing an EPUB cover without stretching or
          damaging the image. The programs that can do it, such as calibre and
          Sigil, are powerful desktop apps, but they take a while to learn for a
          one-off change and they do not run on a phone. So the cover tool runs
          in the browser, the book never leaves your device, and there is no
          account to create.
        </p>
      </div>

      <h2 className={h2}>What I have built so far</h2>
      <ul className="mt-4 list-disc space-y-3 pl-6 text-base leading-8 text-gray-700">
        <li>
          October 2026: the EPUB cover changer, with cover sizes for Kindle,
          Apple Books, Kobo and Google Play.
        </li>
        <li>
          October 2026: Portuguese and Spanish versions of the tool and of the
          core guides, and the{" "}
          <Link href="/epub-metadata-editor" className={link}>
            EPUB metadata editor
          </Link>{" "}
          for fixing the title, author, language and description that reading
          apps show.
        </li>
        <li>
          November and December 2026: guides for the problems readers kept
          running into, such as covers that do not show on Kindle, Kobo or Google
          Play Books, and changing a cover in Apple Books, in calibre or on an
          Android phone.
        </li>
      </ul>

      <h2 className={h2}>How I check what I write</h2>
      <div className={body}>
        <p>
          <strong>Every guide lists its sources.</strong> At the end of each
          guide you will find the documentation and help pages it relies on,
          and for many guides the public discussion threads where readers
          describe the same problem. If a claim matters, you can check it there.
        </p>
        <p>
          <strong>The tools are described by what they actually do,</strong>{" "}
          including what they cannot do. They do not remove DRM or any other
          copy protection, and they refuse files they detect as DRM-protected.
        </p>
        <p>
          <strong>I do not claim to have tested every reading device.</strong>{" "}
          When a guide says how a device or app behaves, it is based on that
          platform&apos;s own documentation and on the reader reports cited at
          the end of the guide.
        </p>
        <p>
          <strong>Anonymous usage statistics decide what I write about.</strong>{" "}
          From October 15 to November 4, 2026, about 900 people opened 4,156
          EPUB files in the cover tool, and about a third of those books (35%)
          had no cover at all. That is why several guides deal with adding a
          missing cover, not only replacing one. The statistics never include
          file names, book titles or the contents of your books.
        </p>
      </div>

      <h2 className={h2}>Guides I have written</h2>
      {Object.entries(guides).map(([language, items]) => (
        <div key={language} className="mt-6">
          <h3 className="text-lg font-semibold text-gray-950">{language}</h3>
          <ul className="mt-3 list-disc space-y-2 pl-6 text-gray-700">
            {items.map((guide) => (
              <li key={guide.href}>
                <Link href={guide.href} className={link}>
                  {guide.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <h2 className={h2}>How to reach me</h2>
      <div className={body}>
        <p>
          Email{" "}
          <a href={`mailto:${contactEmail}`} className={link}>
            {contactEmail}
          </a>{" "}
          or use the{" "}
          <Link href="/contact" className={link}>
            contact page
          </Link>
          . I read every message and aim to reply within a few days. If a guide
          is wrong or out of date, tell me which one and what you saw, and I
          will fix it.
        </p>
        <p>
          More about the site itself is on the{" "}
          <Link href="/about" className={link}>
            About page
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
