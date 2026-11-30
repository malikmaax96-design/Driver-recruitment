import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { assertReadyForLaunch } from "./src/config/launch-check";
import { resolveSiteUrl } from "./src/config/site-url";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests",
  },
];

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    assertReadyForLaunch(resolveSiteUrl());
  }
  return {
    reactStrictMode: true,
    poweredByHeader: false,
    // Do not auto-generate AGENTS.md during `next dev`.
    agentRules: false,
    experimental: {
      serverActions: { bodySizeLimit: "32kb" },
    },
    async headers() {
      return [{ source: "/:path*", headers: securityHeaders }];
    },
    async redirects() {
      return [{ source: "/", destination: "/drive", permanent: false }];
    },
  };
}
