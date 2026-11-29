import { Suspense } from "react";
import Garage from "../../src/views/Garage";
export const metadata = {
  title: "Garage overview",
  openGraph: {
    title: "Garage — Every listing, reality-checked",
    images: ["/opengraph-image"],
  },
};
export default function Page() {
  return (
    <Suspense fallback={<p>Opening the garage…</p>}>
      <Garage />
    </Suspense>
  );
}
