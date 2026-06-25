/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.unsplash.com" },
      { protocol: "https", hostname: "**.ticketmaster.com" },
      { protocol: "https", hostname: "**.ticketm.net" },
    ],
  },
};

export default nextConfig;
