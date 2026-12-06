import type { NextConfig } from "next";

// Every dashboard page is private and per-user, so Cache Components (the
// scaffold default) is off: there is nothing to share between requests.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
