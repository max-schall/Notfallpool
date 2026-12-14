/**
 * Prüft den fertigen Build:
 *  - keine ES-Module (file:// in Chrome/Edge),
 *  - nur relative Pfade,
 *  - keine Verweise auf fremde Hosts (keine CDNs, Fonts, APIs).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';
const fehler: string[] = [];

function dateien(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? dateien(p) : [p];
  });
}

// URLs, die nur als Kennung vorkommen und nie geladen werden
const ERLAUBT = [
  /^http:\/\/www\.w3\.org\//, // SVG/XHTML-Namespaces
  /^https?:\/\/scripts\.sil\.org\/OFL/, // Lizenztext
  /^https?:\/\/(www\.)?openfontlicense\.org/,
  /^https:\/\/github\.com\/GoogleChrome\/workbox/, // Fehlermeldungstexte in Workbox
  /^https:\/\/developers\.google\.com\/web\/tools\/workbox/,
  /^https:\/\/goo\.gl\//, // Workbox-Fehlertexte
  /^https:\/\/bit\.ly\/wb-/, // Workbox-Fehlertexte
  /^https:\/\/developer\.chrome\.com\/docs\/workbox/,
  /^http:\/\/localhost/,
];

const alle = dateien(DIST);
if (!alle.some((d) => d.endsWith('index.html'))) fehler.push('dist/index.html fehlt');

for (const d of alle) {
  if (!/\.(html|js|css|webmanifest|json)$/.test(d)) continue;
  const inhalt = readFileSync(d, 'utf8');
  const name = relative(DIST, d);
  if (d.endsWith('.html')) {
    if (/type="module"/.test(inhalt)) fehler.push(`${name}: enthält type="module" (geht nicht unter file://)`);
    if (/crossorigin/.test(inhalt)) fehler.push(`${name}: enthält crossorigin`);
    for (const m of inhalt.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const url = m[1]!;
      if (url.startsWith('/') || /^[a-z]+:/i.test(url)) fehler.push(`${name}: nicht-relativer Pfad ${url}`);
    }
  }
  for (const m of inhalt.matchAll(/https?:\/\/[^\s"'`)<>\\]+/g)) {
    const url = m[0];
    if (!ERLAUBT.some((r) => r.test(url))) fehler.push(`${name}: externer Verweis ${url}`);
  }
  if (d.endsWith('.css') && /url\((?!["']?data:)(?!["']?\.\/)(?!["']?[a-z0-9_-]+\.)/i.test(inhalt)) {
    for (const m of inhalt.matchAll(/url\(([^)]*)\)/g)) {
      const u = m[1]!.replace(/["']/g, '');
      if (!u.startsWith('data:') && (u.startsWith('/') || /^[a-z]+:/i.test(u))) fehler.push(`${name}: CSS-URL ${u}`);
    }
  }
}

if (fehler.length) {
  console.error('check-dist: FEHLER\n' + fehler.map((f) => '  - ' + f).join('\n'));
  process.exit(1);
}
console.log(`check-dist: ok (${alle.length} Dateien, keine externen Ressourcen, keine ES-Module)`);
