import { describe, expect, it } from 'vitest';
import { alleKombinationen } from '../src/kern/config';
import { hatInhalte } from '../src/kern/registry';
import { baueStunde, fuehreAus } from '../src/kern/stundenbauer';
import type { Niveau } from '../src/kern/typen';
import { alleGeneratoren, niveausFuer, stufenVon } from './hilfen/alle';

/** Anzahl aufeinanderfolgender Stunden, in denen sich nichts wiederholen darf. */
const STUNDEN = 5;
const SEEDS = [1, 4242, 9001, 31337, 65535, 777, 12345, 2024];

describe('Wiederholungsschutz je Generator', () => {
  for (const g of alleGeneratoren()) {
    it(`${g.id}: ${STUNDEN} Stunden ohne doppelte Items und ohne doppelte Aufgaben`, () => {
      for (const stufe of stufenVon(g)) {
        for (const niveau of niveausFuer(g, stufe)) {
          for (const seed of SEEDS) {
            const ids = new Map<string, number>();
            const texte = new Map<string, number>();
            for (let nummer = 0; nummer < STUNDEN; nummer++) {
              const b = fuehreAus(g, { stufe, fach: g.fach, dauer: 45, niveau, seed, nummer }, g.dauerMin);
              const wo = `${g.id} Kl.${stufe} ${niveau} Seed ${seed}`;
              for (const id of new Set(b.ids)) {
                expect(ids.has(id), `${wo}: ${id} in Stunde ${ids.get(id)} und ${nummer}`).toBe(false);
                ids.set(id, nummer);
              }
              const t = JSON.stringify(b.aufgabe);
              expect(texte.has(t), `${wo}: gleiche Aufgabe in Stunde ${texte.get(t)} und ${nummer}`).toBe(false);
              texte.set(t, nummer);
            }
          }
        }
      }
    });
  }
});

describe('Wiederholungsschutz ganzer Stunden', () => {
  const kombis = alleKombinationen().filter((k) => hatInhalte(k.fach, k.stufe));
  for (const k of kombis) {
    it(`Kl.${k.stufe} ${k.fach}: ${STUNDEN} Stunden ohne doppelte Items`, () => {
      const niveaus: Niveau[] = k.stufe <= 4 ? ['M'] : ['G', 'M', 'E'];
      for (const niveau of niveaus) {
        for (const dauer of [45, 90] as const) {
          for (const seed of SEEDS.slice(0, 4)) {
            const ids = new Set<string>();
            for (let nummer = 0; nummer < STUNDEN; nummer++) {
              const s = baueStunde({ stufe: k.stufe, fach: k.fach, dauer, niveau, seed, nummer });
              for (const b of s.bloecke) {
                for (const id of new Set(b.ids)) {
                  expect(ids.has(id), `Kl.${k.stufe} ${k.fach} ${niveau} ${dauer} Seed ${seed} Stunde ${nummer}: ${id}`).toBe(false);
                  ids.add(id);
                }
              }
            }
          }
        }
      }
    });
  }
});
