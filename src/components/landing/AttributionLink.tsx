"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { withAttribution } from "@/lib/application/attribution-client";

interface AttributionLinkProps {
  readonly href: string;
  readonly className?: string;
  readonly children: ReactNode;
}

/** Internal link that keeps gclid/UTM values, so ad attribution survives moving to a city page. */
export function AttributionLink({ href, className, children }: AttributionLinkProps) {
  const router = useRouter();
  return (
    <Link
      href={href}
      className={className}
      onClick={(event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          return;
        }
        const target = withAttribution(href);
        if (target === href) return;
        event.preventDefault();
        router.push(target);
      }}
    >
      {children}
    </Link>
  );
}
