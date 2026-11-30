import Image from "next/image";
import { SITE } from "@/config/site";

/** Logo only. Deliberately not a link: the page has no navigation away from the form. */
export function BrandBar() {
  const { logo } = SITE;
  return (
    <div className="mx-auto flex max-w-6xl items-center px-4 pt-4 sm:pt-5">
      {logo ? (
        <Image src={logo.src} width={logo.width} height={logo.height} alt={logo.alt} priority className="h-10 w-auto" />
      ) : (
        <span className="text-xl font-extrabold tracking-tight">
          FRL <span className="text-accent">Couriers</span>
        </span>
      )}
    </div>
  );
}
