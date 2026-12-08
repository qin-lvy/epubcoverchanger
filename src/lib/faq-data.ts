export const faqItems = [
  {
    question: "How do I change the cover of an EPUB file?",
    answer:
      "Simply upload your EPUB file, then upload your new cover image (JPG, PNG, or WebP). You'll see a before/after preview, and then you can download your updated EPUB with one click. The entire process takes seconds and your files never leave your browser.",
  },
  {
    question: "Do you upload my files to a server?",
    answer:
      "No. Your files are processed entirely in your browser using JavaScript. They never leave your device. This means your ebooks and images stay completely private; we can't see them even if we wanted to.",
  },
  {
    question: "What is the recommended EPUB cover size?",
    answer:
      "There is no single EPUB cover size required by every platform. Standard EPUB, Apple Books, and Google Play Books work well with a 1600 x 2400px preset, Amazon KDP's ideal ebook cover is 1600 x 2560px, and Kobo sets no required size, so a 3:4 preset such as 1500 x 2000px matches its e-reader screens. Our tool labels each preset so you know whether it is an official ideal or a recommended preset.",
  },
  {
    question: "Can I change DRM-protected EPUB covers?",
    answer:
      "No. DRM (Digital Rights Management) is encryption that prevents editing. If your EPUB is DRM-protected (typically purchased from major retailers), it cannot be modified by any tool. EPUB files from self-publishing, AO3, Project Gutenberg, or other DRM-free sources work perfectly.",
  },
  {
    question: "Is it really free?",
    answer:
      "Yes. Epub Cover Changer is currently free for single EPUB cover changes. You can process one EPUB at a time, up to 100MB, with no watermark and no required account. A paid batch mode for people who change many EPUB covers is in development; single-book changes will stay free.",
  },
  {
    question: "Do I need an account?",
    answer:
      "No. The tool works without an account or sign-up. Open the page, add your EPUB and cover, and download the result.",
  },
  {
    question: "Will there be a paid version?",
    answer:
      "Changing one EPUB cover at a time stays free, with full quality and no watermark. We are developing Pro for people who manage many books: batch cover replacement, saved presets, and multi-platform export. The planned price is $9, one-time, not a subscription.",
  },
  {
    question: "How do I hear when Pro is ready?",
    answer:
      "Leave your email on the pricing page. We will email you once when Pro is ready, and we only use the address for that.",
  },
];

export const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqItems.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
};
