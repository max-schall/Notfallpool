/**
 * Musische Spezial-Generatoren: Noten lesen, Rhythmus (Musik) und Zeichenaufträge (Kunst).
 */
import { registriere } from '../../kern/registry';
import type { Rng } from '../../kern/rng';
import type { Baustein, Niveau } from '../../kern/typen';
import { svg } from '../mathe/_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

// ---------------------------------------------------------------------------
// Noten lesen (Violinschlüssel)
// ---------------------------------------------------------------------------
/** Tonstufe 0 = e' (unterste Linie). -2 = c', 10 = a''. */
const NAMEN = ['c', 'd', 'e', 'f', 'g', 'a', 'h'];
export function notenName(stufe: number): string {
  const idx = stufe + 2; // c' = 0
  const name = NAMEN[((idx % 7) + 7) % 7]!;
  return idx < 7 ? `${name}'` : `${name}''`;
}
/** Buchstabe ohne Oktavstrich – reicht für das Benennen. */
export function notenBuchstabe(stufe: number): string {
  return NAMEN[(((stufe + 2) % 7) + 7) % 7]!;
}

const D = 26; // Linienabstand

function violinschluessel(x: number, gy: number): string {
  // vereinfachter Violinschlüssel: Spirale um die g-Linie, Bogen nach oben, Schweif nach unten
  const p = [
    `M ${x + 8} ${gy + 2.9 * D}`,
    `C ${x - 4} ${gy + 3.3 * D} ${x - 14} ${gy + 2.2 * D} ${x - 2} ${gy + 1.9 * D}`,
    `M ${x + 8} ${gy + 2.9 * D}`,
    `L ${x - 2} ${gy - 4.6 * D}`,
    `C ${x + 16} ${gy - 3.8 * D} ${x + 18} ${gy - 2.4 * D} ${x - 16} ${gy - 0.6 * D}`,
    `C ${x - 34} ${gy + 0.6 * D} ${x - 10} ${gy + 1.9 * D} ${x + 18} ${gy + 0.9 * D}`,
    `C ${x + 34} ${gy} ${x + 14} ${gy - 1.3 * D} ${x} ${gy - 0.6 * D}`,
    `C ${x - 10} ${gy - 0.1 * D} ${x - 4} ${gy + 0.6 * D} ${x + 6} ${gy + 0.4 * D}`,
  ].join(' ');
  return `<path d="${p}" stroke-width="5" stroke-linecap="round"/>`;
}

