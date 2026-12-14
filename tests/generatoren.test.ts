import { describe, expect, it } from 'vitest';
import { fuehreAus } from '../src/kern/stundenbauer';
import type { Baustein } from '../src/kern/typen';
import { alleGeneratoren, niveausFuer, stufenVon, textVon } from './hilfen/alle';

const SEEDS = 1000;

function pruefeBausteine(b: Baustein[], wo: string): void {
  for (const x of b) {
    if (x.t === 'liste') expect(x.items.length, `${wo}: zu viele Listenpunkte`).toBeLessThanOrEqual(16);
    if (x.t === 'luecken') expect(x.saetze.length, `${wo}: zu viele Lückensätze`).toBeLessThanOrEqual(14);
    if (x.t === 'kasten') pruefeBausteine(x.inhalt, wo);
    if (x.t === 'spalten') {
      pruefeBausteine(x.links, wo);
      pruefeBausteine(x.rechts, wo);
    }
  }
}

describe('Generatoren', () => {
  const gens = alleGeneratoren();
  it('es gibt Generatoren', () => {
    expect(gens.length).toBeGreaterThan(10);
  });

  for (const g of gens) {
    it(`${g.id} liefert für ${SEEDS} Seeds gültige Ausgaben`, () => {
      const kombis = stufenVon(g).flatMap((stufe) => niveausFuer(g, stufe).map((niveau) => ({ stufe, niveau })));
      for (let seed = 0; seed < SEEDS; seed++) {
        const k = kombis[seed % kombis.length]!;
        const wo = `${g.id} Kl.${k.stufe} ${k.niveau} Seed ${seed}`;
        const b = fuehreAus(
          g,
          { stufe: k.stufe, fach: g.fach, dauer: 45, niveau: k.niveau, seed: seed * 7919, nummer: seed % 6 },
          g.dauerMin,
        );
        expect(b.aufgabe.auftrag.trim().length, `${wo}: Auftrag leer`).toBeGreaterThan(5);
        expect(b.aufgabe.inhalt.length, `${wo}: Inhalt leer`).toBeGreaterThan(0);
        expect(b.loesung.length, `${wo}: Lösung leer`).toBeGreaterThan(0);
        const alles = [b.aufgabe.auftrag, b.sicherung, b.zusatz, textVon(b.aufgabe.inhalt), textVon(b.loesung)].join('\n');
        expect(alles, `${wo}: kaputter Text`).not.toMatch(/undefined|NaN|Infinity|\[object|null\b|(?<![\^_])\{[a-z0-9:]+\}/);
        pruefeBausteine(b.aufgabe.inhalt, wo);
        pruefeBausteine(b.loesung, wo);
      }
    });
  }
});
