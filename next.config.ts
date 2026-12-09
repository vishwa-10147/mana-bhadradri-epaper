import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind is used by the admin pages only (app/admin/admin.css).
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
