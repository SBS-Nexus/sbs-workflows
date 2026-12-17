import { abrechnungKonfigAus } from '@/server/abrechnung/konfig';
import { verarbeiteEreignis } from '@/server/abrechnung/abos';
import { stripeDienst } from '@/server/abrechnung/stripe-dienst';
import { datenbank } from '@/server/organisation/datenbank';

/**
 * E7.2 — Webhooks von Stripe (docs/E7-PLAN.md). Signatur geprüft, jedes
 * Ereignis genau einmal wirksam. 400 bei ungültiger Signatur, 500 bei einem
 * Fehler in der Verarbeitung (Stripe stellt dann erneut zu).
 */
export const dynamic = 'force-dynamic';

const GRENZE = 512 * 1024;

export async function POST(anfrage: Request): Promise<Response> {
  const konfig = abrechnungKonfigAus(process.env);
  const db = datenbank();
  if (!konfig || !db) return new Response(null, { status: 404 });
  const laenge = Number(anfrage.headers.get('content-length') ?? '0');
  if (laenge > GRENZE) return new Response(null, { status: 413 });
  const rohtext = await anfrage.text();
  if (rohtext.length > GRENZE) return new Response(null, { status: 413 });
  const signatur = anfrage.headers.get('stripe-signature') ?? '';
  const { status } = await verarbeiteEreignis(db, stripeDienst(konfig), rohtext, signatur);
  return new Response(null, { status, headers: { 'cache-control': 'no-store' } });
}
