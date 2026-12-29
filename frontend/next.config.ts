import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

// Where the backend lives. NEXT_PUBLIC_API_URL is the name already used in Vercel.
const raw = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api").replace(/\/+$/, "");
const BACKEND = raw.endsWith("/api") ? raw : `${raw}/api`;

/** Pages without personal data. Only these may load Google Translate (see src/lib/translate.ts). */
const PUBLIC_PAGES = "/:locale(en|rw|fr)/:page(about|contact|privacy-policy)";

const policy = (google: boolean) =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}${google ? " 'unsafe-eval' https://translate.google.com https://translate.googleapis.com https://translate-pa.googleapis.com https://www.gstatic.com" : ""}`,
    `style-src 'self' 'unsafe-inline'${google ? " https://translate.googleapis.com https://www.gstatic.com" : ""}`,
    `img-src 'self' data: blob:${google ? " https://translate.google.com https://translate.googleapis.com https://www.gstatic.com https://fonts.gstatic.com https://www.google.com" : ""}`,
    `font-src 'self' data:${google ? " https://fonts.gstatic.com" : ""}`,
    `connect-src 'self'${dev ? " ws:" : ""}${google ? " https://translate.googleapis.com https://translate-pa.googleapis.com" : ""}`,
    `frame-src ${google ? "https://translate.google.com https://translate.googleapis.com" : "'none'"}`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // The backend's addresses end in a slash, so Next.js must not remove it
  skipTrailingSlashRedirect: true,

  images: {
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [75, 90],
    formats: ["image/webp"],
    minimumCacheTTL: 60,
  },

  async rewrites() {
    return [
      { source: "/api/:path*/", destination: `${BACKEND}/:path*/` },
      { source: "/api/:path*", destination: `${BACKEND}/:path*/` },
    ];
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: policy(false) },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // The camera is only for scanning a patient's QR code
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
        ],
      },
      { source: "/:locale(en|rw|fr)", headers: [{ key: "Content-Security-Policy", value: policy(true) }] },
      { source: PUBLIC_PAGES, headers: [{ key: "Content-Security-Policy", value: policy(true) }] },
      // Links that carry a secret: not for search engines, and never passed on to another site
      ...["shared-record", "reset-password", "verify-email", "patient", "doctor"].map((page) => ({
        source: `/:locale(en|rw|fr)/${page}/:rest*`,
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      })),
    ];
  },
};

export default nextConfig;
