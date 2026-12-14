import { zufallsSeed, type Code } from './code';
import { lies, schreibe } from './speicher';

/** Innerhalb dieser Zeit zeigt ein erneuter Aufruf dieselbe Stunde (z. B. nach Neuladen). */
export const GLEICHE_STUNDE_MS = 60 * 60 * 1000;
const MAX_VERLAUF = 8;

interface KlassenEintrag {
  seed: number;
  naechste: number;
  zuletzt?: { nummer: number; zeit: number };
  /** IDs der letzten Stunden (neueste zuerst) */
  ids: string[][];
}

interface OhneKlasse {
  seed: number;
  nummer: number;
  zeit: number;
}

export function normKlasse(k: string): string {
  return k.trim().toLowerCase().replace(/\s+/g, '').slice(0, 8);
}

function schluessel(stufe: number, fach: string, klasse: string): string {
  return `klasse:${stufe}:${normKlasse(klasse)}:${fach}`;
}

/**
 * Wählt den Code für die nächste Stunde.
 * @param ids Funktion, die für einen Code die verwendeten Item-IDs liefert (baut die Stunde).
 * @param neu true = ausdrücklich neue Stunde (Taste N)
 */
export function naechsterCode(
  stufe: number,
  fach: string,
  klasse: string,
  neu: boolean,
  ids: (c: Code) => string[],
  jetzt: number = Date.now(),
): Code {
  if (!normKlasse(klasse)) {
    const key = `ohne:${stufe}:${fach}`;
    const alt = lies<OhneKlasse>(key, 'session');
    if (!neu && alt && jetzt - alt.zeit < GLEICHE_STUNDE_MS) return { seed: alt.seed, nummer: alt.nummer };
    const c = { seed: zufallsSeed(), nummer: 0 };
    schreibe(key, { ...c, zeit: jetzt } satisfies OhneKlasse, 'session');
    return c;
  }

  const key = schluessel(stufe, fach, klasse);
  const e: KlassenEintrag = lies<KlassenEintrag>(key) ?? { seed: zufallsSeed(), naechste: 0, ids: [] };
  if (!neu && e.zuletzt && jetzt - e.zuletzt.zeit < GLEICHE_STUNDE_MS) {
    return { seed: e.seed, nummer: e.zuletzt.nummer };
  }
  // Kandidaten ab der nächsten Nummer; bei Überschneidung mit dem Verlauf (z. B. nach einem
  // Inhalts-Update) weiterspringen. Der gewählte Code bleibt reproduzierbar.
  const frueher = new Set(e.ids.flat());
  let beste = e.naechste;
  let besteUeberschneidung = Infinity;
  for (let n = e.naechste; n < e.naechste + 6; n++) {
    const ue = frueher.size ? ids({ seed: e.seed, nummer: n }).filter((i) => frueher.has(i)).length : 0;
    if (ue < besteUeberschneidung) {
      beste = n;
      besteUeberschneidung = ue;
    }
    if (ue === 0) break;
  }
  const benutzt = ids({ seed: e.seed, nummer: beste });
  const neuerEintrag: KlassenEintrag = {
    seed: e.seed,
    naechste: beste + 1,
    zuletzt: { nummer: beste, zeit: jetzt },
    ids: [benutzt, ...e.ids].slice(0, MAX_VERLAUF),
  };
  schreibe(key, neuerEintrag);
  return { seed: e.seed, nummer: beste };
}

export function letzteKlasse(): string {
  return lies<string>('letzteKlasse', 'session') ?? '';
}
export function merkeKlasse(k: string): void {
  schreibe('letzteKlasse', normKlasse(k), 'session');
}
