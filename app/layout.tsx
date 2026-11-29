import type { Metadata } from "next";
import {
  Barlow,
  Barlow_Condensed,
  Source_Serif_4,
  JetBrains_Mono,
  Instrument_Serif,
} from "next/font/google";
import { SmoothScroll } from "../src/components/ui/SmoothScroll";
import "../src/styles/base.css";
import "../src/styles/landing.css";
import "../src/styles/garage.css";
import "../src/styles/showroom.css";
import "../src/styles/motion.css";
import "../src/styles/espn.css";
const body = Barlow({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-body",
});
const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "700", "800", "900"],
  variable: "--font-display",
});
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const headline = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-headline" }); // ESPN-style tall serif display
export const metadata: Metadata = {
  icons: { icon: "/favicon.svg" },
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://reality-check.vercel.app",
  ),
  title: {
    default: "Reality Check — Know the car before you buy it",
    template: "%s | Reality Check",
  },
  description:
    "Explainable used-car checks, fair-price ranges and five-year maintenance previews.",
  openGraph: {
    title: "Reality Check — Know the car before you buy it",
    description: "Nine listings. Three planted fakes. Know what to check.",
    images: ["/opengraph-image"],
  },
  twitter: { card: "summary_large_image", images: ["/opengraph-image"] },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${body.variable} ${display.variable} ${serif.variable} ${mono.variable} ${headline.variable}`}
    >
      <body>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
