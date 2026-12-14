import { registriere } from '../../kern/registry';
import type { Rng } from '../../kern/rng';
import type { Niveau } from '../../kern/typen';
import { nachNiveau, svg, zahl, type Pruef, type Rechnung } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

// ---------------------------------------------------------------------------
// Sudoku 4×4 (Kästchen 2×2) und 6×6 (Kästchen 2×3)

function loesungen(g: number[], n: number, bh: number, bb: number, max = 2): number {
  const i = g.indexOf(0);
  if (i < 0) return 1;
  const r = Math.floor(i / n);
  const c = i % n;
  let anzahl = 0;
  for (let v = 1; v <= n && anzahl < max; v++) {
    let ok = true;
    for (let k = 0; k < n && ok; k++) if (g[r * n + k] === v || g[k * n + c] === v) ok = false;
    const r0 = Math.floor(r / bh) * bh;
    const c0 = Math.floor(c / bb) * bb;
    for (let a = 0; a < bh && ok; a++) for (let b = 0; b < bb && ok; b++) if (g[(r0 + a) * n + c0 + b] === v) ok = false;
    if (!ok) continue;
    g[i] = v;
    anzahl += loesungen(g, n, bh, bb, max - anzahl);
    g[i] = 0;
  }
  return anzahl;
}

function erzeugeSudoku(rng: Rng, n: number, bh: number, bb: number, leer: number): { raetsel: number[]; loesung: number[] } {
  // Musterlösung: verschobene Zeilen, dann Ziffern, Zeilen in Bändern und Spalten in Stapeln mischen
  const basis: number[] = [];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) basis.push(((Math.floor(r / bh) + (r % bh) * bb + c) % n) + 1);
  const ziffern = rng.mische(Array.from({ length: n }, (_, i) => i + 1));
  let g = basis.map((v) => ziffern[v - 1]!);
  const zeilenOrdnung = rng.mische(Array.from({ length: n / bh }, (_, b) => b)).flatMap((b) => rng.mische(Array.from({ length: bh }, (_, k) => b * bh + k)));
  const spaltenOrdnung = rng.mische(Array.from({ length: n / bb }, (_, b) => b)).flatMap((b) => rng.mische(Array.from({ length: bb }, (_, k) => b * bb + k)));
  g = zeilenOrdnung.flatMap((r) => spaltenOrdnung.map((c) => g[r * n + c]!));
  const loesung = g.slice();
  const raetsel = g.slice();
  let entfernt = 0;
  for (const i of rng.mische(Array.from({ length: n * n }, (_, k) => k))) {
    if (entfernt >= leer) break;
    const v = raetsel[i]!;
    raetsel[i] = 0;
    if (loesungen(raetsel.slice(), n, bh, bb) !== 1) raetsel[i] = v;
    else entfernt++;
  }
  return { raetsel, loesung };
}

function sudokuSvg(g: number[], n: number, bh: number, bb: number): string {
  const z = n === 4 ? 100 : 82;
  let t = '';
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    if (g[i])
      t += `<text x="${10 + c * z + z / 2}" y="${10 + r * z + z / 2 + 18}" font-size="${z * 0.55}" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">${g[i]}</text>`;
  }
  for (let k = 0; k <= n; k++) {
    t += `<line x1="${10}" y1="${10 + k * z}" x2="${10 + n * z}" y2="${10 + k * z}" stroke-width="${k % bh === 0 ? 7 : 2}"/>`;
    t += `<line x1="${10 + k * z}" y1="${10}" x2="${10 + k * z}" y2="${10 + n * z}" stroke-width="${k % bb === 0 ? 7 : 2}"/>`;
  }
  return svg(n * z + 20, n * z + 20, t);
}

