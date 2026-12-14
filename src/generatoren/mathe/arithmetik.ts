import { registriere } from '../../kern/registry';
import type { Niveau } from '../../kern/typen';
import type { Rng } from '../../kern/rng';
import { eindeutig, nachNiveau, rechenliste, runde, zahl, zk, type Rechnung } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.kopf.mix',
  fach: 'mathe',
  stufen: [5, 10],
  niveaus: ALLE,
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Kopfrechnen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const arten: ((r: Rng) => Rechnung)[] = [
      (r) => {
        const a = r.int(12, 99) * 10;
        const b = r.int(11, 89) * 10;
        return { frage: `${zahl(a)} + ${zahl(b)} = ___`, antwort: `**${zahl(a + b)}**`, pruef: { art: 'term', term: `${a}+${b}`, erg: a + b } };
      },
      (r) => {
        const a = r.int(3, 12);
        const b = r.int(3, 12) * (s >= 6 ? 10 : 1);
        return { frage: `${a} · ${zahl(b)} = ___`, antwort: `**${zahl(a * b)}**`, pruef: { art: 'term', term: `${a}*${b}`, erg: a * b } };
      },
      (r) => {
        const b = r.int(3, 12);
        const e = r.int(3, 15);
        return { frage: `${zahl(b * e)} : ${b} = ___`, antwort: `**${e}**`, pruef: { art: 'term', term: `${b * e}/${b}`, erg: e } };
      },
      (r) => {
        const a = r.int(101, 999);
        const b = r.int(11, 99);
        return { frage: `${zahl(a)} − ${b} = ___`, antwort: `**${zahl(a - b)}**`, pruef: { art: 'term', term: `${a}-${b}`, erg: a - b } };
      },
    ];
    if (s >= 6)
      arten.push((r) => {
        const a = r.int(1, 99) / 10;
        const b = r.int(1, 99) / 10;
        return {
          frage: `${zahl(a)} + ${zahl(b)} = ___`,
          antwort: `**${zahl(runde(a + b, 1))}**`,
          pruef: { art: 'term', term: `${a}+${b}`, erg: runde(a + b, 1) },
        };
      });
    if (s >= 7)
      arten.push((r) => {
        const a = r.int(-20, 20);
        const b = r.int(-20, 20);
        return {
          frage: `${zk(a)} − ${zk(b)} = ___`,
          antwort: `**${zahl(a - b)}**`,
          pruef: { art: 'term', term: `(${a})-(${b})`, erg: a - b },
        };
      });
    if (s >= 8)
      arten.push((r) => {
        const a = r.int(2, 20);
        return { frage: `${a}^{2} = ___`, antwort: `**${a * a}**`, pruef: { art: 'term', term: `${a}^2`, erg: a * a } };
      });
    if (s >= 8)
      arten.push((r) => {
        const p = r.waehle([10, 20, 25, 50, 75]);
        const g = r.int(2, 20) * 20;
        return {
          frage: `${p} % von ${g} = ___`,
          antwort: `**${zahl((p * g) / 100)}**`,
          pruef: { art: 'term', term: `${p}*${g}/100`, erg: (p * g) / 100 },
        };
      });
    const r = eindeutig(12, (i) => arten[i % arten.length]!(rng));
    return rechenliste('Rechne im Kopf. Schreibe nur die Ergebnisse in dein Heft. Du hast 5 Minuten.', rng.mische(r), 3);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.schriftlich.addsub',
  fach: 'mathe',
  stufen: [3, 6],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Schriftlich addieren und subtrahieren',
  generate(rng, niveau, ctx) {
    const stellen = Math.min(7, ctx.stufe + nachNiveau(niveau, 0, 1, 2));
    const max = 10 ** stellen - 1;
    const r = eindeutig(8, (i) => {
      if (i % 2 === 0) {
        const a = rng.int(Math.floor(max / 10), Math.floor(max / 2));
        const b = rng.int(Math.floor(max / 10), Math.floor(max / 2));
        const c = ctx.stufe >= 5 && i === 6 ? rng.int(100, Math.floor(max / 4)) : 0;
        const frage = c ? `${zahl(a)} + ${zahl(b)} + ${zahl(c)}` : `${zahl(a)} + ${zahl(b)}`;
        return { frage, antwort: `${frage} = **${zahl(a + b + c)}**`, pruef: { art: 'term', term: `${a}+${b}+${c}`, erg: a + b + c } };
      }
      const a = rng.int(Math.floor(max / 3), max);
      const b = rng.int(Math.floor(max / 20), a - 1);
      return { frage: `${zahl(a)} − ${zahl(b)}`, antwort: `${zahl(a)} − ${zahl(b)} = **${zahl(a - b)}**`, pruef: { art: 'term', term: `${a}-${b}`, erg: a - b } };
    });
    return rechenliste('Rechne schriftlich untereinander in deinem Heft. Achte auf die Stellen!', r, 2);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.schriftlich.multdiv',
  fach: 'mathe',
  stufen: [4, 7],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Schriftlich multiplizieren und dividieren',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const r = eindeutig(8, (i) => {
      if (i % 2 === 0) {
        const a = rng.int(s <= 4 ? 100 : 1000, s <= 4 ? 999 : 9999);
        const b = s <= 4 ? rng.int(2, 9) : rng.int(12, s >= 7 ? 999 : 99);
        return {
          frage: `${zahl(a)} · ${zahl(b)}`,
          antwort: `${zahl(a)} · ${zahl(b)} = **${zahl(a * b)}**`,
          pruef: { art: 'term', term: `${a}*${b}`, erg: a * b },
        };
      }
      const d = s <= 5 ? rng.int(2, 9) : rng.int(11, 39);
      const q = rng.int(s <= 4 ? 20 : 100, s <= 4 ? 300 : 2000);
      return {
        frage: `${zahl(d * q)} : ${d}`,
        antwort: `${zahl(d * q)} : ${d} = **${zahl(q)}**`,
        pruef: { art: 'term', term: `${d * q}/${d}`, erg: q },
      };
    });
    return rechenliste('Rechne schriftlich in deinem Heft. Mache zur Kontrolle einen Überschlag.', r, 2);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.ueberschlag',
  fach: 'mathe',
  stufen: [4, 8],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'einstieg',
  titel: 'Überschlagen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const r = eindeutig(8, (i) => {
      if (i % 2 === 0) {
        const a = rng.int(11, s <= 5 ? 99 : 999) * 10 + rng.int(1, 9);
        const b = rng.int(11, s <= 5 ? 99 : 999) * 10 + rng.int(1, 9);
        const ra = Math.round(a / 100) * 100;
        const rb = Math.round(b / 100) * 100;
        return {
          frage: `${zahl(a)} + ${zahl(b)} ≈ ___`,
          antwort: `${zahl(ra)} + ${zahl(rb)} = **${zahl(ra + rb)}**  (genau: ${zahl(a + b)})`,
          pruef: { art: 'term', term: `${ra}+${rb}`, erg: ra + rb },
        };
      }
      const a = rng.int(11, 99);
      const b = rng.int(11, s <= 5 ? 99 : 999);
      const ra = Math.round(a / 10) * 10;
      const rb = b >= 100 ? Math.round(b / 100) * 100 : Math.round(b / 10) * 10;
      return {
        frage: `${a} · ${zahl(b)} ≈ ___`,
        antwort: `${ra} · ${zahl(rb)} = **${zahl(ra * rb)}**  (genau: ${zahl(a * b)})`,
        pruef: { art: 'term', term: `${ra}*${rb}`, erg: ra * rb },
      };
    });
    return rechenliste('Runde zuerst und rechne dann im Kopf ungefähr. ≈ heißt „ungefähr“.', r, 2);
  },
});

