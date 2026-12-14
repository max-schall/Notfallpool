/**
 * npm run review – listet alle Inhaltsbanken, die noch nicht fachlich geprüft sind
 * („geprueft": false), mit Anzahl der Einträge. Nach der Prüfung in der JSON-Datei
 * "geprueft": true setzen.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const WURZEL = join(import.meta.dirname, '..', 'content');

function dateien(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? dateien(p) : f.endsWith('.json') ? [p] : [];
    });
}

interface Kopf {
  titel: string;
  geprueft: boolean;
  stufen: [number, number];
  items: unknown[];
}

const zeilen = dateien(WURZEL).map((p) => {
  const b = JSON.parse(readFileSync(p, 'utf8')) as Kopf;
  return { datei: relative(join(WURZEL, '..'), p), titel: b.titel, geprueft: b.geprueft, stufen: `${b.stufen[0]}–${b.stufen[1]}`, n: b.items.length };
});

const offen = zeilen.filter((z) => !z.geprueft);
const breite = Math.max(...zeilen.map((z) => z.datei.length));
console.log(`\nUngeprüfte Inhaltsbanken (${offen.length} von ${zeilen.length}):\n`);
console.log(`${'Datei'.padEnd(breite)}  Kl.     Einträge  Titel`);
console.log('-'.repeat(breite + 40));
for (const z of offen) console.log(`${z.datei.padEnd(breite)}  ${z.stufen.padEnd(6)}  ${String(z.n).padStart(8)}  ${z.titel}`);
const summe = offen.reduce((a, z) => a + z.n, 0);
console.log('-'.repeat(breite + 40));
console.log(`${'Summe'.padEnd(breite)}          ${String(summe).padStart(8)}`);
if (offen.length < zeilen.length) {
  console.log(`\nBereits geprüft: ${zeilen.filter((z) => z.geprueft).map((z) => z.datei).join(', ')}`);
}
console.log('\nNach der Durchsicht in der Datei "geprueft": true setzen.\n');
