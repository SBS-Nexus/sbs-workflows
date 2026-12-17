/**
 * Instrumentierung des Servers. E6.3: Serverfehler gehen an den
 * Fehlerbericht (docs/learning-fehlerbericht/). E05B: Beim Start beginnt der
 * tägliche Lauf über gelöschte Konten (docs/learning-auth/).
 */
export { onRequestError } from '@/server/fehlerbericht/anfragefehler';

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { starteLoeschlauf } = await import('@/server/auth/zentral-loeschzeitplan');
  starteLoeschlauf();
}
