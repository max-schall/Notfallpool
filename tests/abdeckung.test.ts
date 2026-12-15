import { describe, expect, it } from 'vitest';
import { alleKombinationen } from '../src/kern/config';
import { generator, hatInhalte } from '../src/kern/registry';
import { baueStunde, hoechstens } from '../src/kern/stundenbauer';
import type { Niveau } from '../src/kern/typen';
import './hilfen/alle';

/** Fächer, die in der aktuellen Ausbaustufe vollständig sein müssen. */
const PFLICHT = ['mathe', 'deutsch', 'englisch'];

describe('Abdeckung: jede Stufe × Fach hat eine 45-Minuten-Stunde', () => {
  for (const { stufe, fach } of alleKombinationen()) {
    const pflicht = PFLICHT.includes(fach) || hatInhalte(fach, stufe);
    const test = pflicht ? it : it.todo;
    test(`Kl.${stufe} ${fach}`, () => {
      const niveaus: Niveau[] = stufe <= 4 ? ['M'] : ['G', 'M', 'E'];
      for (const niveau of niveaus) {
        for (const dauer of [45, 90] as const) {
          for (let seed = 0; seed < 30; seed++) {
            const s = baueStunde({ stufe, fach, dauer, niveau, seed: seed * 101, nummer: seed % 5 });
            const wo = `Kl.${stufe} ${fach} ${niveau} ${dauer} Seed ${seed}`;
            expect(s.bloecke.length, `${wo}: Blockzahl`).toBeGreaterThanOrEqual(3);
            expect(s.bloecke.length, `${wo}: Blockzahl`).toBeLessThanOrEqual(dauer === 45 ? 5 : 8);
            expect(s.bloecke.reduce((a, b) => a + b.minuten, 0), `${wo}: Minuten`).toBe(dauer);
            const fachBloecke = s.bloecke.filter((b) => b.rolle !== 'bewegung');
            expect(fachBloecke.length, `${wo}: Fachblöcke`).toBeGreaterThanOrEqual(3);
            for (const b of fachBloecke) expect(generator(b.generatorId)?.fach, `${wo}: ${b.generatorId}`).toBe(fach);
            // Kein Timer läuft mehr als 5 Minuten über der Richtdauer
            for (const b of s.bloecke) {
              expect(b.minuten, `${wo}: ${b.generatorId} Zeit`).toBeLessThanOrEqual(hoechstens(generator(b.generatorId)!));
              expect(b.minuten % 5, `${wo}: 5er-Schritte`).toBe(0);
            }
          }
        }
      }
    });
  }
});
