import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { mkdirSync, writeFileSync } from "node:fs";

// Dev-only: /thumbs renders each GLB and POSTs PNG snapshots here, saved to public/thumbs.
const thumbSaver = {
  name: "thumb-saver",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/__save-thumb", (req, res) => {
      const name = new URL(req.url, "http://x").searchParams.get("name") ?? "";
      if (req.method !== "POST" || !/^[a-z0-9-]+-(side|top)$/.test(name)) { res.statusCode = 400; return res.end("bad request"); }
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        mkdirSync("public/thumbs", { recursive: true });
        writeFileSync(`public/thumbs/${name}.png`, Buffer.concat(chunks));
        res.end("ok");
      });
    });
  },
};

export default defineConfig({ plugins: [react(), thumbSaver] });