registriere({
  id: 'mathe.knobel.sudoku',
  fach: 'mathe',
  stufen: [1, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'knobel',
  titel: 'Zahlen-Sudoku',
  generate(rng, niveau, ctx) {
    const gross = ctx.stufe >= 5 && niveau !== 'G';
    const [n, bh, bb] = gross ? [6, 2, 3] : [4, 2, 2];
    const leer = gross ? nachNiveau(niveau, 14, 18, 22) : ctx.stufe <= 2 ? 6 : 9;
    const a = erzeugeSudoku(rng, n, bh, bb, leer);
    const b = erzeugeSudoku(rng, n, bh, bb, leer + (gross ? 2 : 1));
    const seite = n * (n === 4 ? 100 : 82) + 20;
    const bild = (x: number[], y: number[]) =>
      svg(
        2 * seite + 120,
        seite,
        sudokuSvg(x, n, bh, bb).replace('<svg', `<svg x="0" width="${seite}" height="${seite}"`) +
          sudokuSvg(y, n, bh, bb).replace('<svg', `<svg x="${seite + 120}" width="${seite}" height="${seite}"`),
      );
    const pruef: Pruef[] = [
      { art: 'wahr', text: 'eindeutig', ok: loesungen(a.raetsel.slice(), n, bh, bb) === 1 },
      { art: 'wahr', text: 'eindeutig', ok: loesungen(b.raetsel.slice(), n, bh, bb) === 1 },
    ];
    return {
      aufgabe: {
        auftrag: `Zeichne die Rätsel ab und fülle sie aus. In jeder Zeile, jeder Spalte und jedem dicken Kästchen steht jede Zahl von 1 bis ${n} genau einmal.`,
        inhalt: [{ t: 'svg', svg: bild(a.raetsel, b.raetsel), breite: gross ? 1250 : 1000 }],
      },
      loesung: [{ t: 'svg', svg: bild(a.loesung, b.loesung), breite: gross ? 1250 : 1000 }],
      pruefung: pruef,
    };
  },
});

// ---------------------------------------------------------------------------
// Magisches Quadrat 3×3 (Lo-Shu-Varianten)
const LO_SHU = [2, 7, 6, 9, 5, 1, 4, 3, 8];

function quadratSvg(g: (number | null)[]): string {
  const z = 120;
  let t = '';
  g.forEach((v, i) => {
    const r = Math.floor(i / 3);
    const c = i % 3;
    t += `<rect x="${10 + c * z}" y="${10 + r * z}" width="${z}" height="${z}" stroke-width="5"/>`;
    if (v !== null)
      t += `<text x="${10 + c * z + z / 2}" y="${10 + r * z + z / 2 + 18}" font-size="52" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">${zahl(v)}</text>`;
  });
  return svg(3 * z + 20, 3 * z + 20, t);
}

function symmetrie(rng: Rng, g: number[]): number[] {
  let x = g.slice();
  const drehen = (a: number[]) => [a[6]!, a[3]!, a[0]!, a[7]!, a[4]!, a[1]!, a[8]!, a[5]!, a[2]!];
  for (let k = rng.int(0, 3); k > 0; k--) x = drehen(x);
  if (rng.chance(0.5)) x = [x[2]!, x[1]!, x[0]!, x[5]!, x[4]!, x[3]!, x[8]!, x[7]!, x[6]!];
  return x;
}

registriere({
  id: 'mathe.knobel.magisch',
  fach: 'mathe',
  stufen: [3, 8],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'knobel',
  titel: 'Magische Quadrate',
  generate(rng, niveau, ctx) {
    const quadrate: { voll: number[]; summe: number; luecken: (number | null)[] }[] = [];
    for (let k = 0; k < 2; k++) {
      const f = ctx.stufe <= 4 ? 1 : rng.int(1, ctx.stufe >= 6 ? 10 : 5);
      const d = ctx.stufe <= 3 ? rng.int(0, 5) : rng.int(0, 20) * (ctx.stufe >= 7 && niveau === 'E' && k === 1 ? -1 : 1);
      const voll = symmetrie(rng, LO_SHU).map((v) => v * f + d);
      const summe = voll[0]! + voll[1]! + voll[2]!;
      // Sichtbar bleiben: genug, damit es lösbar ist (eine volle Zeile/Spalte über die Mitte + 1 Ecke)
      const anzahlLeer = ctx.stufe <= 4 ? 4 : nachNiveau(niveau, 4, 5, 6);
      let luecken: (number | null)[];
      do {
        const leer = new Set(rng.stichprobe([0, 1, 2, 3, 4, 5, 6, 7, 8], anzahlLeer));
        luecken = voll.map((v, i) => (leer.has(i) ? null : v));
      } while (!loesbar(luecken, summe));
      quadrate.push({ voll, summe, luecken });
    }
    const bild = (wahl: 'luecken' | 'voll') =>
      svg(1000, 400, quadrate.map((q, i) => quadratSvg(q[wahl]).replace('<svg', `<svg x="${i * 520}" width="380" height="380"`)).join(''));
    return {
      aufgabe: {
        auftrag: 'Ergänze die magischen Quadrate. In jeder Zeile, Spalte und Diagonale ist die Summe gleich.',
        inhalt: [
          { t: 'text', text: `Die magische Summe ist **${quadrate[0]!.summe}** (links) und **${quadrate[1]!.summe}** (rechts).` },
          { t: 'svg', svg: bild('luecken'), breite: 1000 },
        ],
      },
      loesung: [{ t: 'svg', svg: bild('voll'), breite: 1000 }],
      pruefung: quadrate.flatMap((q) => [
        { art: 'term', term: `${q.voll[0]}+${q.voll[4]}+${q.voll[8]}`, erg: q.summe } as Pruef,
        { art: 'term', term: `${q.voll[2]}+${q.voll[4]}+${q.voll[6]}`, erg: q.summe } as Pruef,
        { art: 'wahr', text: 'lösbar', ok: loesbar(q.luecken, q.summe) } as Pruef,
      ]),
    };
  },
});

const LINIEN = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
/** Lösbar durch wiederholtes Ergänzen von Linien mit nur einer Lücke. */
function loesbar(g: (number | null)[], summe: number): boolean {
  const x = g.slice();
  let neu = true;
  while (neu) {
    neu = false;
    for (const l of LINIEN) {
      const leer = l.filter((i) => x[i] === null);
      if (leer.length === 1) {
        x[leer[0]!] = summe - l.reduce((s, i) => s + (x[i] ?? 0), 0);
        neu = true;
      }
    }
  }
  return x.every((v) => v !== null);
}

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.knobel.zahlenraetsel',
  fach: 'mathe',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'knobel',
  titel: 'Zahlenrätsel',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const r: Rechnung[] = [];
    const gesehen = new Set<string>();
    const anzahl = 5;
    while (r.length < anzahl) {
      const art = rng.int(0, s >= 6 ? 4 : 2);
      let x: Rechnung;
      if (art === 0) {
        const z = rng.int(2, s <= 4 ? 20 : 50);
        const a = rng.int(2, s <= 4 ? 5 : 9);
        const b = rng.int(1, 30);
        x = {
          frage: `Ich denke mir eine Zahl. Ich multipliziere sie mit ${a} und addiere ${b}. Ich erhalte ${zahl(z * a + b)}. Wie heißt meine Zahl?`,
          antwort: `**${z}**, denn ${z} · ${a} + ${b} = ${z * a + b}`,
          pruef: { art: 'gleichung', links: `x*${a}+${b}`, rechts: String(z * a + b), loesungen: [{ x: z }] },
        };
      } else if (art === 1) {
        const a = rng.int(3, 40);
        const d = rng.int(1, 15);
        x = {
          frage: `Zwei Zahlen ergeben zusammen ${2 * a + d}. Die eine ist um ${d} größer als die andere. Wie heißen die Zahlen?`,
          antwort: `**${a} und ${a + d}**`,
          pruef: { art: 'term', term: `${a}+${a + d}`, erg: 2 * a + d },
        };
      } else if (art === 2) {
        const k = rng.int(5, 12);
        const e = rng.int(25, 45);
        const jahre = e - 2 * k;
        if (jahre <= 0) continue;
        x = {
          frage: `Ein Kind ist ${k} Jahre alt, ein Erwachsener ${e}. In wie vielen Jahren ist der Erwachsene genau doppelt so alt wie das Kind?`,
          antwort: `**In ${jahre} Jahren**: dann ist das Kind ${k + jahre} und der Erwachsene ${e + jahre} Jahre alt.`,
          pruef: { art: 'gleichung', links: `${e}+x`, rechts: `2*(${k}+x)`, loesungen: [{ x: jahre }] },
        };
      } else if (art === 3) {
        const a = rng.int(2, 12);
        x = {
          frage: `Das Quadrat einer positiven Zahl ist ${a * a}. Welche Zahl ist es?`,
          antwort: `**${a}**, denn ${a} · ${a} = ${a * a}`,
          pruef: { art: 'term', term: `sqrt(${a * a})`, erg: a },
        };
      } else {
        const n = rng.int(3, 5);
        const start = rng.int(1, 40);
        const summe = (n * (2 * start + n - 1)) / 2;
        x = {
          frage: `${n} aufeinanderfolgende Zahlen ergeben zusammen ${summe}. Welche sind es?`,
          antwort: `**${Array.from({ length: n }, (_, i) => start + i).join(', ')}**`,
          pruef: { art: 'term', term: Array.from({ length: n }, (_, i) => start + i).join('+'), erg: summe },
        };
      }
      if (gesehen.has(x.frage)) continue;
      gesehen.add(x.frage);
      r.push(x);
    }
    return {
      aufgabe: {
        auftrag: 'Knacke die Zahlenrätsel! Schreibe auf, wie du es herausgefunden hast.',
        inhalt: [{ t: 'liste', items: r.map((x) => x.frage) }],
      },
      loesung: [{ t: 'liste', items: r.map((x) => x.antwort) }],
      pruefung: r.map((x) => x.pruef),
    };
  },
});

