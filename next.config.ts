import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// The only outside service the browser talks to is Supabase (REST, auth and realtime).
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseWs = supabase.replace(/^https:/, "wss:");

// Without nonces: Next.js needs inline scripts, so 'unsafe-inline' stays. React already
// escapes everything it renders; this policy stops scripts or data going anywhere else.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self' ${supabase} ${supabaseWs}${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

// Every dashboard page is private and per-user, so Cache Components (the
// scaffold default) is off: there is nothing to share between requests.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Pages read their data on the client (DataProvider), so the server payload
    // for a page never goes stale: keep visited pages in the client cache so
    // switching back to them needs no server round trip.
    staleTimes: { dynamic: 300 },
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
