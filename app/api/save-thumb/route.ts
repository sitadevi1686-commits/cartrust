import { mkdir, writeFile } from "node:fs/promises";

// Dev-only sink for /thumbs. The strict name pattern keeps writes inside public/thumbs.
export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("not found", { status: 404 });
  const name = new URL(req.url).searchParams.get("name") ?? "";
  if (!/^[a-z0-9-]+-(side|top)$/.test(name)) return new Response("bad request", { status: 400 });
  await mkdir("public/thumbs", { recursive: true });
  await writeFile(`public/thumbs/${name}.png`, Buffer.from(await req.arrayBuffer()));
  return new Response("ok");
}
