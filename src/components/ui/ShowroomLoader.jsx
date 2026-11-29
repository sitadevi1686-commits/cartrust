"use client";
import dynamic from "next/dynamic";
const Showroom = dynamic(() => import("../../views/Showroom"), {
  ssr: false,
  loading: () => (
    <div className="sr-loader" role="status">
      Opening the neon studio…
    </div>
  ),
});
export default Showroom;