// ---------------------------------------------------------------------------
interface Einheit {
  name: string;
  faktor: number; // in Grundeinheit
}
const GROESSEN: Record<string, { stufe: number; einheiten: Einheit[] }> = {
  laenge: {
    stufe: 2,
    einheiten: [
      { name: 'mm', faktor: 1 },
      { name: 'cm', faktor: 10 },
      { name: 'm', faktor: 1000 },
      { name: 'km', faktor: 1000000 },
    ],
  },
  geld: {
    stufe: 2,
    einheiten: [
      { name: 'ct', faktor: 1 },
      { name: '€', faktor: 100 },
    ],
  },
  gewicht: {
    stufe: 3,
    einheiten: [
      { name: 'g', faktor: 1 },
      { name: 'kg', faktor: 1000 },
      { name: 't', faktor: 1000000 },
    ],
  },
  zeit: {
    stufe: 3,
    einheiten: [
      { name: 's', faktor: 1 },
      { name: 'min', faktor: 60 },
      { name: 'h', faktor: 3600 },
    ],
  },
  flaeche: {
    stufe: 6,
    einheiten: [
      { name: 'cm²', faktor: 1 },
      { name: 'dm²', faktor: 100 },
      { name: 'm²', faktor: 10000 },
    ],
  },
  volumen: {
    stufe: 7,
    einheiten: [
      { name: 'cm³', faktor: 1 },
      { name: 'dm³', faktor: 1000 },
      { name: 'm³', faktor: 1000000 },
    ],
  },
};

