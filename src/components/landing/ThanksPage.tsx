import { ConversionTracker } from "../tracking/ConversionTracker";
import { BrandBar } from "./BrandBar";
import { SiteFooter } from "./SiteFooter";
import { CheckIcon } from "./icons";

export function ThanksPage({ areaName }: { readonly areaName?: string }) {
  return (
    <>
      <main className="on-dark flex min-h-[70vh] flex-col bg-brand-900 text-white">
        <BrandBar />
        <div className="mx-auto w-full max-w-2xl px-4 py-14 sm:py-20">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-ink">
            <CheckIcon className="size-8" />
          </span>
          <h1 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-4xl">Thank you, your application has been sent</h1>
          <p className="mt-4 text-lg text-white/85">
            {areaName ? `Thanks for applying to drive with FRL Couriers in ${areaName}. ` : "Thanks for applying to drive with FRL Couriers. "}
            We will call you on the mobile number you gave us.
          </p>
          <h2 className="mt-10 text-xl font-bold">What happens next</h2>
          <ol className="mt-4 space-y-3 text-lg">
            <li className="flex gap-3">
              <span className="font-extrabold text-accent">1.</span> We call you to talk about the role.
            </li>
            <li className="flex gap-3">
              <span className="font-extrabold text-accent">2.</span> You complete your paid training.
            </li>
            <li className="flex gap-3">
              <span className="font-extrabold text-accent">3.</span> You start driving.
            </li>
          </ol>
        </div>
      </main>
      <SiteFooter />
      <ConversionTracker />
    </>
  );
}
