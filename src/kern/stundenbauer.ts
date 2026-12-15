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
  const plan: Generator[] = [];

  for (const slot of vorlage) {
    const fach = slot.fach ?? a.fach;
    let kand = passendeGeneratoren(fach, a.stufe, niveau, slot.rollen).filter((g) => !benutzt.has(g.id));
    if (kand.length === 0 && !slot.fach) {
      kand = passendeGeneratoren(fach, a.stufe, niveau, ERSATZ_ROLLEN).filter((g) => !benutzt.has(g.id));
    }
    const g = waehleGenerator(planRng, kand, slot);
    if (!g) continue;
    benutzt.add(g.id);
    plan.push(g);
  }

  // Reicht die realistische Arbeitszeit der Aufgaben nicht für die Stunde,
  // kommen weitere Fachaufgaben vor den Abschlussblock. Die Bewegungspause zählt nur
  // mit ihrer Richtdauer, denn verteileMinuten dehnt ausschließlich Fachblöcke.
  const maxBloecke = a.dauer === 45 ? 5 : 8;
  while (plan.length < maxBloecke && summe(plan.map((g) => (g.fach === a.fach ? hoechstens(g) : richtdauer(g)))) < a.dauer) {
    const frei = a.dauer - summe(plan.map(richtdauer));
    const kand = passendeGeneratoren(a.fach, a.stufe, niveau, ERSATZ_ROLLEN).filter(
      (g) => !benutzt.has(g.id) && richtdauer(g) <= frei,
    );
    if (kand.length === 0) break;
    const g = rngGewichtet(planRng, kand);
    benutzt.add(g.id);
    plan.splice(Math.max(1, plan.length - 1), 0, g);
  }

  const minuten = verteileMinuten(plan, a.dauer, a.fach);
  const bloecke = plan.map((g, i) => fuehreAus(g, { ...a, niveau }, minuten[i]!));
  return {
    ...a,
    niveau,
    code: formatiereCode({ seed: a.seed, nummer: a.nummer }),
    bloecke,
    hinweis: hinweisText(bloecke),
  };
}

const summe = (xs: number[]) => xs.reduce((x, y) => x + y, 0);
const rngGewichtet = (rng: Rng, liste: Generator[]) => rng.gewichtet(liste, (g) => g.gewicht ?? 1);

/** Richtdauer der Aufgabe (mind. 5 min, in 5er-Schritten). */
const richtdauer = (g: Generator) => Math.max(5, Math.round(g.dauerMin / 5) * 5);
/** Kein Timer soll mehr als 5 Minuten über der Richtdauer laufen. */
export const hoechstens = (g: Generator) => richtdauer(g) + 5;

/**
 * Verteilt die Stundendauer in 5-Minuten-Schritten auf die Blöcke: jeder Block
 * bekommt seine Richtdauer, Restzeit geht reihum an Blöcke unter ihrer Obergrenze.
 * Nur wenn das Fach nicht genug Aufgaben hat, wird darüber hinaus gedehnt.
 */
export function verteileMinuten(plan: Generator[], dauer: number, fach: string): number[] {
  const m = plan.map(richtdauer);
  const grenze = plan.map(hoechstens);
  let rest = dauer - summe(m);
  // zu viel: längste Blöcke kürzen
  while (rest < 0) {
    const i = m.indexOf(Math.max(...m));
    if (m[i]! <= 5) break;
    m[i]! -= 5;
    rest += 5;
  }
  const dehnbar = plan.map((_, i) => i).filter((i) => plan[i]!.fach === fach);
  const reihum = (darfUeber: boolean) => {
    let verteilt = true;
    while (rest > 0 && verteilt) {
      verteilt = false;
      // längere Aufgaben zuerst: dort fällt zusätzliche Zeit am wenigsten auf
      for (const i of [...dehnbar].sort((x, y) => plan[y]!.dauerMin - plan[x]!.dauerMin || x - y)) {
        if (rest <= 0) break;
        if (!darfUeber && m[i]! >= grenze[i]!) continue;
        m[i]! += 5;
        rest -= 5;
        verteilt = true;
      }
    }
  };
  reihum(false);
  reihum(true);
  if (rest > 0 && m.length) m[0]! += rest; // nur ohne Fachblöcke denkbar
  return m;
}

function hinweisText(bloecke: Block[]): string {
  const saetze = [
    `Die Stunde hat ${bloecke.length} Blöcke. Starten Sie den Timer (T): Ist die Zeit um, erscheint 30 Sekunden lang die Lösung, dann geht es mit laufendem Timer zum nächsten Block.`,
    'Pfeiltasten, L oder T unterbrechen den Ablauf jederzeit.',
  ];
  if (bloecke.some((b) => b.rolle === 'schreiben')) {
    saetze.push('Die Texte aus dem Schreibblock sammeln Sie am Ende ein und legen sie der Fachlehrkraft ins Fach.');
  } else {
    saetze.push('Wer früher fertig ist, bearbeitet die Zusatzaufgabe unten auf der Folie.');
  }
  return saetze.join(' ');
}
