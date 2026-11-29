import { notFound } from "next/navigation";
import { ALL_LISTINGS } from "../../../src/data/listings";
import { CARS } from "../../../src/data/cars";
import Showroom from "../../../src/components/ui/ShowroomLoader";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const listing = ALL_LISTINGS.find((x) => x.id === id && x.car in CARS);
  return {
    title: listing
      ? `${listing.year} ${CARS[listing.car as keyof typeof CARS].model} showroom`
      : "Listing not found",
    openGraph: {
      title: listing
        ? `${listing.year} ${CARS[listing.car as keyof typeof CARS].model} — Reality Check showroom`
        : "Listing not found",
      description:
        "Explore the car and its explainable reality check in the neon studio.",
      images: ["/opengraph-image"],
    },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!ALL_LISTINGS.some((x) => x.id === id && x.car in CARS)) notFound();
  return <Showroom />;
}
