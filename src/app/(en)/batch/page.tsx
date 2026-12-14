import type { Metadata } from "next";
import Link from "next/link";
import BatchCoverTool from "@/components/BatchCoverTool";
import { FREE_BATCH_BOOKS, MAX_BATCH_BOOKS } from "@/lib/batch";

const pageUrl = "https://epubcoverchanger.com/batch";
const title = "Batch EPUB Covers: Change Many Book Covers at Once | Epub Cover Changer";
const description = `Drop in your EPUBs and cover images: they pair by filename, preview each book, and download one zip. $2.99 once, ${FREE_BATCH_BOOKS} books free, no account, nothing uploaded.`;

// Nobody searches for this; people reach it from the cover changer. Kept out of
// search results and the sitemap so it never competes with the home page.
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  robots: { index: false, follow: true },
};

const steps = [
  {
    title: "Add your books",
    text: "Choose all the EPUB files at once, or drop a whole selection on the box. Each book is checked as it comes in, and its current cover is shown.",
  },
  {
    title: "Add the covers",
    text: "Add the images. An image with the same name as a book goes to that book on its own; for the rest, pick an image from the list next to each book.",
  },
  {
    title: "Download one zip",
    text: "Pick one screen size for every book and press the button. Every book gets its new cover, and you download them together in one zip file.",
  },
];

const faqs = [
  {
    question: "How much does it cost?",
    answer: `The first ${FREE_BATCH_BOOKS} books in batch mode are free in each browser. After that, batch mode costs $2.99 once. There is no subscription and no account. Changing one book at a time with the cover changer on the home page is free and stays free.`,
  },
  {
    question: "How do books and images pair up by name?",
    answer:
      "Upper and lower case, spaces, dashes and a word like “cover” at the end are ignored, so “The Hobbit.epub” pairs with “the-hobbit_cover.jpg”. Names like cover.jpg or IMG_2041.jpg cannot be matched; choose the image for those books from the list.",
  },
  {
    question: "Can I use one image for many books?",
    answer:
      "Yes. When some books still have no image, use “Give all of them one image” above the list, or pick the same image in each row.",
  },
  {
    question: "How many books can I do at once?",
    answer: `Up to ${MAX_BATCH_BOOKS} books in one run, each up to 100 MB. A very large run is downloaded in several zip parts so your browser does not run out of memory.`,
  },
  {
    question: "Does it work with EPUB 2 and EPUB 3?",
    answer:
      "Yes. It uses the same cover engine as the single-book changer: it replaces the cover image, adds one if the book had none, and marks it so Kindle, Kobo, Apple Books and other readers find it. The chapters, fonts and other images are not touched.",
  },
  {
    question: "What about DRM-protected books?",
    answer:
      "They cannot be changed. Books bought from a store usually have DRM; they are marked in the list and skipped. Only DRM-free EPUB files work.",
  },
  {
    question: "Are my books uploaded?",
    answer:
      "No. The books and images are opened and rebuilt inside your browser and are never sent anywhere.",
  },
  {
    question: "What if I change browsers or lose the key?",
    answer:
      "The key comes by email from Dodo Payments, our payment provider. Enter it under “Already paid? Enter your key” in any browser. If you lose the email, use “Find it with your purchase email” on this page: Dodo sends a sign-in link to the address you paid with, and your key is listed there.",
  },
  {
    question: "Can I get a refund?",
    answer: (
      <>
        Yes. If batch mode does not work for your books, <Link href="/contact" className="text-primary underline">contact us</Link>{" "}
        within 7 days of buying and you get your money back.
      </>
    ),
  },
];

