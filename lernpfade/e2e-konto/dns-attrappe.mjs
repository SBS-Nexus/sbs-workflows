#!/usr/bin/env node
/**
 * E5.4 — DNS-Attrappe für die Strecke „Beitritt per Domain“.
 *
 * Beantwortet DNS-over-HTTPS-Abfragen (JSON wie Cloudflare/Google) aus einer
 * Tabelle im Speicher. Die Strecke trägt TXT-Werte über `POST /eintrag` ein,
 * so wie eine Firma es bei ihrem DNS-Anbieter täte. Lauscht nur auf
 * 127.0.0.1; der Hub fragt sie über `DOMAIN_DOH_URL`.
 */
import { createServer } from 'node:http';

const PORT = Number(process.env.DNS_ATTRAPPE_PORT ?? 3299);
const eintraege = new Map();

function koerper(anfrage) {
  return new Promise((gut, schlecht) => {
    let daten = '';
    anfrage.on('data', (teil) => {
      daten += teil;
      if (daten.length > 10_000) schlecht(new Error('zu groß'));
    });
    anfrage.on('end', () => gut(daten));
    anfrage.on('error', schlecht);
  });
}

createServer(async (anfrage, antwort) => {
  const url = new URL(anfrage.url ?? '/', `http://127.0.0.1:${PORT}`);
  if (anfrage.method === 'GET' && url.pathname === '/dns-query') {
    const name = (url.searchParams.get('name') ?? '').toLowerCase().replace(/\.$/, '');
    const werte = url.searchParams.get('type') === 'TXT' ? (eintraege.get(name) ?? []) : [];
    antwort.writeHead(200, { 'content-type': 'application/dns-json' });
    antwort.end(
      JSON.stringify(
        werte.length > 0
          ? { Status: 0, Answer: werte.map((w) => ({ name, type: 16, TTL: 60, data: JSON.stringify(w) })) }
          : { Status: 3 },
      ),
    );
    return;
  }
  if (anfrage.method === 'POST' && url.pathname === '/eintrag') {
    try {
      const { name, werte } = JSON.parse(await koerper(anfrage));
      if (typeof name !== 'string' || !Array.isArray(werte)) throw new Error('ungültig');
      eintraege.set(name.toLowerCase(), werte.map(String));
      antwort.writeHead(204).end();
    } catch {
      antwort.writeHead(400).end();
    }
    return;
  }
  if (url.pathname === '/bereit') {
    antwort.writeHead(200).end('bereit');
    return;
  }
  antwort.writeHead(404).end();
}).listen(PORT, '127.0.0.1', () => console.log(`DNS-Attrappe auf 127.0.0.1:${PORT}`));
