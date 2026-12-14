import type { Kontext } from '../../kern/typen';

/** Ersetzt {name}/{name2} in einem Text konsistent. */
export function mitNamen(text: string, n1: string, n2: string): string {
  return text.replace(/\{name2\}/g, n2).replace(/\{name\}/g, n1);
}

/** Zwei verschiedene Namen aus dem Kontext. */
export function zweiNamen(ctx: Kontext): [string, string] {
  const a = ctx.name();
  let b = ctx.name();
  if (b === a) b = ctx.name();
  return [a, b];
}

/** Teilt Absätze auf Seiten, sodass jede Seite höchstens `maxWoerter` Wörter hat. */
export function aufSeiten(absaetze: string[], maxWoerter: number): string[][] {
  const seiten: string[][] = [[]];
  let zaehler = 0;
  for (const a of absaetze) {
    const w = a.split(/\s+/).length;
    if (zaehler > 0 && zaehler + w > maxWoerter) {
      seiten.push([]);
      zaehler = 0;
    }
    seiten[seiten.length - 1]!.push(a);
    zaehler += w;
  }
  return seiten;
}

export const GROSS = (s: string) => s.toLocaleUpperCase('de-DE').replace(/ß/g, 'ẞ');
