import type { Metadata } from "next";
import { BrandBar } from "@/components/landing/BrandBar";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { isPlaceholder } from "@/config/placeholder";
import { PRIVACY_POLICY } from "@/content/privacy-policy";

export const metadata: Metadata = {
  title: "Privacy policy | FRL Couriers",
  description: "How FRL Couriers uses the details you send in a driver application.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <div className="on-dark bg-brand-900 pb-6 text-white">
        <BrandBar />
      </div>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">Privacy policy</h1>
        {isPlaceholder(PRIVACY_POLICY) ? (
          <div role="note" className="mt-6 rounded-xl border-2 border-dashed border-danger bg-danger-50 p-5 text-danger">
            <p className="font-bold">[{PRIVACY_POLICY.label}]</p>
            <p className="mt-2">
              Replace this notice with your privacy policy in <code>src/content/privacy-policy.ts</code>. Production builds
              are blocked until you do.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm text-ink-muted">Last updated: {PRIVACY_POLICY.lastUpdated}</p>
            {PRIVACY_POLICY.sections.map((section) => (
              <section key={section.heading} className="mt-8">
                <h2 className="text-xl font-bold">{section.heading}</h2>
                {section.paragraphs.map((paragraph, index) => (
                  <p key={index} className="mt-3 text-base leading-relaxed text-ink">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
