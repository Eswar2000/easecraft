import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  redirects: () =>
    Promise.resolve([{ source: "/compositions/:path*", destination: "/", permanent: false }]),
};

export default nextConfig;