export default function BatchPage() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-14 md:py-20">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight text-gray-950 md:text-5xl">
          Change covers in many EPUBs at once
        </h1>
        <p className="mt-5 text-lg leading-8 text-gray-600">
          Fixing a whole library? Add the books and their cover images together, let them pair up by file name, and
          download every book with its new cover in one zip. Everything happens in your browser.
        </p>
      </div>

      <div className="mt-10">
        <BatchCoverTool />
      </div>

      <div className="mt-20">
        <h2 className="text-2xl font-semibold text-gray-950">How it works</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-gray-200 p-6">
              <p className="text-sm font-semibold text-primary">Step {index + 1}</p>
              <h3 className="mt-2 text-lg font-semibold text-gray-950">{step.title}</h3>
              <p className="mt-2 leading-7 text-gray-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-16 max-w-3xl">
        <h2 className="text-2xl font-semibold text-gray-950">How books and covers are paired</h2>
        <p className="mt-4 leading-7 text-gray-700">
          An image goes to the book with the same name. Case, spaces, dashes, underscores and a trailing “cover” do not
          matter: <em>Pride and Prejudice.epub</em> pairs with <em>pride_and_prejudice-cover.jpg</em>. Every image is
          used once. When names do not match, which is common with files called <em>cover.jpg</em> or{" "}
          <em>1.jpg</em>, choose the image from the list next to the book, or press “Choose image” to add one just for
          that book. If you add one book and one image, they are paired whatever their names.
        </p>
      </div>

      <div className="mt-16 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-gray-200 p-8">
          <h2 className="text-xl font-semibold text-gray-950">One book at a time</h2>
          <p className="mt-2 text-3xl font-bold text-gray-950">Free</p>
          <p className="mt-4 leading-7 text-gray-700">
            The cover changer on the home page: one EPUB, a new cover, adjust the crop, download. As often as you like.
          </p>
          <Link href="/" className="mt-6 inline-block font-semibold text-primary underline">
            Open the cover changer
          </Link>
        </div>
        <div className="rounded-3xl border border-primary bg-blue-50 p-8">
          <h2 className="text-xl font-semibold text-gray-950">Batch mode</h2>
          <p className="mt-2 text-3xl font-bold text-gray-950">
            $2.99 <span className="text-base font-normal text-gray-600">once</span>
          </p>
          <ul className="mt-4 space-y-2 leading-7 text-gray-700">
            <li>Many books and covers in one go</li>
            <li>Covers pair with books by file name</li>
            <li>One screen size and fit for every book</li>
            <li>One zip download</li>
            <li>The first {FREE_BATCH_BOOKS} books free, no account, no subscription</li>
          </ul>
        </div>
      </div>

      <div className="mt-16 max-w-3xl">
        <h2 className="text-2xl font-semibold text-gray-950">Why not just use calibre?</h2>
        <p className="mt-4 leading-7 text-gray-700">
          calibre is free and excellent for managing a library, and its bulk metadata editor changes many books at
          once. But a different custom image for each book is still set one book at a time, and to get the new cover
          into the EPUB file itself you still have to embed or export the book. Batch mode is for the job in between:
          you already have the images, and you want each EPUB file to carry its own new cover, without installing
          anything. It works in a phone browser too.
        </p>
      </div>

      <div className="mt-16 max-w-3xl">
        <h2 className="text-2xl font-semibold text-gray-950">Your books stay on your device</h2>
        <p className="mt-4 leading-7 text-gray-700">
          The books and images never leave your browser: they are read, rebuilt and zipped on your own computer or
          phone. We count anonymous events such as “a run finished with 12 books”, never file names or contents. The
          only thing sent to us is your license key, which we pass to Dodo Payments to check. See the{" "}
          <Link href="/privacy" className="text-primary underline">privacy policy</Link>.
        </p>
      </div>

      <div className="mt-16 max-w-3xl">
        <h2 className="text-2xl font-semibold text-gray-950">Questions</h2>
        <div className="mt-6 divide-y divide-gray-200 border-y border-gray-200">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-4">
              <summary className="cursor-pointer list-none font-medium text-gray-950">{faq.question}</summary>
              <p className="mt-3 leading-7 text-gray-700">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
