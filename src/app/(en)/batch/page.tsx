import type { Metadata } from "next";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import type { ReactNode } from "react";
import BatchBuyButton from "@/components/BatchBuyButton";
import BatchCoverTool from "@/components/BatchCoverTool";
import { checkoutHref, FREE_BATCH_BOOKS, MAX_BATCH_BOOKS } from "@/lib/batch";

const pageUrl = "https://epubcoverchanger.com/batch";
const title = "Batch EPUB Covers: Change Many Book Covers at Once | Epub Cover Changer";
const description = `Drop in your EPUBs and cover images. See every finished cover first, then download one zip. $2.99 once, first ${FREE_BATCH_BOOKS} books free, nothing uploaded.`;

// Nobody searches for this; people reach it from the cover changer. Kept out of
// search results and the sitemap so it never competes with the home page.
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  robots: { index: false, follow: true },
};

const included = [
  "Books and covers pair by file name; pick the rest from a list",
  "One screen size and fit for every book",
  "See every finished cover before you pay",
  "Every book downloaded in one zip",
  "No account, no subscription",
];

const linkClass = "text-primary underline underline-offset-2";

const faqs: { question: string; answer: ReactNode }[] = [
  {
    question: "How do books and images pair up?",
    answer: (
      <>
        By name. Case, spaces, dashes, underscores and a trailing “cover” are ignored, so{" "}
        <em>Pride and Prejudice.epub</em> pairs with <em>pride_and_prejudice-cover.jpg</em>. Nothing is guessed beyond
        that: <em>pride.jpg</em> would not pair. Each image goes to one book automatically; for the rest, including
        files called <em>cover.jpg</em> or <em>IMG_2041.jpg</em>, choose the image from the list next to the book. One
        book and one image are always paired.
      </>
    ),
  },
  {
    question: "Can I use one image for many books?",
    answer: "Yes. Use “Give all of them one image” above the list, or pick the same image in each row.",
  },
  {
    question: "How many books can I do at once?",
    answer: `Up to ${MAX_BATCH_BOOKS} books in one run, each up to 100 MB. The zip holds the new EPUB files with the same names as your originals (two books with the same name become “Book.epub” and “Book (2).epub”). Once a zip reaches about 300 MB it is downloaded and a new part starts. On a phone, keep each run to a few books; for a whole library, use a computer.`,
  },
  {
    question: "Does it work with EPUB 2 and EPUB 3?",
    answer: (
      <>
        Yes. It uses the same cover engine as the single-book changer and marks the new image as the cover the way both
        EPUB 2 and EPUB 3 readers look for it. If a Kindle still shows no cover after sending, see{" "}
        <Link href="/blog/kindle-cover-not-showing" className={linkClass}>
          why a Kindle cover may not show
        </Link>
        .
      </>
    ),
  },
  {
    question: "What about DRM-protected books?",
    answer: `They cannot be changed. Books bought from a store usually have DRM; they are marked in the list as soon as you add them, and are never part of what you pay for.`,
  },
  {
    question: "Are my books uploaded?",
    answer: (
      <>
        No. Books and images are read, rebuilt and zipped inside your browser. If you go to the payment page, your
        browser keeps a copy on your device so they are still here when you come back. The copy stays for a day in case
        a download fails; Start over deletes it at once. We count anonymous events such as “a run
        finished with 12 books”, never file names or contents. When you buy, you pay on Dodo Payments&apos; checkout
        page; Dodo shares your email address and the order with us, never your card details. See the{" "}
        <Link href="/privacy" className={linkClass}>
          privacy policy
        </Link>
        .
      </>
    ),
  },
  {
    question: "What if I change browsers or lose the key?",
    answer:
      "The key comes by email from Dodo Payments, our payment provider. Enter it under “Already paid? Enter your key” in any browser. If you lose the email, use “Find it with your purchase email” next to the key box: Dodo sends a sign-in link to the address you paid with, and your key is listed there.",
  },
  {
    question: "What do I see before I pay?",
    answer: `Everything except the full download. All your books are made first, for free. Each finished file is opened again to check that the new cover is in it, and the list shows that cover. You can download the first ${FREE_BATCH_BOOKS} books free and open them on your own reader. A book that cannot be changed says why and is left out.`,
  },
  {
    question: "Can I get a refund?",
    answer: (
      <>
        Yes, in full, if a file you downloaded does not open or the new cover is missing from it.{" "}
        <Link href="/contact" className={linkClass}>
          Write to us
        </Link>{" "}
        within 7 days of buying. We do not refund a purchase that worked only because you changed your mind; buyers in
        the EU and the UK keep their legal 14-day right to withdraw. Once refunded, the key stops working. The full{" "}
        <Link href="/terms" className={linkClass}>
          refund policy
        </Link>{" "}
        is in the terms.
      </>
    ),
  },
];

