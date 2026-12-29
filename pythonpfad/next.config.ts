import type { NextConfig } from 'next';

/**
 * Sicherheits-Header.
 *
 * Die Content Security Policy für Seiten setzt seit E05D `src/proxy.ts`, mit
 * einem Nonce pro Anfrage (siehe `src/server/security/csp.ts`). Stünde sie
 * zusätzlich hier, schickte der Server zwei Richtlinien, und der Browser
 * wendete beide an.
 *
 * Hier bleibt nur die feste Richtlinie für das, was NICHT durch den Proxy
 * läuft: `/_next/static` (darunter das Skript des Python-Workers),
 * `/_next/image`, `/favicon.ico`, `/pyodide` und der Service Worker
 * `/sw.js`. Ein Worker gehorcht der CSP
 * seiner eigenen Skriptantwort. Mit ihr gilt dort `connect-src 'self'`:
 * Python-Code im Browser erreicht keine fremden Server. Und ohne sie startet
 * Python gar nicht, weil Pyodide den (von Turbopack klassisch gestarteten)
 * Worker sonst als nicht unterstützt erkennt; ausführlich in
 * `src/server/security/csp.ts`. `script-src` darf deshalb nie `data:`
 * enthalten.
 *
 * Die Richtlinie ist dieselbe wie im Proxy, nur ohne Nonce und ohne
 * `'strict-dynamic'`. Sie steht hier ausgeschrieben, weil `next.config.ts`
 * Dateien aus `src/` nicht zuverlässig einbinden kann (je nach Node-Version
 * lädt Next die Datei anders). `tests/unit/csp.test.ts` prüft, dass beide
 * Fassungen übereinstimmen.
 *
 * Besonderheiten für Pyodide: `'wasm-unsafe-eval'` (WebAssembly übersetzen;
 * klassisches `'unsafe-eval'` bleibt in Produktion verboten) und
 * `worker-src 'self' blob:`. Alle Pyodide-Dateien liegen selbst gehostet
 * unter /pyodide. Es wird kein CDN kontaktiert, damit weder IP-Adressen noch
 * Nutzungsmuster an Dritte abfließen.
 */
const isDev = process.env.NODE_ENV !== 'production';

const statischeRichtlinie = [
  "default-src 'self'",
  // In der Entwicklung benötigt der Next.js-Dev-Overlay 'unsafe-eval'.
  `script-src 'self' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? ' ws: http://localhost:*' : ''}`,
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

/** Pfade, die `config.matcher` in `src/proxy.ts` auslässt. */
const PFADE_OHNE_PROXY = [
  '/_next/static/:path*',
  '/_next/image',
  '/favicon.ico',
  '/pyodide/:path*',
  '/sw.js',
];

/*
 * Hinweis zu `Strict-Transport-Security`: Diese Kopfzeile steht bewusst NICHT
 * hier, sondern in src/proxy.ts. Next wertet `headers()` beim Übersetzen aus
 * und schreibt das Ergebnis in das Routen-Manifest – die Kopfzeile hinge damit
 * an der Umgebung des Übersetzungsvorgangs, nicht an der des Betriebs. Genau
 * das soll sie nicht.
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
  experimental: {
    optimizePackageImports: ['@codemirror/view', '@codemirror/state'],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      ...PFADE_OHNE_PROXY.map((source) => ({
        source,
        headers: [{ key: 'Content-Security-Policy', value: statischeRichtlinie }],
      })),
      {
        // Die Pyodide-Laufzeit ist unveränderlich versioniert und darf lange
        // im Browser-Cache liegen – das spart bei jedem Besuch ~10 MB Download.
        source: '/pyodide/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

export default nextConfig;
