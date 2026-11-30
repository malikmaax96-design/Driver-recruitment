/**
 * Absolute site origin for canonical and Open Graph URLs.
 * Order: NEXT_PUBLIC_SITE_URL → Vercel production URL → localhost (dev only;
 * production builds are blocked by the launch check if neither is set).
 */
export function resolveSiteUrl(env: Readonly<Record<string, string | undefined>> = process.env): string | undefined {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (explicit) return explicit;
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  return undefined;
}

export function siteUrl(): URL {
  return new URL(resolveSiteUrl() ?? "http://localhost:3000");
}
