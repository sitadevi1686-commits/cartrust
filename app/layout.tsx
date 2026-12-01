import type { Metadata } from "next";
import { Instrument_Serif, Mona_Sans } from "next/font/google";
import { SmoothScroll } from "../src/components/ui/SmoothScroll";
import "../src/styles/base.css";
import "../src/styles/landing.css";
import "../src/styles/garage.css";
import "../src/styles/showroom.css";
import "../src/styles/motion.css";
import "../src/styles/espn.css";
// Mona Sans is variable in weight and width: the width axis gives the compressed capitals.
const body = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-body" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif" });
export const metadata: Metadata = {
  icons: { icon: "/favicon.svg" },
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://cartrust.vercel.app",
  ),
  title: {
    default: "CarTrust — Know the car before you buy it",
    template: "%s | CarTrust",
  },
  description:
    "Explainable used-car checks, fair-price ranges and five-year maintenance previews.",
  openGraph: {
    title: "CarTrust — Know the car before you buy it",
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
      className={`${body.variable} ${serif.variable}`}
    >
      <body>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
