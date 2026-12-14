import { hash } from './rng';

/**
 * Wiederholungsschutz über feste Fenster.
 *
 * Jeder Pool wird für einen Seed stabil sortiert (nach hash(seed, pool, runde, item.id)).
 * Stunde n darf nur die Positionen [n·budget, (n+1)·budget) benutzen. Damit sind
 * Wiederholungen innerhalb von ⌊N / budget⌋ Stunden ausgeschlossen. Neue Items ändern
 * die Reihenfolge der alten nicht.
 */
export function fensterPosition<T extends { id: string }>(
  seed: number,
  pool: string,
  items: readonly T[],
  index: number,
): T {
  const n = items.length;
  const runde = Math.floor(index / n);
  const pos = index % n;
  return sortiert(seed, pool, runde, items)[pos]!;
}

const cache = new Map<string, unknown[]>();

function sortiert<T extends { id: string }>(seed: number, pool: string, runde: number, items: readonly T[]): T[] {
  const key = `${seed}|${pool}|${runde}|${items.length}|${items[0]?.id ?? ''}|${items[items.length - 1]?.id ?? ''}`;
  const c = cache.get(key);
  if (c) return c as T[];
  const s = items
    .map((it) => ({ it, h: hash(seed, pool, runde, it.id) }))
    .sort((a, b) => a.h - b.h || (a.it.id < b.it.id ? -1 : 1))
    .map((x) => x.it);
  if (cache.size > 500) cache.clear();
  cache.set(key, s);
  return s;
}

export interface PoolZaehler {
  /** schon gezogene Anzahl je Pool in dieser Stunde */
  benutzt: Map<string, number>;
  ids: string[];
}

export function ziehe<T extends { id: string }>(
  seed: number,
  nummer: number,
  pool: string,
  items: readonly T[],
  anzahl: number,
  budget: number,
  z: PoolZaehler,
): T[] {
  if (items.length === 0) throw new Error(`Pool ${pool} ist leer`);
  const schon = z.benutzt.get(pool) ?? 0;
  if (schon + anzahl > budget) {
    throw new Error(`Pool ${pool}: ${schon + anzahl} Items angefordert, Budget ${budget}`);
  }
  const start = nummer * budget + schon;
  const ergebnis: T[] = [];
  const gesehen = new Set<string>();
  // Doppelungen innerhalb einer Stunde (nur an Rundengrenzen möglich) überspringen
  let i = 0;
  let versuche = 0;
  while (ergebnis.length < Math.min(anzahl, items.length) && versuche < anzahl + items.length) {
    const it = fensterPosition(seed, pool, items, start + i);
    i++;
    versuche++;
    if (gesehen.has(it.id)) continue;
    gesehen.add(it.id);
    ergebnis.push(it);
  }
  z.benutzt.set(pool, schon + anzahl);
  for (const it of ergebnis) z.ids.push(`${pool}#${it.id}`);
  return ergebnis;
}
