/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  serverExternalPackages: ["better-sqlite3", "@prisma/client", "@prisma/adapter-better-sqlite3"],
  async headers() {
    const noBuffer = [{ key: "X-Accel-Buffering", value: "no" }];
    return [
      {
        source: "/locations",
        headers: [
          ...noBuffer,
          { key: "Cache-Control", value: "private, no-cache, no-store, must-revalidate" },
        ],
      },
      {
        source: "/_next/static/:path*",
        headers: noBuffer,
      },
      {
        source: "/world/countries-110m.json",
        headers: [
          ...noBuffer,
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
