import '../../src/generatoren';
import { alleGeneratoren } from '../../src/kern/registry';
import type { Baustein, Generator, Niveau } from '../../src/kern/typen';

export { alleGeneratoren };

export function niveausFuer(g: Generator, stufe: number): Niveau[] {
  return stufe <= 4 ? ['M'] : g.niveaus;
}

export function stufenVon(g: Generator): number[] {
  const s: number[] = [];
  for (let k = g.stufen[0]; k <= g.stufen[1]; k++) s.push(k);
  return s;
}

/** Sammelt allen sichtbaren Text aus Bausteinen (für Plausibilitätsprüfungen). */
export function textVon(b: Baustein[]): string {
  const out: string[] = [];
  const geh = (x: Baustein) => {
    switch (x.t) {
      case 'text':
        out.push(x.text);
        break;
      case 'liste':
        out.push(...x.items);
        break;
      case 'luecken':
        out.push(...x.saetze);
        break;
      case 'tabelle':
        out.push(...(x.kopf ?? []), ...x.zeilen.flat());
        break;
      case 'zuordnen':
        out.push(...x.links, ...x.rechts);
        break;
      case 'woerter':
        out.push(...x.woerter);
        break;
      case 'svg':
        out.push(x.svg.replace(/<[^>]+>/g, ' '), x.beschriftung ?? '');
        break;
      case 'kasten':
        if (x.titel) out.push(x.titel);
        x.inhalt.forEach(geh);
        break;
      case 'spalten':
        x.links.forEach(geh);
        x.rechts.forEach(geh);
        break;
      case 'seitenumbruch':
        break;
    }
  };
  b.forEach(geh);
  return out.join('\n');
}
