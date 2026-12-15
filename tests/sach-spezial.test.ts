import { describe, expect, it } from 'vitest';
import { Rng } from '../src/kern/rng';
import { BOTSCHAFTEN, binaer, caesar, EREIGNISSE, jahrhundert, jahrText, KLIMATYPEN, klimadaten } from '../src/generatoren/sach/spezial';

describe('Sach-Spezialgeneratoren', () => {
  it('Caesar: Beispiele und Umkehrbarkeit', () => {
    expect(caesar('ABC XYZ', 3)).toBe('DEF ABC');
    expect(caesar('HALLO', 1)).toBe('IBMMP');
    for (const b of BOTSCHAFTEN) {
      expect(b.text, b.id).toMatch(/^[A-Z ]+$/);
      for (let k = 1; k < 26; k++) expect(caesar(caesar(b.text, k), -k)).toBe(b.text);
    }
  });
  it('Binärzahlen', () => {
    expect(binaer(5)).toBe('101');
    expect(binaer(10)).toBe('1010');
    expect(binaer(255)).toBe('11111111');
    expect(binaer(3, 4)).toBe('0011');
  });
  it('Jahrhundert und Jahresangaben', () => {
    expect(jahrhundert(1517)).toBe(16);
    expect(jahrhundert(1900)).toBe(19);
    expect(jahrhundert(1901)).toBe(20);
    expect(jahrhundert(800)).toBe(8);
    expect(jahrText(-753)).toBe('753 v. Chr.');
    expect(jahrText(1450, true)).toBe('um 1450');
  });
  it('Zeitstrahl: genug Ereignisse je Klassenstufe, eindeutige Jahre', () => {
    for (let st = 5; st <= 10; st++) {
      const n = EREIGNISSE.filter((e) => e.stufen[0] <= st && st <= e.stufen[1]).length;
      expect(n, `Kl. ${st}`).toBeGreaterThanOrEqual(25);
    }
    // gleiche Jahre würden die Reihenfolge mehrdeutig machen
    expect(new Set(EREIGNISSE.map((e) => e.jahr)).size).toBe(EREIGNISSE.length);
  });
  it('Klimadaten: eindeutige Extremwerte, plausible Werte', () => {
    for (const typ of KLIMATYPEN)
      for (let s = 0; s < 200; s++) {
        const { temp, nied } = klimadaten(new Rng(s), typ);
        expect(temp).toHaveLength(12);
        expect(nied.every((n) => n >= 0 && n % 5 === 0)).toBe(true);
        expect(temp.filter((t) => t === Math.max(...temp))).toHaveLength(1);
        expect(temp.filter((t) => t === Math.min(...temp))).toHaveLength(1);
        expect(nied.filter((n) => n === Math.max(...nied))).toHaveLength(1);
      }
  });
});

import { NOTENWOERTER, notenBuchstabe, notenName, taktSumme } from '../src/generatoren/sach/musisch';
describe('Musik', () => {
  it('Notennamen im Violinschlüssel', () => {
    expect(notenName(0)).toBe("e'"); // unterste Linie
    expect(notenName(2)).toBe("g'"); // zweite Linie
    expect(notenName(-2)).toBe("c'");
    expect(notenName(4)).toBe("h'"); // Mittellinie
    expect(notenName(5)).toBe("c''");
    expect(notenName(8)).toBe("f''"); // oberste Linie
    expect(notenName(10)).toBe("a''");
  });
  it('Notenwörter bestehen nur aus Notennamen', () => {
    const erlaubt = new Set(Array.from({ length: 13 }, (_, i) => notenBuchstabe(i - 2).toUpperCase()));
    for (const w of NOTENWOERTER) for (const b of w.wort) expect(erlaubt.has(b), w.wort).toBe(true);
  });
  it('Taktsummen', () => {
    expect(taktSumme(['h', 'v', 'aa'])).toBe(4);
    expect(taktSumme(['v', 'a'])).toBe(1.5);
  });
});
