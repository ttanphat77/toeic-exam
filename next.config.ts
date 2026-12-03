import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Chỉ nạp những component Chakra UI thật sự được dùng.
    optimizePackageImports: ["@chakra-ui/react"],
  },
};

export default nextConfig;