function notenSvg(stufen: number[]): string {
  const B = 1000;
  const y0 = 230; // e'-Linie
  const H = 320;
  const x0 = 150;
  const schritt = (B - x0 - 40) / stufen.length;
  let s = '';
  for (let l = 0; l < 5; l++) s += `<line x1="20" y1="${y0 - l * D}" x2="${B - 20}" y2="${y0 - l * D}" stroke-width="3"/>`;
  s += violinschluessel(70, y0 - D);
  stufen.forEach((st, i) => {
    const cx = x0 + i * schritt + schritt / 2;
    const cy = y0 - (st * D) / 2;
    // Hilfslinien
    for (let h = -2; h >= st; h -= 2) s += `<line x1="${cx - 26}" y1="${y0 - (h * D) / 2}" x2="${cx + 26}" y2="${y0 - (h * D) / 2}" stroke-width="3"/>`;
    for (let h = 10; h <= st; h += 2) s += `<line x1="${cx - 26}" y1="${y0 - (h * D) / 2}" x2="${cx + 26}" y2="${y0 - (h * D) / 2}" stroke-width="3"/>`;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="16" ry="11" transform="rotate(-20 ${cx} ${cy})" fill="currentColor"/>`;
    // Hals: bis zur Mittellinie nach oben, darüber nach unten
    s += st < 4 ? `<line x1="${cx + 15}" y1="${cy - 3}" x2="${cx + 15}" y2="${cy - 3.3 * D}" stroke-width="3"/>` : `<line x1="${cx - 15}" y1="${cy + 3}" x2="${cx - 15}" y2="${cy + 3.3 * D}" stroke-width="3"/>`;
    s += `<text x="${cx}" y="${H - 8}" font-size="28" text-anchor="middle" fill="currentColor" stroke="none">${i + 1}</text>`;
  });
  return svg(B, H, s);
}

/** Wörter, die sich mit Notennamen schreiben lassen (Notenrätsel). */
export const NOTENWOERTER = ['AFFE', 'CAFE', 'DACH', 'FACH', 'HEFE', 'CHEF', 'FEE', 'ADE'].map((w, i) => ({ id: `nw-${i + 1}`, wort: w }));

function stufeVonBuchstabe(b: string, rng: Rng, min: number, max: number): number {
  const moeglich: number[] = [];
  for (let s = min; s <= max; s++) if (notenBuchstabe(s) === b.toLowerCase()) moeglich.push(s);
  return rng.waehle(moeglich);
}

registriere({
  id: 'musik.noten',
  fach: 'musik',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Noten lesen',
  budget: 1,
  generate(rng, niveau, ctx) {
    const [min, max] = niveau === 'G' || ctx.stufe <= 4 ? [0, 8] : [-2, 10];
    const anzahl = ctx.stufe <= 4 ? 6 : 8;
    const toene: number[] = [];
    while (toene.length < anzahl) {
      const t = rng.int(min, max);
      if (toene[toene.length - 1] !== t) toene.push(t);
    }
    const inhalt: Baustein[] = [{ t: 'svg', svg: notenSvg(toene), breite: 1500 }];
    const loesung: Baustein[] = [{ t: 'text', text: toene.map((t, i) => `${i + 1}: **${niveau === 'E' ? notenName(t) : notenBuchstabe(t)}**`).join('   ') }];
    let raetselStufen: number[] = [];
    let wort = '';
    if (niveau === 'E' && ctx.stufe >= 5) {
      wort = ctx.ziehe('notenwoerter', NOTENWOERTER, 1, 1)[0]!.wort;
      raetselStufen = wort.split('').map((b) => stufeVonBuchstabe(b, rng, -2, 10));
      inhalt.push({ t: 'text', text: '**Notenrätsel:** Welches Wort ergeben diese Noten?' }, { t: 'svg', svg: notenSvg(raetselStufen), breite: 1100 });
      loesung.push({ t: 'text', text: `Notenrätsel: **${wort}**` });
    }
    return {
      aufgabe: {
        auftrag:
          niveau === 'E'
            ? 'Schreibe zu jeder Note den Namen mit Oktavstrichen (z. B. g\' oder c\'\'). Denk dran: Im Deutschen heißt der Ton nach a „h“.'
            : 'Schreibe zu jeder Note den Notennamen. Tipp: Die unterste Linie ist e, die zweite Linie (um sie windet sich der Violinschlüssel) ist g.',
        zusatz: 'Schnell fertig? Schreibe deinen Vornamen mit Noten, soweit es geht – fehlende Buchstaben bleiben Lücken.',
        inhalt,
      },
      loesung,
      pruefung: [
        { art: 'wahr', text: 'noten', ok: toene.every((t) => t >= min && t <= max) },
        ...(wort ? [{ art: 'wahr' as const, text: wort, ok: raetselStufen.map(notenBuchstabe).join('').toUpperCase() === wort }] : []),
      ],
    };
  },
});

// ---------------------------------------------------------------------------
// Rhythmus
// ---------------------------------------------------------------------------
/** Wert in Viertelschlägen; 'aa' = zwei verbundene Achtel. */
type Zeichen = 'g' | 'h' | 'v' | 'aa' | 'a';
const WERT: Record<Zeichen, number> = { g: 4, h: 2, v: 1, aa: 1, a: 0.5 };
const NAME: Record<Zeichen, string> = { g: 'ganze Note', h: 'halbe Note', v: 'Viertel', aa: 'zwei Achtel', a: 'Achtel' };
const SILBE: Record<Zeichen, string> = { g: 'ta-a-a-a', h: 'ta-a', v: 'ta', aa: 'ti-ti', a: 'ti' };

function zeichneTakt(z: Zeichen[], x: number, y: number, breite: number): string {
  const n = z.reduce((s, k) => s + (k === 'aa' ? 2 : 1), 0);
  const dx = breite / (n + 1);
  let s = '';
  let pos = 1;
  const kopf = (cx: number, voll: boolean) =>
    `<ellipse cx="${cx}" cy="${y}" rx="15" ry="10" transform="rotate(-20 ${cx} ${y})" ${voll ? 'fill="currentColor"' : 'fill="none"'} stroke-width="4"/>`;
  const hals = (cx: number) => `<line x1="${cx + 14}" y1="${y - 3}" x2="${cx + 14}" y2="${y - 80}" stroke-width="4"/>`;
  for (const k of z) {
    const cx = x + pos * dx;
    if (k === 'g') s += kopf(cx, false);
    else if (k === 'h') s += kopf(cx, false) + hals(cx);
    else if (k === 'v') s += kopf(cx, true) + hals(cx);
    else if (k === 'a') s += kopf(cx, true) + hals(cx) + `<path d="M ${cx + 14} ${y - 80} q 22 18 16 44" stroke-width="4"/>`;
    else {
      const cx2 = x + (pos + 1) * dx;
      s += kopf(cx, true) + hals(cx) + kopf(cx2, true) + hals(cx2) + `<line x1="${cx + 14}" y1="${y - 78}" x2="${cx2 + 14}" y2="${y - 78}" stroke-width="10"/>`;
      pos++;
    }
    pos++;
  }
  return s;
}

function rhythmusSvg(takte: Zeichen[][], beschriftung: boolean): string {
  const proZeile = 2;
  const B = 1000;
  const zeilenH = 150;
  const H = Math.ceil(takte.length / proZeile) * zeilenH + 10;
  let s = '';
  takte.forEach((t, i) => {
    const x = (i % proZeile) * (B / proZeile);
    const y = Math.floor(i / proZeile) * zeilenH + 110;
    s += `<line x1="${x + 10}" y1="${y}" x2="${x + B / proZeile - 10}" y2="${y}" stroke-width="2" opacity="0.5"/>`;
    s += `<line x1="${x + B / proZeile - 10}" y1="${y - 40}" x2="${x + B / proZeile - 10}" y2="${y + 40}" stroke-width="4"/>`;
    if (beschriftung) s += `<text x="${x + 14}" y="${y - 86}" font-size="26" fill="currentColor" stroke="none" font-weight="700">Takt ${i + 1}</text>`;
    s += zeichneTakt(t, x + 30, y, B / proZeile - 60);
  });
  return svg(B, H, s);
}

function fuelle(rng: Rng, ziel: number, auswahl: Zeichen[]): Zeichen[] {
  for (;;) {
    const t: Zeichen[] = [];
    let rest = ziel;
    while (rest > 0) {
      const passend = auswahl.filter((k) => WERT[k] <= rest);
      if (!passend.length) break;
      const k = rng.waehle(passend);
      t.push(k);
      rest -= WERT[k];
    }
    if (rest === 0 && t.length >= 2) return t;
  }
}

/** Alle Zeichenfolgen mit genau dieser Schlagsumme (mindestens zwei Zeichen). */
export function alleTakte(ziel: number, auswahl: Zeichen[]): Zeichen[][] {
  const erg: Zeichen[][] = [];
  const rek = (rest: number, bisher: Zeichen[]) => {
    if (rest === 0) {
      if (bisher.length >= 2) erg.push(bisher);
      return;
    }
    for (const k of auswahl) if (WERT[k] <= rest) rek(rest - WERT[k], [...bisher, k]);
  };
  rek(ziel, []);
  return erg;
}

export function taktSumme(t: Zeichen[]): number {
  return t.reduce((s, k) => s + WERT[k], 0);
}

registriere({
  id: 'musik.klatschen',
  fach: 'musik',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'spiel',
  titel: 'Rhythmus klatschen',
  budget: 2,
  generate(_rng, _n, ctx) {
    const auswahl: Zeichen[] = ctx.stufe <= 2 ? ['v', 'aa'] : ['v', 'aa', 'h'];
    // alle Takte aus den erlaubten Zeichen; über den Pool wiederholt sich kein Takt
    const alle = alleTakte(4, auswahl).map((t) => ({ id: t.join('-'), t }));
    const takte = ctx.ziehe(`kl${ctx.stufe}`, alle, 2, 2).map((x) => x.t);
    return {
      aufgabe: {
        auftrag:
          'Sprecht den Rhythmus zuerst: Eine Viertel heißt „ta“, zwei Achtel heißen „ti-ti“, eine halbe Note heißt „ta-a“. Dann klatscht ihn gemeinsam – erst langsam, dann schneller.',
        zusatz: 'Ihr könnt es? Eine Hälfte der Klasse klatscht Takt 1, die andere Takt 2 – gleichzeitig!',
        sicherung: 'Wer traut sich, den Rhythmus allein vorzuklatschen?',
        inhalt: [{ t: 'svg', svg: rhythmusSvg(takte, true), breite: 1500 }],
      },
      loesung: [{ t: 'liste', items: takte.map((t, i) => `Takt ${i + 1}: **${t.map((k) => SILBE[k]).join('  ')}**`) }],
    };
  },
});

registriere({
  id: 'musik.rhythmus',
  fach: 'musik',
  stufen: [5, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'anwendung',
  titel: 'Notenwerte und Takte',
  generate(rng, niveau) {
    const auswahl: Zeichen[] = niveau === 'G' ? ['h', 'v', 'aa'] : ['g', 'h', 'v', 'aa', 'a'];
    const n = 4;
    const unvollst = rng.stichprobe([0, 1, 2, 3], niveau === 'G' ? 1 : 2);
    const takte = Array.from({ length: n }, (_, i) => {
      if (!unvollst.includes(i)) return fuelle(rng, 4, auswahl);
      const ziel = rng.waehle(niveau === 'G' ? [2, 3] : [2, 3, 3.5]);
      return fuelle(rng, ziel, auswahl.filter((k) => k !== 'g'));
    });
    const summen = takte.map(taktSumme);
    return {
      aufgabe: {
        auftrag:
          'Es ist ein 4/4-Takt: Jeder Takt hat vier Viertelschläge. Zähle in jedem Takt die Schläge. Welche Takte sind unvollständig? Welche Note(n) fehlen dort?',
        zusatz: 'Schnell fertig? Schreibe einen eigenen 3/4-Takt mit drei verschiedenen Notenwerten.',
        inhalt: [
          { t: 'svg', svg: rhythmusSvg(takte, true), breite: 1300 },
          { t: 'text', text: 'Ganze = 4 · Halbe = 2 · Viertel = 1 · Achtel = ½ Schlag' },
        ],
      },
      loesung: [
        {
          t: 'liste',
          items: takte.map((t, i) => {
            const s = summen[i]!;
            const teile = t.map((k) => NAME[k]).join(' + ');
            return s === 4 ? `Takt ${i + 1}: ${teile} = **4 Schläge – vollständig**` : `Takt ${i + 1}: ${teile} = **${String(s).replace('.', ',')} Schläge – es fehlen ${String(4 - s).replace('.', ',')}** (z. B. ${fehlt(4 - s)})`;
          }),
        },
      ],
      pruefung: takte.map((t, i) => ({ art: 'term' as const, term: t.map((k) => (k === 'a' ? '1/2' : String(WERT[k]))).join('+'), erg: summen[i]! })),
    };
  },
});

function fehlt(x: number): string {
  if (x === 2) return 'eine halbe Note';
  if (x === 1) return 'eine Viertel';
  if (x === 0.5) return 'eine Achtel';
  if (x === 1.5) return 'eine Viertel und eine Achtel';
  return `${x} Schläge`;
}

// ---------------------------------------------------------------------------
// Kunst: Zeichenauftrag (Motiv × Technik × Regel)
// ---------------------------------------------------------------------------
const id = (prefix: string) => (text: string, i: number) => ({ id: `${prefix}-${i + 1}`, text });
export const MOTIVE_KLEIN = [
  'ein Fantasietier, das es noch nicht gibt',
  'mein Traumhaus',
  'ein Baum im Herbst',
  'ein Monster mit Hut',
  'ein Fisch im Meer',
  'eine Stadt in der Nacht',
  'mein Lieblingsessen',
  'ein freundlicher Roboter',
  'ein Drache, der Freunde sucht',
  'eine bunte Blumenwiese',
  'ein Schneemann im Sommer',
  'ein Raumschiff',
  'ein Vogel in seinem Nest',
  'ein Zirkuszelt',
  'ein Schloss auf einem Berg',
  'ein Garten unter Wasser',
].map(id('mk'));
export const MOTIVE_GROSS = [
  'eine Straße, die in die Ferne führt',
  'dein eigener Schuh (genau beobachten)',
  'deine eigene Hand in einer Geste',
  'ein Stillleben aus drei Dingen auf deinem Tisch',
  'ein Selbstporträt (aus dem Gedächtnis oder mit Spiegel)',
  'eine Stadt der Zukunft',
  'ein Gesicht, das nur aus Obst und Gemüse besteht',
  'ein Baum, der wie ein Lebewesen wirkt',
  'eine Fantasiemaschine mit einer nützlichen Aufgabe',
  'der Blick aus dem Klassenzimmerfenster',
  'ein zerknülltes Blatt Papier',
  'ein Schlüsselbund oder ein Federmäppchen',
  'ein Tierkopf aus geometrischen Formen',
  'ein Comic in vier Bildern: „Ein ganz normaler Schultag“',
  'ein Logo für deine Schule',
  'ein Haus, in dem die Schwerkraft verrückt spielt',
].map(id('mg'));

const TECHNIK_KLEIN = ['Buntstifte', 'Bleistift und danach Buntstifte', 'Filzstifte'];
const TECHNIK_GROSS = ['Bleistift (weich und hart)', 'Fineliner', 'Buntstifte', 'Kugelschreiber'];
const REGELN_KLEIN = [
  'Benutze nur Kreise, Dreiecke und Rechtecke.',
  'Fülle alle Flächen mit verschiedenen Mustern.',
  'Benutze nur warme Farben: Rot, Orange und Gelb.',
  'Benutze nur drei Farben.',
  'Male das ganze Blatt aus – kein Weiß darf übrig bleiben.',
  'Male ein großes Hauptmotiv und viele kleine Dinge drumherum.',
];
const REGELN_GROSS = [
  'Stelle Licht und Schatten nur mit Schraffuren dar.',
  'Arbeite nur mit Linien – keine ausgemalten Flächen.',
  'Nutze einen Komplementärkontrast (z. B. Blau und Orange).',
  'Konstruiere den Raum mit einem Fluchtpunkt auf dem Horizont.',
  'Arbeite nur mit Punkten (wie im Pointillismus).',
  'Verwende mindestens fünf verschiedene Grautöne.',
  'Erzeuge Tiefe durch Überschneidung: Vordergrund, Mittelgrund, Hintergrund.',
  'Zerlege das Motiv in geometrische Formen (wie im Kubismus).',
];

function registriereZeichnen(fach: string, stufen: [number, number], klein: boolean): void {
  registriere({
    id: `${fach}.zeichnen`,
    fach,
    stufen,
    niveaus: ALLE,
    dauerMin: 20,
    typ: 'anwendung',
    titel: 'Zeichenauftrag',
    budget: 1,
    gewicht: 8,
    generate(rng, niveau, ctx) {
      const [motiv] = ctx.ziehe(`kl${ctx.stufe}`, klein ? MOTIVE_KLEIN : MOTIVE_GROSS, 1, 1);
      let regeln: string[];
      do regeln = rng.stichprobe(klein ? REGELN_KLEIN : REGELN_GROSS, niveau === 'E' && !klein ? 2 : 1);
      while (regeln.some((r) => /Komplementär/.test(r)) && regeln.some((r) => /Grautöne|Punkten|Linien/.test(r)));
      // Farbregeln brauchen Farbstifte; Graustufen-Regeln einen Bleistift
      const technik = regeln.some((r) => /Farb|Komplementär/.test(r))
        ? 'Buntstifte'
        : regeln.some((r) => /Grautöne|Schraffur/.test(r))
          ? 'Bleistift (weich und hart)'
          : rng.waehle(klein ? TECHNIK_KLEIN : TECHNIK_GROSS);
      const ablauf = klein
        ? ['Überlege kurz: Was soll auf dein Bild?', 'Zeichne zuerst ganz leicht vor.', 'Male dann groß und bis zum Rand.', 'Schreibe deinen Namen auf die Rückseite.']
        : ['Fertige zwei kleine Skizzen (je 2 Minuten) und wähle eine aus.', 'Lege die Komposition leicht mit Bleistift an.', 'Arbeite die Regel sorgfältig aus.', 'Gib deinem Bild einen Titel.'];
      return {
        aufgabe: {
          auftrag: klein ? 'Male ein Bild. Achte auf die Regel!' : 'Zeichenauftrag: Gestalte ein Bild zu diesem Motiv und halte dich an die Regel.',
          sicherung: klein ? 'Am Ende legen wir alle Bilder aus und schauen sie an.' : 'Galerierundgang: Legt die Bilder aus. Wo ist die Regel besonders gut umgesetzt?',
          zusatz: klein ? 'Fertig? Male einen passenden Hintergrund dazu.' : 'Schnell fertig? Schreibe zwei Sätze: Was wolltest du zeigen, was ist dir gelungen?',
          inhalt: [
            {
              t: 'kasten',
              inhalt: [
                { t: 'text', text: `**Motiv:** ${motiv!.text}`, gross: true },
                { t: 'text', text: `**Material:** ${technik}` },
                { t: 'text', text: `**Regel:** ${regeln.join(' ')}` },
              ],
            },
            { t: 'liste', items: ablauf },
          ],
        },
        loesung: [
          { t: 'text', text: 'Keine richtige Lösung – Kriterien für die Besprechung:' },
          { t: 'liste', nummeriert: false, items: ['Passt das Bild zum Motiv?', 'Ist die Regel erkennbar umgesetzt?', 'Ist das Blatt gut ausgenutzt?', klein ? 'Wurde sorgfältig gemalt?' : 'Ist die Ausführung sorgfältig und durchdacht?'] },
        ],
      };
    },
  });
}
registriereZeichnen('kunst_werken', [1, 4], true);
registriereZeichnen('bildende_kunst', [5, 10], false);
