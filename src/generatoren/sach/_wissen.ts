/**
 * Gemeinsame Generatoren für alle Sach- und Nebenfächer.
 *
 * Jedes Fach hat eine Wissensbank (content/<fach>/wissen.json) mit Items verschiedener Typen.
 * `registriereWissen()` legt daraus pro Fach bis zu acht Generatoren an – jeweils nur für die
 * Klassenstufen, für die genug Material für fünf Stunden ohne Wiederholung vorhanden ist.
 */
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Rng } from '../../kern/rng';
import type { Baustein, Kontext, Niveau, Rolle } from '../../kern/typen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

interface Basis {
  id: string;
  stufen: [number, number];
  thema?: string;
}
export interface Begriff extends Basis {
  typ: 'begriff';
  begriff: string;
  erklaerung: string;
}
export interface Quiz extends Basis {
  typ: 'quiz';
  frage: string;
  antwort: string;
  /** falsche Antwortmöglichkeiten; fehlen sie, ist es eine offene Frage */
  falsch?: string[];
}
export interface Aussage extends Basis {
  typ: 'rf';
  aussage: string;
  wahr: boolean;
  /** Begründung bzw. richtige Fassung */
  begruendung: string;
}
export interface Luecke extends Basis {
  typ: 'luecke';
  titel: string;
  /** Text mit [Lückenwörtern] */
  text: string;
}
export interface Ordnen extends Basis {
  typ: 'ordnen';
  titel: string;
  auftrag?: string;
  /** in richtiger Reihenfolge */
  schritte: string[];
}
export interface Sortieren extends Basis {
  typ: 'sortieren';
  titel: string;
  gruppen: { name: string; items: string[] }[];
}
export interface Thema extends Basis {
  typ: 'thema';
  titel: string;
  stichworte: string[];
}
export interface Diskussion extends Basis {
  typ: 'diskussion';
  frage: string;
  impulse: string[];
}
export type WissensItem = Begriff | Quiz | Aussage | Luecke | Ordnen | Sortieren | Thema | Diskussion;

/** Stunden, für die eine Klasse ohne Wiederholung versorgt sein muss. */
const STUNDEN = 5;

interface Typdef<T extends WissensItem> {
  typ: T['typ'];
  rolle: Rolle;
  titel: string;
  dauerMin: number;
  /** Items pro Stunde (Standard, Basisniveau) */
  anzahl: (stufe: number, niveau: Niveau) => number;
  budget: (stufe: number) => number;
  /** Mindestens so viele Items je Stunde, sonst lohnt sich der Generator nicht */
  minimum: number;
  baue: (x: T[], rng: Rng, niveau: Niveau, ctx: Kontext, fach: FachInfo) => { auftrag: string; inhalt: Baustein[]; loesung: Baustein[]; sicherung?: string; zusatz?: string };
}

interface FachInfo {
  id: string;
  name: string;
  /** Diskussionen und Methodenkarten in der Ich-/Wir-Form (für Kl. 1–2 einfacher) */
}

const klein = (ctx: Kontext) => ctx.stufe <= 2;
const BUCHSTABEN = 'ABCDEFGH';