registriere({
  id: 'mathe.groessen',
  fach: 'mathe',
  stufen: [2, 8],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Größen umrechnen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe;
    const arten = Object.entries(GROESSEN).filter(([, g]) => g.stufe <= s);
    const dezimal = s >= 5 && niveau !== 'G';
    const r = eindeutig(10, (i) => {
      const [, g] = arten[i % arten.length]!;
      // benachbarte Einheiten (bei km/m/cm auch übersprungen ab Kl. 5)
      const k = rng.int(1, g.einheiten.length - 1);
      const gross = g.einheiten[k]!;
      const kleinIdx = s >= 5 && k >= 2 && rng.chance(0.3) ? k - 2 : k - 1;
      const klein = g.einheiten[kleinIdx]!;
      const f = gross.faktor / klein.faktor;
      if (rng.chance(0.5)) {
        // groß → klein
        const w = dezimal && f >= 10 && rng.chance(0.5) ? rng.int(11, 99) / 10 : rng.int(1, s <= 3 ? 9 : 30);
        const erg = runde(w * f, 6);
        return {
          frage: `${zahl(w)} ${gross.name} = ___ ${klein.name}`,
          antwort: `${zahl(w)} ${gross.name} = **${zahl(erg)}** ${klein.name}`,
          pruef: { art: 'term', term: `${w}*${f}`, erg },
        };
      }
      // klein → groß (ganzzahlig, oder dezimal ab Kl. 5)
      const vielfaches = rng.int(1, s <= 3 ? 9 : 20);
      const w = dezimal && rng.chance(0.5) ? vielfaches * f + Math.round(f / 2) : vielfaches * f;
      const erg = runde(w / f, 6);
      return {
        frage: `${zahl(w)} ${klein.name} = ___ ${gross.name}`,
        antwort: `${zahl(w)} ${klein.name} = **${zahl(erg)}** ${gross.name}`,
        pruef: { art: 'term', term: `${w}/${f}`, erg },
      };
    });
    return rechenliste('Rechne um. Schreibe die Aufgaben vollständig in dein Heft.', r, 2);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.negativ',
  fach: 'mathe',
  stufen: [6, 8],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Rechnen mit negativen Zahlen',
  generate(rng, niveau) {
    const g = nachNiveau(niveau, 20, 50, 100);
    const ops = niveau === 'G' ? ['+', '−'] : ['+', '−', '·', ':'];
    const r = eindeutig(12, (i) => {
      const op = ops[i % ops.length]!;
      let a = rng.int(-g, g);
      let b = rng.intOhne(-g, g, [0]);
      if (op === '·') {
        a = rng.int(-12, 12);
        b = rng.intOhne(-12, 12, [0]);
      }
      if (op === ':') {
        b = rng.intOhne(-12, 12, [0]);
        a = b * rng.int(-12, 12);
      }
      const t = { '+': '+', '−': '-', '·': '*', ':': '/' }[op]!;
      const erg = op === '+' ? a + b : op === '−' ? a - b : op === '·' ? a * b : a / b;
      return {
        frage: `${zk(a)} ${op} ${zk(b)} = ___`,
        antwort: `${zk(a)} ${op} ${zk(b)} = **${zahl(erg)}**`,
        pruef: { art: 'term', term: `(${a})${t}(${b})`, erg },
      };
    });
    return rechenliste('Rechne. Denke an die Vorzeichen-Regeln.', r, 3, [
      { t: 'text', text: 'Tipp: „Minus mal Minus ergibt Plus.“  (−3) · (−4) = 12' },
    ]);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.dezimal',
  fach: 'mathe',
  stufen: [5, 7],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Dezimalzahlen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const r = eindeutig(10, (i) => {
      const art = i % (s >= 6 ? 4 : 3);
      if (art === 0) {
        const a = rng.int(11, 999) / 100;
        const b = rng.int(11, 999) / 100;
        const erg = runde(a + b, 2);
        return { frage: `${zahl(a)} + ${zahl(b)} = ___`, antwort: `**${zahl(erg)}**`, pruef: { art: 'term', term: `${a}+${b}`, erg } };
      }
      if (art === 1) {
        const a = rng.int(500, 2000) / 100;
        const b = rng.int(11, 499) / 100;
        const erg = runde(a - b, 2);
        return { frage: `${zahl(a)} − ${zahl(b)} = ___`, antwort: `**${zahl(erg)}**`, pruef: { art: 'term', term: `${a}-${b}`, erg } };
      }
      if (art === 2) {
        const a = rng.int(11, 999) / 100;
        const f = rng.waehle([10, 100, 1000]);
        const mal = rng.chance(0.5);
        const erg = mal ? runde(a * f, 4) : runde(a / f, 6);
        return {
          frage: `${zahl(a)} ${mal ? '·' : ':'} ${zahl(f)} = ___`,
          antwort: `**${zahl(erg)}**`,
          pruef: { art: 'term', term: `${a}${mal ? '*' : '/'}${f}`, erg },
        };
      }
      const a = rng.int(11, 99) / 10;
      const b = rng.int(2, 9) / (s >= 7 ? 10 : 1);
      const erg = runde(a * b, 3);
      return { frage: `${zahl(a)} · ${zahl(b)} = ___`, antwort: `**${zahl(erg)}**`, pruef: { art: 'term', term: `${a}*${b}`, erg } };
    });
    return rechenliste('Rechne mit Dezimalzahlen. Schreibe untereinander, Komma unter Komma.', r, 2);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.potenzen',
  fach: 'mathe',
  stufen: [8, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Potenzen, Wurzeln, Zehnerpotenzen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const r = eindeutig(10, (i) => {
      const art = i % (s >= 9 ? 5 : 4);
      if (art === 0) {
        const b = rng.int(2, 6);
        const e = rng.int(2, b <= 3 ? 6 : 4);
        return { frage: `${b}^{${e}} = ___`, antwort: `${b}^{${e}} = **${zahl(b ** e)}**`, pruef: { art: 'term', term: `${b}^${e}`, erg: b ** e } };
      }
      if (art === 1) {
        const w = rng.int(2, 20);
        return { frage: `√${w * w} = ___`, antwort: `√${w * w} = **${w}**`, pruef: { art: 'term', term: `sqrt(${w * w})`, erg: w } };
      }
      if (art === 2) {
        const m = rng.int(11, 99) / 10;
        const e = rng.int(3, 8);
        const erg = runde(m * 10 ** e, 0);
        return {
          frage: `Schreibe ohne Zehnerpotenz: ${zahl(m)} · 10^{${e}}`,
          antwort: `${zahl(m)} · 10^{${e}} = **${zahl(erg)}**`,
          pruef: { art: 'term', term: `${m}*10^${e}`, erg },
        };
      }
      if (art === 3) {
        const a = rng.int(2, 9);
        const m = rng.int(2, 5);
        const n = rng.int(2, 5);
        return {
          frage: `Fasse zusammen: ${a}^{${m}} · ${a}^{${n}} = ___`,
          antwort: `**${a}^{${m + n}}**`,
          pruef: { art: 'term', term: `${a}^${m}*${a}^${n}`, erg: a ** (m + n) },
        };
      }
      const e = rng.int(2, 5);
      const m = rng.int(11, 99) / 10;
      const erg = runde(m / 10 ** e, 8);
      return {
        frage: `Schreibe als Dezimalzahl: ${zahl(m)} · 10^{−${e}}`,
        antwort: `**${zahl(erg)}**`,
        pruef: { art: 'term', term: `${m}*10^(-${e})`, erg },
      };
    });
    return rechenliste('Berechne ohne Taschenrechner. Schreibe die Aufgaben ab.', r, 2);
  },
});
