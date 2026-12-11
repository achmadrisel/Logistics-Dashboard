import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Akses dev lewat IP LAN (mis. dari ponsel) juga butuh origin ini agar HMR
  // dan aset dev tidak diblokir. Hanya berlaku saat `next dev`.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  async redirects() {
    return [{ source: "/", destination: "/dashboard", permanent: false }];
  },
  // /api-docs streams the Swagger UI distribution from node_modules at runtime.
  outputFileTracingIncludes: {
    "/api-docs/**": [
      "./node_modules/swagger-ui-dist/swagger-ui.css",
      "./node_modules/swagger-ui-dist/swagger-ui-bundle.js",
      "./node_modules/swagger-ui-dist/swagger-ui-standalone-preset.js",
    ],
  },
};

export default nextConfig;
