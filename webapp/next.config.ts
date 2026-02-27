import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prevent Turbopack from bundling @prisma/client – it expects
  // .prisma/client/default which only exists with the classic generator.
  // Marking it external lets Node.js require it at runtime instead.
  serverExternalPackages: ["@prisma/client"],
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
