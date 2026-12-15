/** Französisch: Lesen, Sprechen, Satzbau, Verneinung, Uhrzeit. */
import ltBank from '../../../content/franzoesisch/lesetexte.json';
import rpBank from '../../../content/franzoesisch/rollenspiele.json';
import sbBank from '../../../content/franzoesisch/satzbau.json';
import sfBank from '../../../content/franzoesisch/sprechfragen.json';
import vokabelBank from '../../../content/franzoesisch/vokabeln.json';
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Baustein, Niveau } from '../../kern/typen';
import { aufSeiten, mitNamen, zweiNamen } from '../deutsch/_hilfen';
import { konjugiere, PRONOMEN, uhrzeitFr, verneine, type Verneinung } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

// ---------------------------------------------------------------------------
interface Lesetext {
  id: string;
  titel: string;
  stufen: number[];
  text: string[];
  fragen: { frage: string; antwort: string }[];
  vokabeln: string[];
}
const TEXTE = items<Lesetext>(ltBank);

registriere({
  id: 'franzoesisch.lesen',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'lesen',
  titel: 'Lesen und verstehen',
  budget: 1,
  generate(_rng, niveau, ctx) {
    const [t] = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(TEXTE, ctx.stufe), 1, 1);
    const [n1, n2] = zweiNamen(ctx);
    const fragen = t!.fragen.map((f) => ({ frage: mitNamen(f.frage, n1, n2), antwort: mitNamen(f.antwort, n1, n2) }));
    const auswahl = niveau === 'G' ? fragen.slice(0, -1) : fragen;
    const vokabeln: Baustein = { t: 'kasten', titel: 'Worthilfen', inhalt: [{ t: 'text', text: t!.vokabeln.join(' · ') }] };
    const inhalt: Baustein[] = [{ t: 'text', text: `**${t!.titel}**` }];
    aufSeiten(t!.text.map((a) => mitNamen(a, n1, n2)), 70).forEach((s, i) => {
      if (i > 0) inhalt.push({ t: 'seitenumbruch' });
      for (const a of s) inhalt.push({ t: 'text', text: a });
    });
    inhalt.push({ t: 'seitenumbruch' }, vokabeln, { t: 'liste', nummeriert: true, items: auswahl.map((f) => f.frage) });
    return {
      aufgabe: {
        auftrag:
          ctx.stufe <= 7
            ? 'Lies den Text zweimal. Beantworte dann die Fragen auf Deutsch in deinem Heft. Schreibe das passende französische Wort dazu.'
            : 'Lies den Text zweimal. Beantworte dann die Fragen auf Französisch in deinem Heft.',
        inhalt,
      },
      loesung: [{ t: 'liste', nummeriert: true, items: auswahl.map((f) => f.antwort) }],
    };
  },
});

// ---------------------------------------------------------------------------
const FRAGEN = items<{ id: string; frage: string; de: string; stufen: number[] }>(sfBank);

