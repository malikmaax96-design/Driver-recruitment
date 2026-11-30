import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { privacyHref } from "@/config/site";
import { siteUrl } from "@/config/site-url";
import { ADS_CONFIG } from "@/lib/tracking/ads-config";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: "FRL Couriers | Multi-Drop Delivery Driver Jobs",
  applicationName: "FRL Couriers",
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#0b2545",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en-GB" className={inter.variable}>
      <body>
        {children}
        {ADS_CONFIG ? <ConsentBanner privacyHref={privacyHref()} /> : null}
      </body>
    </html>
  );
}
