/** Gemeinsames Format aller Inhaltsbanken in content/<fach>/*.json (Schema: src/schema/banken.ts). */
export interface BankDatei<T> {
  id: string;
  titel: string;
  fach: string;
  stufen: [number, number];
  geprueft: boolean;
  quelle?: string;
  hinweis?: string;
  items: T[];
}

/** Typisierter Zugriff auf die Items einer importierten JSON-Bank. */
export function items<T extends { id: string }>(bank: unknown): T[] {
  return (bank as BankDatei<T>).items;
}

/** Items, die zu einer Stufe passen (Feld stufen: [von, bis] oder stufe: n = ab Stufe n). */
export function fuerStufe<T extends { stufen?: number[]; stufe?: number }>(liste: T[], stufe: number): T[] {
  return liste.filter((x) => {
    if (x.stufen) return stufe >= x.stufen[0]! && stufe <= x.stufen[1]!;
    if (x.stufe !== undefined) return stufe >= x.stufe;
    return true;
  });
}

/**
 * Wie viele Items eine Stunde aus einem Pool der Größe n ziehen darf, damit sich
 * in `stunden` aufeinanderfolgenden Stunden nichts wiederholt (Ergebnis = Anzahl = Budget).
 */
export function proStunde(n: number, max: number, stunden = 5): number {
  return Math.max(1, Math.min(max, Math.floor(n / stunden)));
}
