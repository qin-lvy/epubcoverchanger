import type { Metadata } from "next";
import Link from "next/link";
import { contactEmail, siteUrl } from "@/lib/localized-routes";

export const metadata: Metadata = {
  title: "Terms of Service | EpubCoverChanger.com",
  description:
    "Terms for using the EPUB cover changer, batch mode and EPUB metadata editor on EpubCoverChanger.com.",
  alternates: { canonical: `${siteUrl}/terms` },
};

const sections = [
  {
    title: "Use of the tools",
    body: "EpubCoverChanger.com offers free tools to change EPUB covers and edit EPUB metadata, and a paid batch mode for changing many covers at once. By using the site, you agree to these terms. Use the tools only with files you own, have permission to edit, or are legally allowed to modify.",
  },
  {
    title: "DRM-protected books",
    body: "The tools do not remove DRM or any other copy protection, and they refuse files they detect as DRM-protected. Do not use the site to get around the rights of authors or publishers.",
  },
  {
    title: "Your files and output",
    body: "Your files are processed in your browser and are not uploaded to us. We do not claim any ownership of the files you use or the EPUBs you save. You are responsible for the rights, quality, and distribution of the output.",
  },
  {
    title: "Keep a copy of the original",
    body: "Saving creates a new EPUB and does not change your original file. Keep the original until you have checked the new version in your reading app.",
  },
  {
    title: "No guarantee of platform approval",
    body: "We provide size presets based on each platform's published guidance, but stores and reading apps can change their requirements. Check the final EPUB on the platform where you plan to read or publish it.",
  },
  {
    title: "Batch mode",
    body: "Batch mode costs a one-time payment, shown on the batch page before you pay. You see every finished cover before you pay, and the first 3 books are free to download in each browser so you can check them on your own reader. Payment is handled by Dodo Payments, the merchant of record, which also charges any sales tax. The license key unlocks batch mode in any browser where you enter it; it is for your own use.",
  },
  {
    title: "Refund policy",
    body: `If a file you downloaded from batch mode does not open, or the new cover is missing from it, write to ${contactEmail} within 7 days of buying, from the email address you paid with, and say what went wrong. You get a full refund and do not need to send us your books. After those 7 days, write to us as well: rights the law gives you when digital content is faulty are not limited to 7 days. There is no refund for a change of mind once your books are unlocked. You see every finished cover before you pay, and you can download 3 books free to try them. Before the payment page opens, you ask for your books to be unlocked as soon as your payment goes through, and you confirm that you then lose any right to withdraw from the purchase, including the 14-day right in the European Union and the United Kingdom. This applies to the sale by Dodo Payments, the merchant of record. If your payment went through but your books were never unlocked, you can still cancel within 14 days. A refund goes back to the payment method you used, and the license key then stops working. Batch mode is a one-time payment, not a subscription, so there is nothing to cancel.`,
  },
  {
    title: "Provided as is",
    body: "The tools are provided \"as is\", without warranties of any kind. To the extent the law allows, we are not liable for lost data, lost profits, or any indirect damages arising from your use of the site.",
  },
  {
    title: "Changes",
    body: "We may update these terms as the site changes, for example if accounts or other paid features are added. The date at the top shows the latest version.",
  },
];

export default function TermsPage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <p className="text-sm font-semibold tracking-[0.2em] text-primary uppercase">
        Terms
      </p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-950">
        Terms of Service
      </h1>
      <p className="mt-4 text-sm text-gray-500">Last updated: December 25, 2026</p>

      <div className="mt-10 space-y-8 text-base leading-8 text-gray-700">
        {sections.map((section) => (
          <div key={section.title}>
            <h2 className="text-xl font-semibold text-gray-950">{section.title}</h2>
            <p className="mt-3">{section.body}</p>
          </div>
        ))}

        <div>
          <h2 className="text-xl font-semibold text-gray-950">Contact</h2>
          <p className="mt-3">
            Questions about these terms:{" "}
            <a href={`mailto:${contactEmail}`} className="text-primary hover:underline">
              {contactEmail}
            </a>
            . See also our <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
