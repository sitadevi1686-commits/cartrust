import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const runtime = "nodejs";
export const alt = "Reality Check — Know the car before you buy it";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image() {
  const car = await readFile(
    join(process.cwd(), "public/thumbs/gallardo-side.png"),
  );
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#F2ECE6",
        color: "#141414",
        display: "flex",
        flexDirection: "column",
        padding: 60,
      }}
    >
      <div style={{ fontSize: 24, color: "#DF4125" }}>REALITY CHECK</div>
      <div style={{ fontSize: 68, fontWeight: 900, maxWidth: 1000 }}>
        KNOW THE CAR BEFORE YOU BUY IT.
      </div>
      <img
        alt=""
        src={`data:image/png;base64,${car.toString("base64")}`}
        width="800"
        height="298"
        style={{ alignSelf: "flex-end" }}
      />
    </div>,
    size,
  );
}
