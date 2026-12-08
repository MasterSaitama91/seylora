/** @type {import('next').NextConfig} */
const nextConfig = {
  // Media is served from local storage via /media/[...path]; sharp is not required on the cPanel host.
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: {
    serverComponentsExternalPackages: ["@prisma/client", "bcryptjs", "exceljs", "mailparser"],
    // Inbox replies can carry attachments (Postmark allows about 10 MB per message).
    serverActions: { allowedOrigins: ["seyloragems.com", "www.seyloragems.com"], bodySizeLimit: "12mb" },
  },
  eslint: { ignoreDuringBuilds: false },
  async redirects() {
    return [
      { source: "/learn/how-supplier-feeds-work", destination: "/for-suppliers", permanent: true },
      { source: "/bi-color-sapphire", destination: "/parti-sapphire", permanent: true },
      { source: "/bicolor-sapphire", destination: "/parti-sapphire", permanent: true },
    ];
  },
};
export default nextConfig;
