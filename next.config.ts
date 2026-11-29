import type { NextConfig } from "next";
const config: NextConfig = {
  distDir: ".next-build",
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
};
export default config;
