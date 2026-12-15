import type { Rolle } from '../kern/typen';

export interface Slot {
  rollen: Rolle[];
  minuten: number;
  /** anderes Fach als Quelle, z. B. 'allgemein' für Bewegungspausen */
  fach?: string;
}

export interface Vorlage {
  45: Slot[];
  90: Slot[];
}

const s = (rollen: Rolle[] | Rolle, minuten: number, fach?: string): Slot => ({
  rollen: Array.isArray(rollen) ? rollen : [rollen],
  minuten,
  ...(fach ? { fach } : {}),
});
const bewegung = (min: number) => s('bewegung', min, 'allgemein');

const MATHE: Vorlage = {
  45: [s('einstieg', 5), s('uebung', 15), s('anwendung', 15), s(['knobel', 'spiel'], 10)],
  90: [s('einstieg', 10), s('uebung', 20), s('uebung', 20), s('anwendung', 25), s(['knobel', 'spiel'], 15)],
};
const MATHE_KLEIN: Vorlage = {
  45: [s('einstieg', 5), s('uebung', 15), bewegung(5), s(['anwendung', 'uebung'], 10), s(['knobel', 'spiel'], 10)],
  90: [s('einstieg', 10), s('uebung', 25), bewegung(5), s(['anwendung', 'uebung'], 25), s(['knobel', 'spiel'], 25)],
};

const DEUTSCH: Vorlage = {
  45: [s(['einstieg', 'spiel'], 5), s('uebung', 15), s('lesen', 15), s('schreiben', 10)],
  90: [s(['einstieg', 'spiel'], 10), s('uebung', 20), s('lesen', 25), s('schreiben', 25), s(['uebung', 'spiel'], 10)],
};
const DEUTSCH_KLEIN: Vorlage = {
  45: [s(['einstieg', 'spiel'], 5), s('uebung', 15), bewegung(5), s('lesen', 10), s('schreiben', 10)],
  90: [s(['einstieg', 'spiel'], 10), s('uebung', 20), bewegung(5), s('lesen', 25), s('schreiben', 30)],
};

const SPRACHE: Vorlage = {
  45: [s('einstieg', 10), s('uebung', 15), s(['anwendung', 'spiel'], 10), s('schreiben', 10)],
  90: [s('einstieg', 10), s('uebung', 20), s('lesen', 20), s(['anwendung', 'spiel'], 15), s('schreiben', 25)],
};
const SPRACHE_KLEIN: Vorlage = {
  45: [s('einstieg', 10), s('uebung', 15), bewegung(5), s(['anwendung', 'spiel', 'schreiben'], 15)],
  90: [s('einstieg', 15), s('uebung', 20), bewegung(10), s(['anwendung', 'spiel'], 20), s(['schreiben', 'spiel'], 25)],
};

/** Allgemeine Vorlage für Sachfächer (Phase 2/3 verfeinert sie je Fach). */
const SACH: Vorlage = {
  45: [s(['einstieg', 'spiel'], 10), s('uebung', 15), s(['anwendung', 'lesen'], 15), s(['diskussion', 'knobel', 'schreiben'], 5)],
  90: [
    s(['einstieg', 'spiel'], 10),
    s('uebung', 20),
    s(['anwendung', 'lesen'], 20),
    s(['schreiben', 'anwendung'], 25),
    s(['diskussion', 'knobel', 'spiel'], 15),
  ],
};

/** Sachfächer Kl. 1–2: mit Bewegungspause */
const SACH_KLEIN: Vorlage = {
  45: [s(['einstieg', 'spiel'], 10), s(['uebung', 'spiel'], 10), bewegung(5), s(['anwendung', 'lesen'], 10), s(['schreiben', 'diskussion'], 10)],
  90: [s(['einstieg', 'spiel'], 15), s(['uebung', 'spiel'], 20), bewegung(5), s(['anwendung', 'lesen'], 25), s(['schreiben', 'diskussion'], 25)],
};