const TYPEN: Typdef<WissensItem>[] = [
  {
    typ: 'begriff',
    rolle: 'einstieg',
    titel: 'Begriffe zuordnen',
    dauerMin: 10,
    anzahl: (st) => (st <= 2 ? 4 : 5),
    budget: (st) => (st <= 2 ? 4 : 5),
    minimum: 4,
    baue: (x, rng, _n, ctx) => {
      const b = x as Begriff[];
      return {
        auftrag: klein(ctx)
          ? 'Was passt zusammen? Die Lehrkraft liest vor. Zeigt mit den Fingern: 1, 2, 3 oder 4 – und welcher Buchstabe?'
          : 'Was passt zusammen? Ordne jedem Begriff die richtige Erklärung zu. Schreibe so: 1 C, 2 A …',
        inhalt: [{ t: 'zuordnen', links: b.map((y) => y.begriff), rechts: rng.mische(b.map((y) => y.erklaerung)) }],
        loesung: [{ t: 'liste', nummeriert: false, items: b.map((y) => `**${y.begriff}** – ${y.erklaerung}`) }],
      };
    },
  },
  {
    typ: 'quiz',
    rolle: 'spiel',
    titel: 'Quiz-Runde',
    dauerMin: 10,
    anzahl: () => 5,
    budget: () => 5,
    minimum: 4,
    baue: (x, rng, _n, ctx) => {
      const q = x as Quiz[];
      const fragen = q.map((y) => {
        if (!y.falsch?.length) return { text: y.frage, loesung: y.antwort };
        const opt = rng.mische([y.antwort, ...y.falsch]);
        const richtig = opt.indexOf(y.antwort);
        return {
          text: `${y.frage}  ${opt.map((o, i) => `**${BUCHSTABEN[i]}** ${o}`).join('   ')}`,
          loesung: `**${BUCHSTABEN[richtig]}** – ${y.antwort}`,
        };
      });
      return {
        auftrag: klein(ctx)
          ? 'Quiz! Die Lehrkraft liest jede Frage vor. Wer die Antwort weiß, zeigt auf.'
          : 'Quiz-Runde: Bildet Teams zu viert. Schreibt zu jeder Frage eure Antwort auf. Jede richtige Antwort gibt einen Punkt.',
        sicherung: klein(ctx) ? 'Wir schauen die Antworten zusammen an.' : 'Am Ende werden die Punkte gezählt. Welches Team gewinnt?',
        zusatz: klein(ctx) ? 'Fertig? Denke dir selbst eine Quizfrage aus.' : 'Schnell fertig? Schreibt eine eigene Quizfrage für die anderen Teams.',
        // Kl. 1–2 (große Schrift): drei Fragen pro Seite, durchgehend nummeriert
        inhalt: klein(ctx)
          ? [
              { t: 'liste', nummeriert: false, items: fragen.slice(0, 3).map((f, i) => `**${i + 1}.** ${f.text}`) },
              { t: 'seitenumbruch' },
              { t: 'liste', nummeriert: false, items: fragen.slice(3).map((f, i) => `**${i + 4}.** ${f.text}`) },
            ]
          : [{ t: 'liste', nummeriert: true, items: fragen.map((f) => f.text) }],
        loesung: [{ t: 'liste', nummeriert: true, items: fragen.map((f) => f.loesung) }],
      };
    },
  },
  {
    typ: 'rf',
    rolle: 'uebung',
    titel: 'Richtig oder falsch?',
    dauerMin: 10,
    anzahl: (st, n) => (st <= 2 || n === 'G' ? 4 : 5),
    budget: (st) => (st <= 2 ? 4 : 5),
    minimum: 4,
    baue: (x, _rng, niveau, ctx) => {
      const a = x as Aussage[];
      return {
        auftrag: klein(ctx)
          ? 'Stimmt das? Die Lehrkraft liest vor. Daumen hoch = richtig, Daumen runter = falsch.'
          : niveau === 'G'
            ? 'Richtig oder falsch? Schreibe R oder F. Schreibe die falschen Sätze richtig auf.'
            : 'Richtig oder falsch? Schreibe R oder F und begründe jede Antwort in einem Satz.',
        inhalt: [{ t: 'liste', nummeriert: true, items: a.map((y) => y.aussage) }],
        loesung: [{ t: 'liste', nummeriert: true, items: a.map((y) => `**${y.wahr ? 'R' : 'F'}** – ${y.begruendung}`) }],
      };
    },
  },
  {
    typ: 'luecke',
    rolle: 'uebung',
    titel: 'Lückentext',
    dauerMin: 10,
    anzahl: () => 1,
    budget: () => 1,
    minimum: 1,
    baue: (x, rng, niveau, ctx) => {
      const l = (x as Luecke[])[0]!;
      const woerter: string[] = [];
      const luecken = l.text.replace(/\[([^\]]+)\]/g, (_m, w: string) => {
        woerter.push(w);
        return '___';
      });
      const mitHilfe = niveau !== 'E' || ctx.stufe <= 4;
      return {
        auftrag: mitHilfe
          ? 'Schreibe den Text ab und setze die passenden Wörter ein. Die Wörter stehen unten.'
          : 'Schreibe den Text ab und setze die fehlenden Fachbegriffe ein.',
        inhalt: [
          { t: 'text', text: `**${l.titel}**` },
          { t: 'text', text: luecken },
          ...(mitHilfe ? [{ t: 'woerter', woerter: rng.mische([...new Set(woerter)]) } as Baustein] : []),
        ],
        loesung: [{ t: 'text', text: l.text.replace(/\[([^\]]+)\]/g, '**$1**') }],
      };
    },
  },
  {
    typ: 'ordnen',
    rolle: 'anwendung',
    titel: 'In die richtige Reihenfolge',
    dauerMin: 10,
    anzahl: () => 1,
    budget: () => 1,
    minimum: 1,
    baue: (x, rng, _n, ctx) => {
      const o = (x as Ordnen[])[0]!;
      let gemischt = rng.mische(o.schritte);
      for (let i = 0; i < 5 && gemischt.every((s, j) => s === o.schritte[j]); i++) gemischt = rng.mische(o.schritte);
      return {
        auftrag: o.auftrag ?? (klein(ctx) ? 'Was kommt zuerst? Bringt die Bilder im Kopf in die richtige Reihenfolge.' : 'Bringe die Karten in die richtige Reihenfolge. Schreibe die Buchstaben in der richtigen Reihenfolge auf.'),
        inhalt: [
          { t: 'text', text: `**${o.titel}**` },
          { t: 'liste', nummeriert: false, items: gemischt.map((s, i) => `**${BUCHSTABEN[i]}** ${s}`) },
        ],
        loesung: [
          { t: 'text', text: `**${o.schritte.map((s) => BUCHSTABEN[gemischt.indexOf(s)]).join(' – ')}**` },
          { t: 'liste', nummeriert: true, items: o.schritte },
        ],
      };
    },
  },
  {
    typ: 'sortieren',
    rolle: 'anwendung',
    titel: 'Sortieren',
    dauerMin: 10,
    anzahl: () => 1,
    budget: () => 1,
    minimum: 1,
    baue: (x, rng, _n, ctx) => {
      const s = (x as Sortieren[])[0]!;
      const alle = rng.mische(s.gruppen.flatMap((g) => g.items));
      return {
        auftrag: klein(ctx)
          ? `${s.titel}: Wohin gehört das? Zeichnet ${s.gruppen.length} Kreise ins Heft und malt oder schreibt die Wörter hinein.`
          : `${s.titel}: Lege eine Tabelle mit ${s.gruppen.length} Spalten an und sortiere die Begriffe ein.`,
        inhalt: [
          { t: 'text', text: `Spalten: ${s.gruppen.map((g) => `**${g.name}**`).join(' · ')}` },
          { t: 'woerter', woerter: alle },
        ],
        loesung: [{ t: 'tabelle', kopf: s.gruppen.map((g) => g.name), zeilen: [s.gruppen.map((g) => g.items.join(', '))] }],
      };
    },
  },
  {
    typ: 'thema',
    rolle: 'schreiben',
    titel: 'Methodenkarte',
    dauerMin: 10,
    anzahl: () => 1,
    budget: () => 1,
    minimum: 1,
    baue: (x, rng, niveau, ctx) => {
      const t = (x as Thema[])[0]!;
      const methoden =
        ctx.stufe <= 2
          ? [['Bild', `Male ein großes Bild zum Thema „${t.titel}“. Schreibe drei Wörter dazu.`]]
          : ctx.stufe <= 4
            ? [
                ['Mindmap', `Erstelle eine Mindmap zum Thema „${t.titel}“. Schreibe das Thema in die Mitte.`],
                ['Steckbrief', `Schreibe einen Steckbrief zum Thema „${t.titel}“ und male ein Bild dazu.`],
              ]
            : [
                ['Mindmap', `Erstelle eine Mindmap zum Thema „${t.titel}“ mit mindestens vier Ästen.`],
                ['Steckbrief', `Schreibe einen Steckbrief zum Thema „${t.titel}“.`],
                ['Karteikarten', `Schreibe fünf Lernkarten zum Thema „${t.titel}“: vorne eine Frage, hinten die Antwort.`],
                ['Erklärtext', `Erkläre das Thema „${t.titel}“ so, dass es ein Kind aus der 3. Klasse versteht (mindestens 6 Sätze).`],
                ['Plakat', `Entwirf ein Lernplakat zum Thema „${t.titel}“: Überschrift, drei Kästen mit Infos, eine Skizze.`],
              ];
      const [name, auftrag] = rng.waehle(methoden);
      return {
        auftrag: auftrag!,
        sicherung: 'Gib dein Blatt am Ende ab oder zeige es der Person neben dir.',
        zusatz: ctx.stufe <= 2 ? 'Fertig? Erzähle der Person neben dir, was du gemalt hast.' : 'Schnell fertig? Schreibe zwei Fragen zum Thema auf, die du noch hast.',
        inhalt: [
          { t: 'kasten', titel: name!, inhalt: [{ t: 'text', text: `**${t.titel}**` }] },
          ...(niveau !== 'E' || ctx.stufe <= 4 ? [{ t: 'text', text: `Diese Wörter helfen dir: ${t.stichworte.join(' · ')}` } as Baustein] : []),
        ],
        loesung: [{ t: 'text', text: `Mögliche Inhalte: ${t.stichworte.join(' · ')}` }],
      };
    },
  },
  {
    typ: 'diskussion',
    rolle: 'diskussion',
    titel: 'Diskussion',
    dauerMin: 5,
    anzahl: () => 1,
    budget: () => 1,
    minimum: 1,
    baue: (x, _rng, niveau, ctx) => {
      const d = (x as Diskussion[])[0]!;
      return {
        auftrag:
          ctx.stufe <= 4
            ? 'Sprecht in kleinen Gruppen über die Frage. Jedes Kind sagt seine Meinung und warum.'
            : niveau === 'E'
              ? 'Diskutiert in Gruppen. Sammelt Argumente dafür und dagegen und einigt euch auf eine begründete Position.'
              : 'Diskutiert in Gruppen zu viert. Jede und jeder sagt eine Meinung mit Begründung. Haltet die zwei besten Argumente fest.',
        inhalt: [
          { t: 'kasten', titel: 'Frage', inhalt: [{ t: 'text', text: d.frage }] },
          { t: 'liste', nummeriert: false, items: d.impulse },
        ],
        loesung: [{ t: 'text', text: 'Keine feste Lösung. Wichtig: Jede Meinung wird mit einem Grund gesagt, und alle hören einander zu.' }],
        sicherung: 'Jede Gruppe sagt am Ende ihr wichtigstes Argument.',
        zusatz: '',
      };
    },
  },
];

