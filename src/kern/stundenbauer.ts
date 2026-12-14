import { formatiereCode } from './code';
import { ziehe as zieheFenster, type PoolZaehler } from './fenster';
import { passendeGeneratoren } from './registry';
import { Rng } from './rng';
import type { Block, Generator, Kontext, Niveau, Rolle, Stunde } from './typen';
import { SICHERUNG_KLEIN, STANDARD_SICHERUNG, standardZusatz, vorlageFuer, type Slot } from '../stundenvorlagen/vorlagen';
import { NAMEN } from './namen';

export interface StundenAnfrage {
  stufe: number;
  fach: string;
  dauer: 45 | 90;
  niveau: Niveau;
  seed: number;
  nummer: number;
}

const ERSATZ_ROLLEN: Rolle[] = ['uebung', 'anwendung', 'einstieg', 'spiel', 'knobel', 'lesen', 'schreiben', 'diskussion'];

/** Führt einen Generator mit eigenem RNG und Fenster-Kontext aus. */
export function fuehreAus(g: Generator, a: StundenAnfrage, minuten: number): Block {
  const niveau: Niveau = a.stufe <= 4 ? 'M' : a.niveau;
  // RNG hängt NICHT von der Dauer ab: 45- und 90-Minuten-Stunde teilen sich die Aufgaben.
  const rng = Rng.aus(a.seed, a.nummer, a.stufe, a.fach, niveau, g.id);
  const zaehler: PoolZaehler = { benutzt: new Map(), ids: [] };
  const budgetStandard = g.budget ?? 12;
  const namenRng = Rng.aus(a.seed, a.nummer, g.id, 'namen');
  const namenListe = namenRng.mische(NAMEN);
  let namenIndex = 0;
  const ctx: Kontext = {
    stufe: a.stufe,
    minuten,
    ziehe: (pool, items, anzahl, budget) =>
      zieheFenster(a.seed, a.nummer, `${g.id}/${pool}`, items, anzahl, budget ?? budgetStandard, zaehler),
    name: () => namenListe[namenIndex++ % namenListe.length]!,
  };
  const erg = g.generate(rng, niveau, ctx);
  const klein = a.stufe <= 2;
  return {
    generatorId: g.id,
    titel: g.titel,
    rolle: g.typ,
    minuten,
    aufgabe: erg.aufgabe,
    loesung: erg.loesung,
    sicherung: erg.aufgabe.sicherung ?? (klein ? SICHERUNG_KLEIN : STANDARD_SICHERUNG)[g.typ],
    zusatz: erg.aufgabe.zusatz ?? standardZusatz(g, a.stufe),
    pruefung: erg.pruefung,
    ids: zaehler.ids,
  };
}

function waehleGenerator(rng: Rng, kandidaten: Generator[], slot: Slot): Generator | undefined {
  if (kandidaten.length === 0) return undefined;
  // Generatoren, deren Richtdauer deutlich über dem Slot liegt, nur notfalls
  const passend = kandidaten.filter((g) => g.dauerMin <= slot.minuten + 10);
  const liste = passend.length ? passend : kandidaten;
  return rng.gewichtet(liste, (g) => g.gewicht ?? 1);
}

export function baueStunde(a: StundenAnfrage): Stunde {
  const niveau: Niveau = a.stufe <= 4 ? 'M' : a.niveau;
  const vorlage = vorlageFuer(a.fach, a.stufe)[a.dauer];
  // Die Blockplanung hängt von Dauer und Niveau ab, die Aufgaben selbst nicht von der Dauer.
  const planRng = Rng.aus(a.seed, a.nummer, a.stufe, a.fach, niveau, a.dauer, 'plan');
  const benutzt = new Set<string>();
  const plan: { g: Generator; minuten: number }[] = [];
  let uebrig = 0;

  for (const slot of vorlage) {
    const fach = slot.fach ?? a.fach;
    let kand = passendeGeneratoren(fach, a.stufe, niveau, slot.rollen).filter((g) => !benutzt.has(g.id));
    if (kand.length === 0 && !slot.fach) {
      kand = passendeGeneratoren(fach, a.stufe, niveau, ERSATZ_ROLLEN).filter((g) => !benutzt.has(g.id));
    }
    const g = waehleGenerator(planRng, kand, slot);
    if (!g) {
      uebrig += slot.minuten;
      continue;
    }
    benutzt.add(g.id);
    plan.push({ g, minuten: slot.minuten });
  }
  // Minuten nicht besetzter Slots auf den längsten Fach-Block verteilen
  if (uebrig > 0 && plan.length > 0) {
    const ziel = plan.filter((p) => p.g.fach === a.fach).sort((x, y) => y.minuten - x.minuten)[0] ?? plan[0]!;
    ziel.minuten += uebrig;
  }

  const bloecke = plan.map((p) => fuehreAus(p.g, { ...a, niveau }, p.minuten));
  return {
    ...a,
    niveau,
    code: formatiereCode({ seed: a.seed, nummer: a.nummer }),
    bloecke,
    hinweis: hinweisText(bloecke),
  };
}

function hinweisText(bloecke: Block[]): string {
  const saetze = [
    `Die Stunde hat ${bloecke.length} Blöcke. Zeigen Sie sie nacheinander (Pfeiltasten) und starten Sie jeweils den Timer (T).`,
    'Lassen Sie die Klasse still arbeiten und blenden Sie am Ende eines Blocks die Lösung ein (L).',
  ];
  if (bloecke.some((b) => b.rolle === 'schreiben')) {
    saetze.push('Die Texte aus dem Schreibblock sammeln Sie am Ende ein und legen sie der Fachlehrkraft ins Fach.');
  } else {
    saetze.push('Wer früher fertig ist, bearbeitet die Zusatzaufgabe unten auf der Folie.');
  }
  return saetze.join(' ');
}