export default function BatchPage() {
  const buyHref = checkoutHref(process.env.NEXT_PUBLIC_DODO_CHECKOUT_URL, process.env.NEXT_PUBLIC_BATCH_RETURN_URL);

  return (
    <div className="px-6 pb-20 pt-14 md:pt-20">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight text-balance text-gray-950 md:text-5xl">
          Change covers in many EPUBs at once
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-pretty text-gray-600">
          Add your books and their cover images, look through the finished covers, and download every book in one zip.
          Nothing is uploaded.
        </p>
      </div>

      <div className="mx-auto mt-10 max-w-5xl">
        <BatchCoverTool />
      </div>

      <div className="mx-auto mt-20 max-w-[768px]">
        <section aria-labelledby="price-heading" className="rounded-2xl border border-gray-300 bg-white p-6 sm:p-8 md:p-10">
          <h2 id="price-heading" className="text-lg font-semibold text-gray-950">
            Batch mode
          </h2>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
            <span className="text-5xl font-bold tracking-tight text-gray-950">$2.99</span>
            <span className="whitespace-nowrap text-gray-600">one-time payment</span>
          </p>
          <p className="mt-5 max-w-xl leading-7 text-gray-700">
            Change the covers of a whole library in one run instead of one book at a time.
          </p>
          <ul className="mt-6 space-y-3">
            {included.map((item) => (
              <li key={item} className="flex gap-3 leading-6 text-gray-800">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
          <BatchBuyButton>
            <div className="mt-8">
              {buyHref ? (
                <a
                  href={buyHref}
                  data-batch-checkout
                  className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-6 py-3 sm:w-auto font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Unlock batch mode for $2.99
                </a>
              ) : (
                <span className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-xl bg-gray-200 sm:w-auto px-6 py-3 font-semibold text-gray-500">
                  Unlock batch mode for $2.99
                </span>
              )}
            </div>
            <p className="mt-4 text-sm leading-6 text-gray-600">
              You see every finished cover before you pay, and the first {FREE_BATCH_BOOKS} books are free to download.
              Full refund within 7 days if a file does not open or its new cover is missing. Paid through Dodo Payments, our merchant of record; your card statement shows a name starting with DODOPAY.
            </p>
            <p className="mt-3 text-sm text-gray-600">
              Already paid?{" "}
              <a href="#license" className={linkClass}>
                Enter your key
              </a>
              .
            </p>
          </BatchBuyButton>
        </section>
        <p className="mt-5 text-center text-gray-600">
          One book at a time stays free in the{" "}
          <Link href="/" className={linkClass}>
            cover changer
          </Link>
          .
        </p>

        <section className="mt-20">
          <h2 className="text-2xl font-bold tracking-tight text-gray-950">What changes inside each book</h2>
          <p className="mt-4 leading-7 text-gray-700">
            Only the cover. The new image replaces the old one, and the book&apos;s package file (the .opf file) is
            updated to point to it; a book without a cover gets the image added. Chapters, fonts, styles and the other
            pictures stay as they were, and your original files are not touched: you download new copies.
          </p>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-bold tracking-tight text-gray-950">Why not just use calibre?</h2>
          <p className="mt-4 leading-7 text-gray-700">
            calibre is free and excellent for managing a library, and its bulk metadata editor changes many books at
            once. But a different cover image for each book is still set one book at a time, inside calibre&apos;s
            library, before the books are written back out as files. Batch mode is for when you already have the
            images and want each EPUB file to carry its own new cover, without installing anything.
          </p>
        </section>

        <section className="mt-20">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-gray-950">Questions</h2>
          <div className="mt-8 space-y-2">
            {faqs.map((faq) => (
              <details key={faq.question} className="group rounded-lg border border-gray-200 bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium text-gray-800 [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <Plus
                    className="h-5 w-5 shrink-0 text-gray-500 transition-transform group-open:rotate-45 motion-reduce:transition-none"
                    aria-hidden
                  />
                </summary>
                <p className="px-5 pb-5 text-[15px] leading-[1.7] text-gray-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
