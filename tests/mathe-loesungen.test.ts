import { describe, expect, it } from 'vitest';
import type { Pruef } from '../src/generatoren/mathe/_hilfen';
import { fuehreAus } from '../src/kern/stundenbauer';
import { alleGeneratoren, niveausFuer, stufenVon } from './hilfen/alle';
import { Q, werte } from './hilfen/term';

const SEEDS = 1000;
const PROBE_X = ['-3', '2', '5', '7/2', '11'];

function pruefe(p: Pruef, wo: string): void {
  switch (p.art) {
    case 'term': {
      const ist = werte(p.term);
      expect(ist.toString(), `${wo}: ${p.term}`).toBe(Q.von(p.erg).toString());
      break;
    }
    case 'gleichung': {
      expect(p.loesungen.length, `${wo}: keine Lösung angegeben`).toBeGreaterThan(0);
      for (const l of p.loesungen) {
        const a = werte(p.links, l);
        const b = werte(p.rechts, l);
        expect(a.toString(), `${wo}: ${p.links} = ${p.rechts} mit ${JSON.stringify(l)}`).toBe(b.toString());
      }
      break;
    }
    case 'termgleich': {
      for (const x of PROBE_X) {
        const vars = { x, y: '3/7', a: '5', b: '-2' };
        expect(werte(p.a, vars).toString(), `${wo}: ${p.a} ≠ ${p.b} bei x=${x}`).toBe(werte(p.b, vars).toString());
      }
      break;
    }
    case 'runden': {
      expect(Math.floor(p.zahl / p.auf + 0.5) * p.auf, `${wo}: runden ${p.zahl}`).toBe(p.erg);
      break;
    }
    case 'vergleich': {
      const a = werte(p.a);
      const b = werte(p.b);
      const d = a.sub(b);
      const ist = d.z === 0n ? '=' : d.z < 0n ? '<' : '>';
      expect(ist, `${wo}: ${p.a} ? ${p.b}`).toBe(p.zeichen);
      break;
    }
    case 'wahr':
      expect(p.ok, `${wo}: ${p.text}`).toBe(true);
      break;
  }
}

/** Außerhalb von Mathe: Generatoren mit berechneten Lösungen (Klimadiagramm, Binärzahlen, Caesar, Zeitstrahl). */
const RECHNENDE = ['geographie.klimadiagramm', 'informatik.binaer', 'informatik.caesar', 'geschichte.zeitstrahl', 'musik.noten', 'musik.rhythmus', 'englisch.rechnen'];

describe('Berechnete Lösungen werden nachgerechnet', () => {
  const gens = alleGeneratoren().filter((g) => g.fach === 'mathe' || RECHNENDE.includes(g.id));
  it('alle rechnenden Sach-Generatoren sind registriert', () => {
    for (const id of RECHNENDE) expect(gens.some((g) => g.id === id), id).toBe(true);
  });
  for (const g of gens) {
    it(`${g.id}`, () => {
      const kombis = stufenVon(g).flatMap((stufe) => niveausFuer(g, stufe).map((niveau) => ({ stufe, niveau })));
      let geprueft = 0;
      for (let seed = 0; seed < SEEDS; seed++) {
        const k = kombis[seed % kombis.length]!;
        const b = fuehreAus(g, { stufe: k.stufe, fach: g.fach, dauer: 45, niveau: k.niveau, seed: seed * 104729, nummer: seed % 6 }, 10);
        const pr = b.pruefung as Pruef[] | undefined;
        expect(Array.isArray(pr) && pr.length > 0, `${g.id}: keine Prüfdaten`).toBe(true);
        for (const p of pr!) {
          pruefe(p, `${g.id} Kl.${k.stufe} ${k.niveau} Seed ${seed}`);
          geprueft++;
        }
      }
      expect(geprueft).toBeGreaterThan(0);
    });
  }
});