// ---------------------------------------------------------------------------
type Knoten = { wert: number; text: string; ascii: string };

/** Zielzahl-Spiel: Mit vier Zahlen und + − · : eine Zielzahl bilden. */
function bildeZiel(rng: Rng, zahlen: number[], malErlaubt: boolean): Knoten | null {
  let teile: Knoten[] = zahlen.map((z) => ({ wert: z, text: String(z), ascii: String(z) }));
  while (teile.length > 1) {
    teile = rng.mische(teile);
    const a = teile.pop()!;
    const b = teile.pop()!;
    const ops = malErlaubt ? ['+', '−', '·', ':'] : ['+', '−'];
    let neu: Knoten | null = null;
    for (const op of rng.mische(ops)) {
      const [x, y] = a.wert >= b.wert ? [a, b] : [b, a];
      if (op === '+') neu = { wert: x.wert + y.wert, text: `(${x.text} + ${y.text})`, ascii: `(${x.ascii}+${y.ascii})` };
      else if (op === '−' && x.wert - y.wert > 0) neu = { wert: x.wert - y.wert, text: `(${x.text} − ${y.text})`, ascii: `(${x.ascii}-${y.ascii})` };
      else if (op === '·' && x.wert * y.wert <= 200) neu = { wert: x.wert * y.wert, text: `${x.text} · ${y.text}`, ascii: `(${x.ascii}*${y.ascii})` };
      else if (op === ':' && y.wert > 1 && x.wert % y.wert === 0) neu = { wert: x.wert / y.wert, text: `${x.text} : ${y.text}`, ascii: `(${x.ascii}/${y.ascii})` };
      if (neu) break;
    }
    if (!neu) return null;
    teile.push(neu);
  }
  const t = teile[0]!;
  return { ...t, text: t.text.replace(/^\((.*)\)$/, '$1') };
}

