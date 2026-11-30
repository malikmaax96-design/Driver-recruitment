import { fillableText } from "@/config/placeholder";
import { SITE, privacyHref } from "@/config/site";
import { ADS_CONFIG } from "@/lib/tracking/ads-config";
import { CookieSettingsButton } from "../consent/CookieSettingsButton";

/** Company details as plain text. The only links keep the visitor's form open (new tab / in-page). */
export function SiteFooter({ withStickyBar = false }: { readonly withStickyBar?: boolean }) {
  const { company } = SITE;
  const linkClass = "font-semibold text-white underline underline-offset-2 hover:text-accent";
  return (
    <footer className={`on-dark bg-slate-950 text-sm text-white/80 ${withStickyBar ? "pb-24 lg:pb-0" : ""}`}>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="text-base font-bold text-white">{company.tradingName}</p>
        <dl className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-[auto_1fr]">
          <dt className="font-semibold text-white">Registered name</dt>
          <dd>{fillableText(company.registeredName)}</dd>
          <dt className="font-semibold text-white">Company number</dt>
          <dd>{fillableText(company.companyNumber)}</dd>
          <dt className="font-semibold text-white">Registered address</dt>
          <dd>{fillableText(company.registeredAddress)}</dd>
          <dt className="font-semibold text-white">Contact</dt>
          <dd>{fillableText(company.contact)}</dd>
        </dl>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
          <a href={privacyHref()} target="_blank" rel="noopener noreferrer" className={linkClass}>
            Privacy policy<span className="sr-only"> (opens in a new tab)</span>
          </a>
          {ADS_CONFIG ? <CookieSettingsButton className={`${linkClass} cursor-pointer`} /> : null}
        </div>
      </div>
    </footer>
  );
}