/** Kunst: ein großer Zeichenauftrag in der Mitte der Stunde. */
const KUNST: Vorlage = {
  45: [s(['einstieg', 'spiel'], 10), s('anwendung', 25), s(['diskussion', 'schreiben'], 10)],
  90: [s(['einstieg', 'spiel'], 10), s('uebung', 15), s('anwendung', 45), s(['diskussion', 'schreiben'], 20)],
};
const KUNST_KLEIN: Vorlage = {
  45: [s(['einstieg', 'spiel'], 10), bewegung(5), s('anwendung', 20), s(['diskussion', 'schreiben'], 10)],
  90: [s(['einstieg', 'spiel'], 10), s(['uebung', 'spiel'], 15), bewegung(5), s('anwendung', 40), s(['diskussion', 'schreiben'], 20)],
};
/** Sport im Klassenzimmer: Theorie plus eine Bewegungspause. */
const SPORT: Vorlage = {
  45: [s(['einstieg', 'spiel'], 10), bewegung(5), s('uebung', 15), s(['anwendung', 'diskussion'], 15)],
  90: [s(['einstieg', 'spiel'], 10), bewegung(10), s('uebung', 20), s('anwendung', 20), s(['schreiben', 'diskussion'], 30)],
};

export function vorlageFuer(fach: string, stufe: number): Vorlage {
  const klein = stufe <= 2;
  switch (fach) {
    case 'mathe':
      return klein ? MATHE_KLEIN : MATHE;
    case 'deutsch':
      return klein ? DEUTSCH_KLEIN : DEUTSCH;
    case 'englisch':
    case 'franzoesisch':
      return stufe <= 4 ? SPRACHE_KLEIN : SPRACHE;
    case 'kunst_werken':
    case 'bildende_kunst':
      return klein ? KUNST_KLEIN : KUNST;
    case 'sport':
      return SPORT;
    default:
      return klein ? SACH_KLEIN : SACH;
  }
}

export const STANDARD_SICHERUNG: Record<Rolle, string> = {
  einstieg: 'Wir vergleichen gleich gemeinsam.',
  uebung: 'Wir vergleichen am Ende gemeinsam.',
  anwendung: 'Wir vergleichen am Ende gemeinsam.',
  knobel: 'Wer eine Lösung hat, erklärt sie am Ende der Klasse.',
  lesen: 'Wir besprechen die Antworten am Ende.',
  schreiben: 'Gib dein Blatt am Ende ab.',
  bewegung: 'Danach setzen sich alle leise auf ihren Platz.',
  diskussion: 'Am Ende sagt jede Gruppe ihr wichtigstes Ergebnis.',
  spiel: 'Wir vergleichen am Ende gemeinsam.',
};

export const SICHERUNG_KLEIN: Record<Rolle, string> = {
  einstieg: 'Wir schauen es gleich zusammen an.',
  uebung: 'Wir schauen es am Ende zusammen an.',
  anwendung: 'Wir schauen es am Ende zusammen an.',
  knobel: 'Wer es weiß, zeigt es am Ende.',
  lesen: 'Wir sprechen am Ende darüber.',
  schreiben: 'Gib dein Blatt am Ende ab.',
  bewegung: 'Danach setzen sich alle leise hin.',
  diskussion: 'Am Ende erzählen wir.',
  spiel: 'Wir schauen es am Ende zusammen an.',
};

export function standardZusatz(g: { typ: Rolle; fach: string }, stufe: number): string {
  if (stufe <= 2) {
    if (g.typ === 'schreiben' || g.typ === 'lesen') return 'Fertig? Male ein Bild dazu.';
    if (g.typ === 'bewegung') return '';
    return 'Fertig? Denke dir selbst eine Aufgabe aus.';
  }
  switch (g.typ) {
    case 'schreiben':
      return 'Schnell fertig? Lies deinen Text noch einmal langsam und verbessere Fehler.';
    case 'lesen':
      return 'Schnell fertig? Schreibe eine eigene Frage zum Text und tausche sie mit der Person neben dir.';
    case 'bewegung':
    case 'diskussion':
      return '';
    case 'knobel':
      return 'Schnell fertig? Erfinde selbst so ein Rätsel für die Person neben dir.';
    default:
      return g.fach === 'mathe'
        ? 'Schnell fertig? Denke dir zwei eigene Aufgaben aus und tausche mit der Person neben dir.'
        : 'Schnell fertig? Schreibe drei eigene Beispiele dazu und tausche mit der Person neben dir.';
  }
}
