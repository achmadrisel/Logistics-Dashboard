import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["exceljs"],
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
