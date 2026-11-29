"use client";
// Dev-only: renders the car thumbnails into public/thumbs (optionally ?only=p930,gt3r).
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
const Thumbs = dynamic(() => import("../../src/views/Thumbs"), { ssr: false });
export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Thumbs />;
}
