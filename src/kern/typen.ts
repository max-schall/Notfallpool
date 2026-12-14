import type { Rng } from './rng';

export type Niveau = 'G' | 'M' | 'E';
export const NIVEAUS: Niveau[] = ['G', 'M', 'E'];

export type Rolle =
  | 'einstieg'
  | 'uebung'
  | 'anwendung'
  | 'knobel'
  | 'lesen'
  | 'schreiben'
  | 'bewegung'
  | 'diskussion'
  | 'spiel';

export type FachId = string;

/** Darstellungsbausteine einer Folie. Keine HTML-Strings, damit alles beamerfest bleibt. */
export type Baustein =
  | { t: 'text'; text: string; gross?: boolean }
  | { t: 'liste'; items: string[]; nummeriert?: boolean; spalten?: 1 | 2 | 3 | 4 }
  | { t: 'tabelle'; kopf?: string[]; zeilen: string[][] }
  | { t: 'luecken'; saetze: string[]; nummeriert?: boolean; spalten?: 1 | 2 }
  | { t: 'zuordnen'; links: string[]; rechts: string[] }
  | { t: 'woerter'; woerter: string[] }
  | { t: 'svg'; svg: string; breite?: number; beschriftung?: string }
  | { t: 'kasten'; titel?: string; inhalt: Baustein[] }
  | { t: 'spalten'; links: Baustein[]; rechts: Baustein[] }
  | { t: 'seitenumbruch' };

export interface Aufgabe {
  /** Arbeitsauftrag in Schülersprache, steht oben auf der Folie. */
  auftrag: string;
  /** Ergebnissicherung (überschreibt den Standard der Stundenvorlage). */
  sicherung?: string;
  /** „Schnell fertig?“-Zusatz (überschreibt den Standard). Leerer String = keiner. */
  zusatz?: string;
  inhalt: Baustein[];
}

export interface Ergebnis {
  aufgabe: Aufgabe;
  loesung: Baustein[];
  /** Maschinenlesbare Werte für Tests (z. B. Mathe-Nachrechnung). */
  pruefung?: unknown;
}

export interface Kontext {
  stufe: number;
  /** Zieht Items aus dem Fenster der aktuellen Stunde (Wiederholungsschutz). */
  ziehe<T extends { id: string }>(pool: string, items: readonly T[], anzahl: number, budget?: number): T[];
  /** Zufälliger Vorname aus der Namensliste (ohne Doppelung innerhalb eines Blocks). */
  name(): string;
  /** Länge des Blocks in Minuten. */
  minuten: number;
}

export interface GeneratorMeta {
  id: string;
  fach: FachId;
  stufen: [number, number];
  niveaus: Niveau[];
  dauerMin: number;
  typ: Rolle;
  titel: string;
  /** Höchstzahl an Items, die der Generator pro Stunde aus einem Pool zieht (Standard: 12). */
  budget?: number;
  /** Gewicht bei der Auswahl (Standard 1). */
  gewicht?: number;
}

export interface Generator extends GeneratorMeta {
  generate(rng: Rng, niveau: Niveau, ctx: Kontext): Ergebnis;
}

export interface Block {
  generatorId: string;
  titel: string;
  rolle: Rolle;
  minuten: number;
  aufgabe: Aufgabe;
  loesung: Baustein[];
  sicherung: string;
  zusatz: string;
  pruefung?: unknown;
  /** IDs der gezogenen Items (Pool-Schlüssel + Item-ID). */
  ids: string[];
}

export interface Stunde {
  stufe: number;
  fach: FachId;
  dauer: 45 | 90;
  niveau: Niveau;
  seed: number;
  nummer: number;
  code: string;
  bloecke: Block[];
  hinweis: string;
}
