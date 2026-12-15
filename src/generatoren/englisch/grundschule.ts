/** Englisch Kl. 1–4: mündliche Aufgaben zum Hören, Sprechen und Spielen. */
import aBank from '../../../content/englisch/aktionen.json';
import dBank from '../../../content/englisch/dialoge.json';
import rBank from '../../../content/englisch/raetsel.json';
import wBank from '../../../content/englisch/wahrfalsch.json';
import { items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Niveau } from '../../kern/typen';
import { zahlwort } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];
const RAETSEL = items<{ id: string; saetze: string[]; en: string; de: string }>(rBank);
const AUSSAGEN = items<{ id: string; satz: string; wahr: boolean; de: string }>(wBank);
const AKTIONEN = items<{ id: string; en: string; de: string }>(aBank);
const DIALOGE = items<{ id: string; titel: string; zeilen: string[]; de: string }>(dBank);

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.raetsel',
  fach: 'englisch',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'anwendung',
  titel: 'What am I?',
  budget: 4,
  generate(_rng, _n, ctx) {
    const r = ctx.ziehe('alle', RAETSEL, 4, 4);
    const klein = ctx.stufe <= 2;
    return {
      aufgabe: {
        auftrag: klein
          ? 'Hör gut zu! Die Lehrkraft liest jedes Rätsel zweimal vor. Male, was es ist.'
          : 'Lies die Rätsel. Was ist es? Schreibe das englische Wort in dein Heft.',
        sicherung: 'Wir lesen jedes Rätsel noch einmal und sagen die Lösung auf Englisch.',
        zusatz: klein ? 'Fertig? Male noch ein Tier und sage seinen Namen auf Englisch.' : 'Schnell fertig? Schreibe ein eigenes Rätsel: I am … I can …',
        inhalt: [{ t: 'liste', nummeriert: true, items: r.map((x) => x.saetze.join(' ')) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: r.map((x) => `**${x.en}** – ${x.de}`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.wahrfalsch',
  fach: 'englisch',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Yes or no?',
  budget: 6,
  generate(_rng, _n, ctx) {
    const s = ctx.ziehe('alle', AUSSAGEN, 6, 6);
    const klein = ctx.stufe <= 2;
    return {
      aufgabe: {
        auftrag: klein
          ? 'Die Lehrkraft liest jeden Satz vor. Stimmt er? Steh auf und rufe „Yes!“ Stimmt er nicht? Bleib sitzen und rufe „No!“'
          : 'Stimmt der Satz? Schreibe Yes oder No in dein Heft. Schreibe die falschen Sätze richtig auf.',
        sicherung: klein ? 'Alle sprechen die richtigen Sätze zusammen nach.' : 'Wir vergleichen am Ende gemeinsam.',
        zusatz: klein ? '' : 'Schnell fertig? Schreibe zwei eigene Sätze. Die Person neben dir sagt Yes oder No.',
        inhalt: [{ t: 'liste', nummeriert: true, items: s.map((x) => x.satz) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: s.map((x) => `**${x.wahr ? 'Yes' : 'No'}** – ${x.de}`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.pantomime',
  fach: 'englisch',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'spiel',
  titel: 'Act it out',
  budget: 6,
  generate(_rng, _n, ctx) {
    const a = ctx.ziehe('alle', AKTIONEN, 6, 6);
    return {
      aufgabe: {
        auftrag: 'Sprecht die Wörter zusammen. Dann spielt ein Kind eines davon ohne Worte vor. Die anderen raten auf Englisch.',
        sicherung: 'Zum Schluss machen alle jede Bewegung einmal und sprechen dazu.',
        zusatz: '',
        inhalt: [{ t: 'liste', spalten: 2, nummeriert: false, items: a.map((x) => x.en) }],
      },
      loesung: [{ t: 'liste', spalten: 2, nummeriert: false, items: a.map((x) => `**${x.en}** – ${x.de}`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.minidialog',
  fach: 'englisch',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'anwendung',
  titel: 'Mini dialogue',
  budget: 1,
  generate(_rng, _n, ctx) {
    const [d] = ctx.ziehe('alle', DIALOGE, 1, 1);
    return {
      aufgabe: {
        auftrag: 'Die Lehrkraft liest vor, alle sprechen nach. Übt dann zu zweit: Ein Kind ist A, ein Kind ist B. Danach tauscht ihr.',
        sicherung: 'Einige Paare spielen ihr Gespräch vor.',
        zusatz: 'Fertig? Sprecht das Gespräch noch einmal: ganz leise, ganz laut oder wie ein Roboter.',
        inhalt: [
          { t: 'text', text: `**${d!.titel}**` },
          { t: 'liste', nummeriert: false, items: d!.zeilen.map((z, i) => `**${i % 2 === 0 ? 'A' : 'B'}:** ${z}`) },
        ],
      },
      loesung: [{ t: 'text', text: `**Darum geht es:** ${d!.de}. Bei … setzen die Kinder eigene Wörter ein.` }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.rechnen',
  fach: 'englisch',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Maths in English',
  generate(rng, _n, ctx) {
    const klein = ctx.stufe <= 2;
    const max = [10, 20, 50, 100][ctx.stufe - 1]!;
    const gesehen = new Set<string>();
    const r: { a: number; b: number; plus: boolean; erg: number }[] = [];
    while (r.length < 6) {
      const plus = rng.chance(0.5);
      const a = plus ? rng.int(1, max - 1) : rng.int(2, max);
      const b = plus ? rng.int(1, max - a) : rng.int(1, a - 1);
      const key = `${a}${plus}${b}`;
      if (gesehen.has(key)) continue;
      gesehen.add(key);
      r.push({ a, b, plus, erg: plus ? a + b : a - b });
    }
    const wort = (x: (typeof r)[number]) => `${zahlwort(x.a)} ${x.plus ? 'plus' : 'minus'} ${zahlwort(x.b)}`;
    return {
      aufgabe: {
        auftrag: klein
          ? 'Rechne und sprich auf Englisch! Beispiel: 2 + 1 = 3 heißt „Two plus one is three.“'
          : 'Rechne. Schreibe das Ergebnis als englisches Wort in dein Heft.',
        sicherung: 'Wir lesen die Aufgaben zusammen auf Englisch vor.',
        inhalt: [{ t: 'liste', nummeriert: true, spalten: klein ? 2 : 1, items: r.map((x) => (klein ? `${x.a} ${x.plus ? '+' : '−'} ${x.b} = ___` : `${wort(x)} is ___`)) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: r.map((x) => `${x.a} ${x.plus ? '+' : '−'} ${x.b} = ${x.erg}: ${wort(x)} is **${zahlwort(x.erg)}**`) }],
      pruefung: r.map((x) => ({ art: 'term', term: `${x.a}${x.plus ? '+' : '-'}${x.b}`, erg: x.erg })),
    };
  },
});
