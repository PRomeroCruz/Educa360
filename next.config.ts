import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["firebase-admin"],
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/login", destination: "/acceso", permanent: false },
      { source: "/register", destination: "/registro", permanent: false },
      { source: "/access-denied", destination: "/acceso-denegado", permanent: false },
      { source: "/verify-2fa", destination: "/segundo-factor", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
