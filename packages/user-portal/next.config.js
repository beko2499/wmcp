/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  experimental: {
    serverComponentsExternalPackages: ["@wmcp/db"],
  },
};

module.exports = nextConfig;
