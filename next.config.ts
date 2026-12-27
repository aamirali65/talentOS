import type { NextConfig } from "next";

/*
 * Security headers (task 8.1, finding S-1 in docs/SECURITY.md).
 *
 * The CSP is deliberately partial. Next's bootstrap script is inline, and a
 * nonce needs the proxy to mint one per response, so `script-src` still allows
 * inline script and this policy is not an XSS defence yet. The directives that
 * do work today are the ones that need no nonce: no framing, no plugins or
 * objects, no `<base>` hijacking, no posting forms off-site — the clickjacking
 * and form-jacking classes — plus a lock on where the browser may send data.
 *
 * `unsafe-eval` is added only outside production, where Turbopack's dev runtime
 * needs it; the production policy has neither `unsafe-eval` nor `wasm-unsafe-eval`.
 */
const supabaseOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").origin;
  } catch {
    // No configured project: connect-src falls back to 'self' alone.
    return "";
  }
})();

const scriptSrc =
  process.env.NODE_ENV === "production"
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

const contentSecurityPolicy = [
  "default-src 'self'",
  scriptSrc,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  ["connect-src 'self'", supabaseOrigin].filter(Boolean).join(" "),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // CV text extraction runs on the server only; keep these out of the bundle.
  serverExternalPackages: ["pdfjs-dist", "mammoth"],
  // pdf.js loads its worker and data files from disk at runtime. Vercel's
  // serverless file trace only followed the dynamic import to pdf.mjs, so the
  // sibling worker was missing and real PDFs failed to extract in production.
  outputFileTracingIncludes: {
    "/**": [
      "./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
      "./node_modules/pdfjs-dist/standard_fonts/**/*",
      "./node_modules/pdfjs-dist/cmaps/**/*",
      "./node_modules/pdfjs-dist/iccs/**/*",
      "./node_modules/pdfjs-dist/wasm/**/*",
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // `frame-ancestors` above is the modern control; this is for older
          // browsers that only understand X-Frame-Options.
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
