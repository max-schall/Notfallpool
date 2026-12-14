import { describe, expect, it } from 'vitest';
import gBank from '../content/englisch/grammatik.json';
import { fuelle } from '../src/generatoren/englisch/grammatik';
import { uhrzeitWort, zahlwort } from '../src/generatoren/englisch/_hilfen';

describe('Englisch-Hilfen', () => {
  it('Zahlwörter', () => {
    expect(zahlwort(0)).toBe('zero');
    expect(zahlwort(13)).toBe('thirteen');
    expect(zahlwort(21)).toBe('twenty-one');
    expect(zahlwort(40)).toBe('forty');
    expect(zahlwort(99)).toBe('ninety-nine');
    expect(zahlwort(105)).toBe('one hundred and five');
    expect(zahlwort(350)).toBe('three hundred and fifty');
  });
  it('Uhrzeiten (britisch)', () => {
    expect(uhrzeitWort(3, 0)).toBe("three o'clock");
    expect(uhrzeitWort(3, 15)).toBe('quarter past three');
    expect(uhrzeitWort(3, 30)).toBe('half past three');
    expect(uhrzeitWort(3, 45)).toBe('quarter to four');
    expect(uhrzeitWort(12, 45)).toBe('quarter to one');
    expect(uhrzeitWort(7, 20)).toBe('twenty past seven');
    expect(uhrzeitWort(7, 35)).toBe('twenty-five to eight');
    expect(uhrzeitWort(9, 1)).toBe('one minute past nine');
    expect(uhrzeitWort(9, 58)).toBe('two minutes to ten');
  });
  it('Grammatiksätze lassen sich vollständig füllen', () => {
    for (const s of gBank.items) {
      const f = fuelle(s);
      expect(f, s.id).not.toContain('___');
      expect(f, s.id).not.toMatch(/\((?:[a-z' /]+|✓|✗)\)/);
      // Lösung steht vollständig im Satz
      for (const teil of s.loesung.split(' … ')) expect(f, s.id).toContain(`**${teil}**`);
    }
  });
});