registriere({
  id: 'mathe.spiel.zielzahl',
  fach: 'mathe',
  stufen: [2, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'spiel',
  titel: 'Zielzahl-Spiel',
  generate(rng, niveau, ctx) {
    const runden: { zahlen: number[]; ziel: Knoten }[] = [];
    while (runden.length < 3) {
      const anzahl = ctx.stufe <= 3 ? 3 : 4;
      const zahlen = Array.from({ length: anzahl }, () => rng.int(1, ctx.stufe <= 3 ? 9 : 12));
      const k = bildeZiel(rng, zahlen, ctx.stufe >= 3 && niveau !== 'G');
      if (!k || k.wert < 5 || k.wert > (ctx.stufe <= 3 ? 50 : 150) || runden.some((r) => r.ziel.wert === k.wert)) continue;
      runden.push({ zahlen, ziel: k });
    }
    return {
      aufgabe: {
        auftrag: `Bilde die Zielzahl! Benutze jede Zahl genau einmal und ${ctx.stufe >= 3 && niveau !== 'G' ? '+, −, · oder :' : '+ oder −'}. Wer zuerst eine Lösung hat, steht auf.`,
        sicherung: 'Wer eine Lösung hat, schreibt sie an die Tafel. Es gibt oft mehrere!',
        inhalt: [
          {
            t: 'tabelle',
            kopf: ['Runde', 'Zahlen', 'Zielzahl'],
            zeilen: runden.map((r, i) => [String(i + 1), r.zahlen.join('    '), `**${r.ziel.wert}**`]),
          },
        ],
      },
      loesung: [{ t: 'liste', items: runden.map((r) => `${r.ziel.text} = **${r.ziel.wert}**  (eine mögliche Lösung)`) }],
      pruefung: runden.map((r) => ({ art: 'term', term: r.ziel.ascii, erg: r.ziel.wert }) as Pruef),
    };
  },
});