registriere({
  id: 'franzoesisch.sprechen',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Fragen und antworten',
  budget: 4,
  generate(_rng, niveau, ctx) {
    const f = ctx.ziehe('alle', fuerStufe(FRAGEN, ctx.stufe), 4, 4);
    return {
      aufgabe: {
        auftrag: 'Stellt euch zu zweit die Fragen auf Französisch und antwortet in ganzen Sätzen. Dann wechselt ihr.',
        sicherung: 'Einige stellen ihre Antworten auf Französisch vor.',
        zusatz: '',
        inhalt: [{ t: 'liste', nummeriert: true, items: f.map((x) => (niveau === 'G' ? `${x.frage} (${x.de})` : x.frage)) }],
      },
      loesung: [
        { t: 'liste', nummeriert: true, items: f.map((x) => `${x.frage} – ${x.de}`) },
        { t: 'text', text: 'Die Antworten sind individuell.' },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
const ROLLEN = items<{ id: string; situation: string; rollen: string[]; redemittel: string[]; stufen: number[] }>(rpBank);

registriere({
  id: 'franzoesisch.dialog',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'anwendung',
  titel: 'Dialog spielen',
  budget: 1,
  generate(_rng, niveau, ctx) {
    const [r] = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(ROLLEN, ctx.stufe), 1, 1);
    const saetze = niveau === 'G' ? 4 : niveau === 'M' ? 6 : 8;
    return {
      aufgabe: {
        auftrag: `Schreibt zu zweit einen Dialog mit mindestens ${saetze} Sätzen auf Französisch. Übt ihn und tauscht dann die Rollen.`,
        sicherung: 'Zwei oder drei Paare spielen ihren Dialog vor.',
        zusatz: 'Schnell fertig? Baut eine Überraschung in euren Dialog ein.',
        inhalt: [
          { t: 'text', text: `**${r!.situation}**` },
          { t: 'text', text: `Rollen: ${r!.rollen.join(' · ')}` },
          { t: 'kasten', titel: 'Das hilft euch', inhalt: [{ t: 'liste', nummeriert: false, items: r!.redemittel }] },
        ],
      },
      loesung: [{ t: 'text', text: 'Individuelle Dialoge. Achtet auf eine höfliche Begrüßung, ganze Sätze und deutliche Aussprache.' }],
    };
  },
});

// ---------------------------------------------------------------------------
const SAETZE = items<{ id: string; fr: string; de: string; stufen: number[] }>(sbBank);

registriere({
  id: 'franzoesisch.satzbau',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Sätze bauen',
  budget: 6,
  generate(rng, niveau, ctx) {
    const s = ctx.ziehe('alle', fuerStufe(SAETZE, ctx.stufe), niveau === 'G' ? 5 : 6, 6);
    const gemischt = s.map((x) => {
      const teile = x.fr.replace(/ ?[.?!]$/, '').split(' ');
      let m = teile;
      for (let i = 0; i < 10 && m.join(' ') === teile.join(' '); i++) m = rng.mische(teile);
      return `${m.join(' / ')}  (${x.fr.slice(-1)})`;
    });
    return {
      aufgabe: {
        auftrag:
          niveau === 'E'
            ? 'Bringe die Wörter in die richtige Reihenfolge. Übersetze die Sätze dann ins Deutsche.'
            : 'Bringe die Wörter in die richtige Reihenfolge. Das großgeschriebene Wort steht am Anfang.',
        inhalt: [{ t: 'liste', nummeriert: true, items: s.map((x, i) => (niveau === 'G' ? `${gemischt[i]} – ${x.de}` : gemischt[i]!)) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: s.map((x) => `**${x.fr}** – ${x.de}`) }],
    };
  },
});

// ---------------------------------------------------------------------------
/** Verb + Ergänzung; nur Ergänzungen, die sich bei der Verneinung nicht ändern (kein un/une/des/du). */
const ERGAENZUNGEN: [string, string][] = [
  ['parler', 'allemand'],
  ['jouer', 'au foot'],
  ['regarder', 'la télé'],
  ['écouter', 'la musique'],
  ['aimer', 'le fromage'],
  ['habiter', 'à Paris'],
  ['danser', 'bien'],
  ['travailler', 'le samedi'],
  ['chercher', 'le chat'],
  ['rester', 'à la maison'],
  ['préparer', 'le repas'],
  ['visiter', 'le musée'],
  ['aller', 'au cinéma'],
  ['être', 'à la piscine'],
  ['faire', 'la cuisine'],
  ['porter', 'le sac'],
];
const HINWEIS: Record<Verneinung, string> = { pas: 'nicht', plus: 'nicht mehr', jamais: 'nie' };

registriere({
  id: 'franzoesisch.verneinung',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Verneinung',
  generate(rng, niveau) {
    const auswahl = rng.stichprobe(ERGAENZUNGEN, niveau === 'G' ? 5 : 7);
    const r = auswahl.map(([verb, rest]) => {
      const p = rng.waehle(PRONOMEN);
      const art: Verneinung = niveau === 'G' ? 'pas' : rng.waehle(niveau === 'M' ? (['pas', 'pas', 'jamais'] as const) : (['pas', 'plus', 'jamais'] as const));
      const gross = (x: string) => x[0]!.toUpperCase() + x.slice(1);
      return { art, ja: gross(`${konjugiere(verb, p)} ${rest}.`), nein: gross(`${verneine(verb, p, art)} ${rest}.`) };
    });
    return {
      aufgabe: {
        auftrag: niveau === 'G' ? 'Verneine die Sätze mit ne … pas. Schreibe sie in dein Heft.' : 'Verneine die Sätze. In Klammern steht, welche Verneinung du brauchst.',
        inhalt: [
          {
            t: 'text',
            text: `**Regel:** ne + Verb + ${niveau === 'G' ? 'pas' : niveau === 'M' ? 'pas / jamais (nie)' : 'pas / plus (nicht mehr) / jamais (nie)'}. Vor Vokal und stummem h: n’`,
          },
          { t: 'liste', nummeriert: true, items: r.map((x) => (niveau === 'G' ? x.ja : `${x.ja} (${HINWEIS[x.art]})`)) },
        ],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: r.map((x) => `**${x.nein}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'franzoesisch.uhrzeit',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'anwendung',
  titel: 'Quelle heure est-il ?',
  generate(rng, niveau) {
    const minuten = niveau === 'G' ? [0, 15, 30, 45] : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
    const zeiten = new Map<string, string>();
    while (zeiten.size < (niveau === 'G' ? 5 : 6)) {
      const h = rng.int(1, 10);
      const m = rng.waehle(minuten);
      zeiten.set(`${h}:${String(m).padStart(2, '0')}`, uhrzeitFr(h, m));
    }
    const z = [...zeiten];
    const zurZahl = (i: number) => niveau !== 'G' && i % 3 === 2;
    return {
      aufgabe: {
        auftrag: niveau === 'G' ? 'Wie spät ist es? Schreibe die Uhrzeiten auf Französisch.' : 'Wie spät ist es? Schreibe die Uhrzeiten als französischen Satz oder in Ziffern.',
        zusatz: 'Schnell fertig? Schreibe auf Französisch, um wie viel Uhr du aufstehst und wann die Schule beginnt.',
        inhalt: [
          { t: 'text', text: '**Hilfe:** et quart = Viertel nach · et demie = halb · moins le quart = Viertel vor' },
          { t: 'liste', nummeriert: true, items: z.map(([k, w], i) => (zurZahl(i) ? `${w.slice(0, -1)} = ___` : `${k} = ___`)) },
        ],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: z.map(([k, w], i) => (zurZahl(i) ? `${w.slice(0, -1)} = **${k}**` : `${k} = **${w}**`)) }],
    };
  },
});

// ---------------------------------------------------------------------------
const WOERTER = items<{ id: string; fr: string; de: string; stufen: number[] }>(vokabelBank).filter((x) => /^\p{Ll}{4,11}$/u.test(x.fr));

registriere({
  id: 'franzoesisch.wortsalat',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'spiel',
  titel: 'Buchstabensalat',
  budget: 8,
  generate(rng, _n, ctx) {
    const w = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(WOERTER, ctx.stufe), 8, 8);
    const salat = w.map((x) => {
      let s = x.fr;
      for (let i = 0; i < 10 && s === x.fr; i++) s = rng.mische([...x.fr]).join('');
      return s.toLocaleUpperCase('fr');
    });
    return {
      aufgabe: {
        auftrag: 'Die Buchstaben sind durcheinander. Welches französische Wort ist es? Achte auf die Akzente.',
        inhalt: [{ t: 'liste', nummeriert: true, spalten: 2, items: w.map((x, i) => `${salat[i]}  (${x.de})`) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, spalten: 2, items: w.map((x, i) => `${salat[i]} → **${x.fr}**`) }],
    };
  },
});
