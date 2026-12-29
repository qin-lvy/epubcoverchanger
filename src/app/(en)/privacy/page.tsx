import type { Metadata } from "next";
import Link from "next/link";
import { contactEmail, siteUrl } from "@/lib/localized-routes";

export const metadata: Metadata = {
  title: "Privacy Policy | EpubCoverChanger.com",
  description:
    "How EpubCoverChanger.com handles your data: EPUB files and images stay in your browser, analytics are anonymous, and we never sell personal data.",
  alternates: { canonical: `${siteUrl}/privacy` },
};

const sections = [
  {
    title: "The short version",
    paragraphs: [
      "Your EPUB files and cover images are processed in your browser and are not uploaded to our servers. We use anonymous analytics to see which pages and tool steps work. We only receive personal information, such as an email address, if you choose to send it to us or buy batch mode. We do not sell personal data. We use, or will use, Google AdSense to show ads.",
    ],
  },
  {
    title: "Your books and images",
    paragraphs: [
      "The cover changer and the metadata editor read and rebuild your EPUB entirely in your browser. The book, its text, and the cover image you choose are not sent to us or to any third party. When you close the page, they are gone from the tool.",
      "Usage statistics never include file names, book titles, authors, or any other content from your files. For the metadata editor, we record which kinds of fields were changed (for example \"title\" or \"language\"), never the values you typed.",
    ],
  },
  {
    title: "Anonymous usage statistics",
    paragraphs: [
      "On epubcoverchanger.com we use PostHog, an analytics service based in the United States, to count page views and tool steps such as \"EPUB opened\", \"cover prepared\", \"EPUB saved\", or \"failed: file too large\". Each event includes the page path, a device category (desktop, mobile, or tablet), and a random ID. The first page view of a visit also records the name of the website that linked you here (for example google.com, never the full address of the page) and the utm_source tag if the link had one. When a cover image fails to load, the event also records the image format read from the file header, whether the file could be read, the type of error, and a rough size range, so we can fix the problem. When an EPUB cannot be opened, the event records the type of error and a rough size range. Events for opening an EPUB or a cover image may also record the browser name and main version (for example Chrome 157) and whether the device runs iOS, Android, or something else.",
      "That random ID is created in your browser and saved in its local storage so repeat visits can be counted. It is not linked to your name or email. As with any web request, PostHog receives your IP address and browser details when an event is sent. You can clear the ID at any time by clearing this site's data in your browser.",
    ],
  },
  {
    title: "Advertising",
    paragraphs: [
      "We use, or will use, Google AdSense to show ads on this site.",
      "Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website and other websites. Google's use of advertising cookies enables it and its partners to serve ads to you based on those visits.",
      <>
        You can opt out of personalized advertising by visiting{" "}
        <a href="https://adssettings.google.com" className="text-primary hover:underline">
          Google Ads Settings
        </a>
        . You can opt out of some third-party vendors&apos; cookies at{" "}
        <a href="https://www.aboutads.info/choices" className="text-primary hover:underline">
          www.aboutads.info/choices
        </a>
        , and if you are in the European Union, at{" "}
        <a href="https://www.youronlinechoices.eu" className="text-primary hover:underline">
          www.youronlinechoices.eu
        </a>
        . To learn more, read{" "}
        <a
          href="https://policies.google.com/technologies/partner-sites"
          className="text-primary hover:underline"
        >
          How Google uses information from sites that use our services
        </a>
        .
      </>,
      "If you are in the European Economic Area or the United Kingdom, you will be asked for consent where the law requires it before advertising cookies are used.",
    ],
  },
  {
    title: "Feedback and feature requests",
    paragraphs: [
      "If you use the feedback form, we store the feedback type, your message, the page address, your browser's user-agent string, and your email address only if you enter one. If you ask to hear about batch features (through the feedback form, or earlier on our pricing or editor pages), we store your email address and any note you add. This information is stored with our database provider, Supabase, and is used only to reply to you, to email you once if the feature you asked about is ever offered, to fix problems, and to decide what to build next. Email us to have it deleted.",
    ],
  },
  {
    title: "Payments for batch mode",
    paragraphs: [
      "Batch mode is sold through Dodo Payments, which acts as the merchant of record. When you pay, you enter your name, email address and card details on Dodo's checkout page, not on ours, and Dodo handles them under its own privacy policy. We never see your card details. Dodo emails you a license key and shares the order with us: your name, email address, country, the amount, and the license key. The order also records when you ticked the box above the pay button and which version of its wording you saw. We use these only to answer questions about your purchase, to handle refunds and to answer payment disputes, and they stay in Dodo's dashboard. Your card statement shows a name starting with DODOPAY.",
      "When you enter a license key on the batch page, your browser asks Dodo whether it is valid. If Dodo cannot be reached that way, the key is sent to our server, which asks Dodo and passes the answer back; we do not store it there. Your browser keeps it in its local storage so batch mode stays unlocked, and also keeps a count of the free batch books you have used; clearing this site's data removes both. If you buy batch mode here, it also keeps the payment ID and the time you ticked the box, so you can save your purchase confirmation.",
      "If you go to the payment page with books already added, your browser keeps those books and images in its own storage on your device, so they are still there when you come back. They are not sent to us or to Dodo. The copy stays for a day in case a download fails. Start over deletes it at once; otherwise it is deleted the next time you open the batch page after that day.",
    ],
  },
  {
    title: "Email",
    paragraphs: [
      `Messages sent to ${contactEmail} are forwarded through Cloudflare to a Gmail inbox that we read. We keep emails only as long as we need them to help you, and we don't add you to any mailing list.`,
    ],
  },
  {
    title: "Hosting and service providers",
    paragraphs: [
      "Cloudflare hosts the site and provides our domain's DNS and email forwarding. Like any web host, it processes standard request data, such as IP address, browser, and the page requested, to deliver pages and keep the service secure. We keep a standby copy of the site on Vercel, which would process the same data if we had to switch to it. We use these providers only to run the site.",
    ],
  },
  {
    title: "Children",
    paragraphs: [
      "The site is not directed at children under 13, and we do not knowingly collect personal information from them.",
    ],
  },
  {
    title: "Your choices",
    paragraphs: [
      `You can use every tool without giving us any personal information. To see, correct, or delete feedback or an email address you sent us, write to ${contactEmail} and we will handle it.`,
    ],
  },
  {
    title: "Changes",
    paragraphs: [
      "If we add accounts or other paid features, we will update this policy before those features go live. The date at the top shows the latest version.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <p className="text-sm font-semibold tracking-[0.2em] text-primary uppercase">
        Privacy Policy
      </p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-950">
        Privacy Policy
      </h1>
      <p className="mt-4 text-sm text-gray-500">Last updated: December 29, 2026</p>

      <div className="mt-10 space-y-8 text-base leading-8 text-gray-700">
        {sections.map((section) => (
          <div key={section.title}>
            <h2 className="text-xl font-semibold text-gray-950">{section.title}</h2>
            {section.paragraphs.map((paragraph, index) => (
              <p key={index} className="mt-3">{paragraph}</p>
            ))}
          </div>
        ))}

        <div>
          <h2 className="text-xl font-semibold text-gray-950">Contact</h2>
          <p className="mt-3">
            Privacy questions:{" "}
            <a href={`mailto:${contactEmail}`} className="text-primary hover:underline">
              {contactEmail}
            </a>
            . See also our <Link href="/contact" className="text-primary hover:underline">contact page</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