/** Legt für ein Fach die Generatoren aus seiner Wissensbank an. */
export function registriereWissen(fach: FachInfo, bank: unknown, stufenFach: [number, number]): void {
  const alle = items<WissensItem>(bank);
  for (const def of TYPEN) {
    const vomTyp = alle.filter((x) => x.typ === def.typ);
    if (!vomTyp.length) continue;
    // Stufen, für die genug Items da sind
    const ok: number[] = [];
    for (let st = stufenFach[0]; st <= stufenFach[1]; st++) {
      const n = fuerStufe(vomTyp, st).length;
      if (n >= def.budget(st) * STUNDEN && def.budget(st) >= def.minimum) ok.push(st);
    }
    if (!ok.length) continue;
    const von = ok[0]!;
    const bis = ok[ok.length - 1]!;
    if (bis - von + 1 !== ok.length) throw new Error(`${fach.id}/${def.typ}: Lücke in den Stufen ${ok.join(',')}`);
    registriere({
      id: `${fach.id}.${def.typ}`,
      fach: fach.id,
      stufen: [von, bis],
      niveaus: ALLE,
      dauerMin: def.dauerMin,
      typ: def.rolle,
      titel: def.titel,
      budget: Math.max(...ok.map((s) => def.budget(s))),
      generate(rng, niveau, ctx) {
        const pool = fuerStufe(vomTyp, ctx.stufe);
        const b = def.budget(ctx.stufe);
        const gezogen = ctx.ziehe(`kl${ctx.stufe}`, pool, Math.min(def.anzahl(ctx.stufe, niveau), b), b);
        const r = def.baue(gezogen, rng, niveau, ctx, fach);
        return {
          aufgabe: {
            auftrag: r.auftrag,
            inhalt: r.inhalt,
            ...(r.sicherung ? { sicherung: r.sicherung } : {}),
            ...(r.zusatz !== undefined ? { zusatz: r.zusatz } : {}),
          },
          loesung: r.loesung,
        };
      },
    });
  }
}
