import { Workbox } from 'workbox-window';
import { el } from '../render/inhalt';

/**
 * Service Worker nur unter http(s) registrieren. Unter file:// passiert einfach nichts.
 * Das Manifest wird ebenfalls nur dann verlinkt, damit file:// keine CORS-Meldungen erzeugt.
 */
export function initPwa(): void {
  try {
    if (location.protocol !== 'https:' && location.protocol !== 'http:') return;
    if (!('serviceWorker' in navigator)) return;
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = './manifest.webmanifest';
    document.head.append(link);

    const wb = new Workbox('./sw.js', { scope: './' });
    // Neue Version liegt bereit, wartet aber, bis die Lehrkraft neu lädt (kein Sprung mitten in der Stunde)
    wb.addEventListener('waiting', () => {
      zeigeHinweis(() => {
        wb.addEventListener('controlling', () => location.reload());
        wb.messageSkipWaiting();
      });
    });
    void wb.register().catch(() => undefined);
  } catch {
    /* ohne Service Worker geht alles weiter, nur nicht offline */
  }
}

function zeigeHinweis(neuLaden: () => void): void {
  if (document.querySelector('.pwa-hinweis')) return;
  const knopf = el('button', 'knopf', ['Neu laden']);
  knopf.type = 'button';
  knopf.addEventListener('click', neuLaden);
  const schliessen = el('button', 'knopf', ['×']);
  schliessen.type = 'button';
  schliessen.title = 'Später';
  const box = el('div', 'pwa-hinweis', ['Neue Version verfügbar.', knopf, schliessen]);
  schliessen.addEventListener('click', () => box.remove());
  document.body.append(box);
}
