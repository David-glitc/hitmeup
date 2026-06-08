import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["better-sqlite3", "bcrypt"],
  outputFileTracingIncludes: {
    "/api/**/*": ["./node_modules/better-sqlite3/**/*", "./node_modules/bcrypt/**/*"],
    "/serve/**/*": ["./node_modules/better-sqlite3/**/*"],
    "/dashboard/**/*": ["./node_modules/better-sqlite3/**/*"],
    "/admin/**/*": ["./node_modules/better-sqlite3/**/*"],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
