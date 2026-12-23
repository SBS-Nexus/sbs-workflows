import type { NextConfig } from 'next';

/**
 * Sicherheits-Header. Die Content Security Policy steht NICHT hier: Sie
 * trägt einen Nonce, der für jede Anfrage neu ist, und wird deshalb in
 * `src/proxy.ts` gesetzt (E05D, Aufbau in `src/server/security/csp.ts`).
 * Browser wenden mehrere CSP-Kopfzeilen gemeinsam an: Eine zweite ohne den
 * Nonce würde hier die Inline-Skripte blockieren.
 */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: false,
  /*
   * aipfad/ ist kein eigenes Git-Repository, sondern ein Geschwisterprojekt
   * innerhalb von sbs-workflows. Ohne diese Angabe sucht Turbopack die
   * Projektwurzel anhand von package-lock.json außerhalb des Repositories und
   * warnt bei jedem Build.
   */
  turbopack: {
    root: import.meta.dirname,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
