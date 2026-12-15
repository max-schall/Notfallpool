import { describe, expect, it } from 'vitest';
import { bestimmterArtikel, konjugiere, uhrzeitFr, verneine, zahlFr } from '../src/generatoren/franzoesisch/_hilfen';

describe('Französisch', () => {
  it('Zahlwörter', () => {
    const soll: Record<number, string> = {
      0: 'zéro', 16: 'seize', 17: 'dix-sept', 21: 'vingt et un', 22: 'vingt-deux', 31: 'trente et un', 60: 'soixante',
      70: 'soixante-dix', 71: 'soixante et onze', 72: 'soixante-douze', 77: 'soixante-dix-sept', 80: 'quatre-vingts',
      81: 'quatre-vingt-un', 90: 'quatre-vingt-dix', 91: 'quatre-vingt-onze', 99: 'quatre-vingt-dix-neuf', 100: 'cent',
    };
    for (const [n, w] of Object.entries(soll)) expect(zahlFr(Number(n))).toBe(w);
    const alle = new Set(Array.from({ length: 101 }, (_, i) => zahlFr(i)));
    expect(alle.size).toBe(101);
  });
  it('Konjugation und Elision', () => {
    expect(konjugiere('être', 'je')).toBe('je suis');
    expect(konjugiere('avoir', 'je')).toBe("j'ai");
    expect(konjugiere('aimer', 'je')).toBe("j'aime");
    expect(konjugiere('habiter', 'je')).toBe("j'habite");
    expect(konjugiere('parler', 'nous')).toBe('nous parlons');
    expect(konjugiere('faire', 'vous')).toBe('vous faites');
    expect(konjugiere('aller', 'ils')).toBe('ils vont');
    expect(konjugiere('jouer', 'elles')).toBe('elles jouent');
  });
  it('Verneinung', () => {
    expect(verneine('parler', 'je')).toBe('je ne parle pas');
    expect(verneine('aimer', 'je')).toBe("je n'aime pas");
    expect(verneine('habiter', 'nous', 'plus')).toBe("nous n'habitons plus");
    expect(verneine('être', 'vous', 'jamais')).toBe("vous n'êtes jamais");
    expect(verneine('être', 'ils')).toBe('ils ne sont pas');
    expect(verneine('aller', 'tu')).toBe('tu ne vas pas');
  });
  it('Uhrzeit', () => {
    expect(uhrzeitFr(1, 0)).toBe('Il est une heure.');
    expect(uhrzeitFr(3, 15)).toBe('Il est trois heures et quart.');
    expect(uhrzeitFr(7, 30)).toBe('Il est sept heures et demie.');
    expect(uhrzeitFr(3, 45)).toBe('Il est quatre heures moins le quart.');
    expect(uhrzeitFr(10, 40)).toBe('Il est onze heures moins vingt.');
    expect(uhrzeitFr(2, 25)).toBe('Il est deux heures vingt-cinq.');
    expect(uhrzeitFr(2, 21)).toBe('Il est deux heures vingt et une.');
  });
  it('Artikel', () => {
    expect(bestimmterArtikel('école', 'f')).toBe("l'école");
    expect(bestimmterArtikel('livre', 'm')).toBe('le livre');
    expect(bestimmterArtikel('hôtel', 'm')).toBe("l'hôtel");
  });
});
