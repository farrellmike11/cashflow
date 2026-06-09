import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite ships WASM and pino spawns workers — neither survives bundling.
  serverExternalPackages: ["@electric-sql/pglite", "pino"],
  async redirects() {
    return [{ source: "/", destination: "/pipeline", permanent: false }];
  },
};

export default nextConfig;
