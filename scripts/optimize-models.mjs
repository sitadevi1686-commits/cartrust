// Compresses the raw Sketchfab GLBs into public/models (meshopt geometry + WebP textures).
// Usage: npm run models -- <folder with the raw .glb files>   (default D:/)
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const src = process.argv[2] ?? "D:/";
const cli = join("node_modules", ".bin", process.platform === "win32" ? "gltf-transform.cmd" : "gltf-transform");
// .cmd shims need a shell on Windows; args are fixed local paths, never user input from the web.
const run = (...args) => execFileSync(cli, args, { stdio: "inherit", shell: process.platform === "win32" });
const opts = ["--compress", "meshopt", "--texture-compress", "webp", "--texture-size", "1024", "--simplify", "false", "--palette", "false", "--join", "false"];

mkdirSync("public/models", { recursive: true });
// The GT-R ships legacy spec/gloss materials that three.js no longer reads.
run("metalrough", join(src, "nissan_gtr_r35_nismo.glb"), "public/models/_gtr_mr.glb");
run("optimize", "public/models/_gtr_mr.glb", "public/models/gtr.glb", ...opts);
run("optimize", join(src, "lamborghini_gallardo_lp560.glb"), "public/models/gallardo.glb", ...opts);
run("optimize", join(src, "mclaren_senna_free.glb"), "public/models/senna.glb", ...opts);
run("optimize", join(src, "1975_porsche_911_930_turbo.glb"), "public/models/p930.glb", ...opts);
run("optimize", join(src, "2000_porsche_911_carrera_996.glb"), "public/models/p996.glb", ...opts);
run("optimize", join(src, "porsche_911_gt3_r_rennsport__www.vecarz.com.glb"), "public/models/gt3r.glb", ...opts);
