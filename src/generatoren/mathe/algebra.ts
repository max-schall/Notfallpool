import { registriere } from '../../kern/registry';
import type { Niveau } from '../../kern/typen';
import { eindeutig, nachNiveau, rechenliste, zahl, zk, type Pruef, type Rechnung } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

/** Polynom in x: [c, x, x²] → „2x² − 3x + 5“ und ASCII. */
function poly(k: number[], v = 'x'): { text: string; ascii: string } {
  const teile: string[] = [];
  const ascii: string[] = [];
  for (let p = k.length - 1; p >= 0; p--) {
    const c = k[p]!;
    if (c === 0) continue;
    const betrag = Math.abs(c);
    const varTeil = p === 0 ? '' : p === 1 ? v : `${v}^{${p}}`;
    const zahlTeil = p > 0 && betrag === 1 ? '' : zahl(betrag);
    const vz = c < 0 ? '−' : '+';
    teile.push(teile.length === 0 ? `${c < 0 ? '−' : ''}${zahlTeil}${varTeil}` : ` ${vz} ${zahlTeil}${varTeil}`);
    ascii.push(`${c < 0 ? '-' : '+'}${betrag}${p === 0 ? '' : p === 1 ? `*${v}` : `*${v}^${p}`}`);
  }
  if (!teile.length) return { text: '0', ascii: '0' };
  return { text: teile.join(''), ascii: ascii.join('') };
}

/** „+ 3“ / „− 3“ für Terme */
const pm = (n: number) => (n < 0 ? `− ${zahl(-n)}` : `+ ${zahl(n)}`);
/** Koeffizient vor x: 1 → '', −1 → '−' */
const kx = (n: number, v = 'x') => (n === 1 ? v : n === -1 ? `−${v}` : `${zahl(n)}${v}`);

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.terme',
  fach: 'mathe',
  stufen: [7, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Terme vereinfachen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const arten = s <= 7 ? ['zusammen'] : s === 8 ? ['zusammen', 'klammer'] : ['klammer', 'binom', 'produkt'];
    const art = rng.waehle(arten);
    let r: Rechnung[];
    let auftrag: string;
    if (art === 'zusammen') {
      auftrag = 'Fasse zusammen. Sortiere zuerst: x zu x, Zahlen zu Zahlen.';
      r = eindeutig(8, () => {
        const a = rng.intOhne(-9, 9, [0]);
        const b = rng.int(-12, 12);
        const c = rng.intOhne(-9, 9, [0]);
        const d = rng.intOhne(-12, 12, [0]);
        const t = `${kx(a)} ${pm(b)} ${c < 0 ? '−' : '+'} ${kx(Math.abs(c))} ${pm(d)}`.replace(' + 0', '');
        const e = poly([b + d, a + c]);
        return {
          frage: `${t} = ___`,
          antwort: `${t} = **${e.text}**`,
          pruef: { art: 'termgleich', a: `${a}*x+(${b})+(${c})*x+(${d})`, b: e.ascii },
        };
      });
    } else if (art === 'klammer') {
      auftrag = 'Löse die Klammern auf und fasse zusammen.';
      r = eindeutig(8, () => {
        const f = rng.intOhne(-6, 6, [0, 1]);
        const a = rng.intOhne(-5, 5, [0]);
        const b = rng.intOhne(-9, 9, [0]);
        const c = rng.intOhne(-5, 5, [0]);
        const t = `${zahl(f)}(${kx(a)} ${pm(b)}) ${c < 0 ? '−' : '+'} ${kx(Math.abs(c))}`;
        const e = poly([f * b, f * a + c]);
        return {
          frage: `${t} = ___`,
          antwort: `${t} = **${e.text}**`,
          pruef: { art: 'termgleich', a: `(${f})*((${a})*x+(${b}))+(${c})*x`, b: e.ascii },
        };
      });
    } else if (art === 'binom') {
      auftrag = 'Multipliziere mit den binomischen Formeln aus.';
      r = eindeutig(8, (i) => {
        const a = rng.int(1, 4);
        const b = rng.int(1, 9);
        const typ = i % 3;
        if (typ === 0) {
          const e = poly([b * b, 2 * a * b, a * a]);
          return { frage: `(${kx(a)} + ${b})^{2} = ___`, antwort: `**${e.text}**`, pruef: { art: 'termgleich', a: `(${a}*x+${b})^2`, b: e.ascii } };
        }
        if (typ === 1) {
          const e = poly([b * b, -2 * a * b, a * a]);
          return { frage: `(${kx(a)} − ${b})^{2} = ___`, antwort: `**${e.text}**`, pruef: { art: 'termgleich', a: `(${a}*x-${b})^2`, b: e.ascii } };
        }
        const e = poly([-b * b, 0, a * a]);
        return {
          frage: `(${kx(a)} + ${b})(${kx(a)} − ${b}) = ___`,
          antwort: `**${e.text}**`,
          pruef: { art: 'termgleich', a: `(${a}*x+${b})*(${a}*x-${b})`, b: e.ascii },
        };
      });
    } else {
      auftrag = 'Multipliziere die Klammern aus: jedes Glied mit jedem.';
      r = eindeutig(8, () => {
        const a = rng.intOhne(-6, 6, [0]);
        const b = rng.intOhne(-6, 6, [0]);
        const e = poly([a * b, a + b, 1]);
        return {
          frage: `(x ${pm(a)})(x ${pm(b)}) = ___`,
          antwort: `**${e.text}**`,
          pruef: { art: 'termgleich', a: `(x+(${a}))*(x+(${b}))`, b: e.ascii },
        };
      });
    }
    return rechenliste(auftrag, r, 1);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.gleichungen',
  fach: 'mathe',
  stufen: [7, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Gleichungen lösen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const r = eindeutig(8, (i) => {
      const x = rng.int(-10, 12);
      const stufeArt = s <= 6 ? 0 : s === 7 ? i % 2 : s === 8 ? 1 + (i % 2) : 1 + (i % 3);
      if (stufeArt === 0) {
        // ax + b = d
        const a = rng.int(2, 9);
        const b = rng.int(-20, 20);
        const d = a * x + b;
        const links = `${kx(a)} ${pm(b)}`.replace(' + 0', '');
        return {
          frage: `${links} = ${zahl(d)}`,
          antwort: `${links} = ${zahl(d)}  →  **x = ${zahl(x)}**`,
          pruef: { art: 'gleichung', links: `${a}*x+(${b})`, rechts: String(d), loesungen: [{ x }] },
        };
      }
      if (stufeArt === 1) {
        // ax + b = cx + d
        const a = rng.intOhne(-9, 9, [0]);
        const c = rng.intOhne(-9, 9, [0, a]);
        const b = rng.int(-20, 20);
        const d = (a - c) * x + b;
        const t = `${kx(a)} ${pm(b)} = ${kx(c)} ${pm(d)}`.replace(/ \+ 0(?=\s|$)/g, '');
        return {
          frage: t,
          antwort: `${t}  →  **x = ${zahl(x)}**`,
          pruef: { art: 'gleichung', links: `${a}*x+(${b})`, rechts: `${c}*x+(${d})`, loesungen: [{ x }] },
        };
      }
      // f(x + b) = cx + d
      const f = rng.intOhne(-5, 6, [0, 1]);
      const b = rng.intOhne(-8, 8, [0]);
      const c = rng.intOhne(-6, 6, [0, f]);
      const d = f * (x + b) - c * x;
      const t = `${zahl(f)}(x ${pm(b)}) = ${kx(c)} ${pm(d)}`.replace(/ \+ 0(?=\s|$)/g, '');
      return {
        frage: t,
        antwort: `${t}  →  **x = ${zahl(x)}**`,
        pruef: { art: 'gleichung', links: `(${f})*(x+(${b}))`, rechts: `${c}*x+(${d})`, loesungen: [{ x }] },
      };
    });
    return rechenliste('Löse die Gleichungen. Schreibe jeden Schritt auf und mache die Probe.', r, 2);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.funktionen',
  fach: 'mathe',
  stufen: [8, 10],
  niveaus: ALLE,
  dauerMin: 20,
  typ: 'uebung',
  titel: 'Lineare Funktionen',
  generate(rng, niveau) {
    const m = rng.intOhne(-4, 4, [0]);
    const b = rng.int(-6, 6);
    const xs = [-2, -1, 0, 1, 2, 3];
    const f = (x: number) => m * x + b;
    const ft = `f(x) = ${kx(m)} ${pm(b)}`.replace(' + 0', '');
    const pruef: Pruef[] = xs.map((x) => ({ art: 'term', term: `${m}*(${x})+(${b})`, erg: f(x) }));
    const punktAufgaben: Rechnung[] = [];
    const anzahl = nachNiveau(niveau, 2, 3, 4);
    for (let i = 0; i < anzahl; i++) {
      const m2 = rng.intOhne(-5, 5, [0]);
      const b2 = rng.int(-8, 8);
      const x1 = rng.int(-4, 2);
      const x2 = x1 + rng.int(1, 4);
      const p1 = `P(${zahl(x1)} | ${zahl(m2 * x1 + b2)})`;
      const p2 = `Q(${zahl(x2)} | ${zahl(m2 * x2 + b2)})`;
      punktAufgaben.push({
        frage: `Gerade durch ${p1} und ${p2}:  m = ___,  b = ___`,
        antwort: `${p1}, ${p2}:  **m = ${zahl(m2)}**,  **b = ${zahl(b2)}**  →  y = ${kx(m2)} ${pm(b2)}`.replace(' + 0', ''),
        pruef: { art: 'term', term: `((${m2 * x2 + b2})-(${m2 * x1 + b2}))/((${x2})-(${x1}))`, erg: m2 },
      });
    }
    pruef.push(...punktAufgaben.map((p) => p.pruef));
    return {
      aufgabe: {
        auftrag: 'Übertrage die Wertetabelle ins Heft und fülle sie aus. Bestimme dann Steigung m und y-Achsenabschnitt b.',
        inhalt: [
          { t: 'text', text: `**1)**  ${ft}` },
          { t: 'tabelle', zeilen: [['x', ...xs.map((x) => zahl(x))], ['f(x)', ...xs.map(() => '')]] },
          { t: 'text', text: '**2)**  Bestimme die Gleichung y = mx + b:' },
          { t: 'liste', items: punktAufgaben.map((p) => p.frage) },
        ],
      },
      loesung: [
        { t: 'text', text: `**1)**  ${ft}` },
        { t: 'tabelle', zeilen: [['x', ...xs.map((x) => zahl(x))], ['f(x)', ...xs.map((x) => zahl(f(x)))]] },
        { t: 'liste', items: punktAufgaben.map((p) => p.antwort) },
      ],
      pruefung: pruef,
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.lgs',
  fach: 'mathe',
  stufen: [9, 10],
  niveaus: ['M', 'E'],
  dauerMin: 20,
  typ: 'uebung',
  titel: 'Lineare Gleichungssysteme',
  generate(rng, niveau) {
    const anzahl = nachNiveau(niveau, 3, 3, 4);
    const r: Rechnung[] = [];
    const pruef: Pruef[] = [];
    const gesehen = new Set<string>();
    while (r.length < anzahl) {
      const x = rng.int(-6, 8);
      const y = rng.int(-6, 8);
      let a1 = rng.intOhne(-5, 5, [0]);
      const b1 = rng.intOhne(-5, 5, [0]);
      let a2 = rng.intOhne(-5, 5, [0]);
      const b2 = rng.intOhne(-5, 5, [0]);
      if (niveau === 'M' && r.length === 0) {
        // Einsetzungsverfahren: y = …
        a1 = 1;
        a2 = rng.intOhne(-5, 5, [0]);
      }
      if (a1 * b2 - a2 * b1 === 0) continue;
      const c1 = a1 * x + b1 * y;
      const c2 = a2 * x + b2 * y;
      const g = (a: number, b: number, c: number) => `${kx(a)} ${b < 0 ? '−' : '+'} ${kx(Math.abs(b), 'y')} = ${zahl(c)}`;
      const frage = `I:  ${g(a1, b1, c1)}     II:  ${g(a2, b2, c2)}`;
      if (gesehen.has(frage)) continue;
      gesehen.add(frage);
      r.push({ frage, antwort: `${frage}  →  **x = ${zahl(x)},  y = ${zahl(y)}**`, pruef: { art: 'wahr', text: '', ok: true } });
      pruef.push(
        { art: 'gleichung', links: `${a1}*x+(${b1})*y`, rechts: String(c1), loesungen: [{ x, y }] },
        { art: 'gleichung', links: `${a2}*x+(${b2})*y`, rechts: String(c2), loesungen: [{ x, y }] },
      );
    }
    const erg = rechenliste('Löse die Gleichungssysteme. Wähle ein Verfahren: Einsetzen, Gleichsetzen oder Addieren.', r, 1);
    return { ...erg, pruefung: pruef };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.quadratisch',
  fach: 'mathe',
  stufen: [9, 10],
  niveaus: ['M', 'E'],
  dauerMin: 20,
  typ: 'uebung',
  titel: 'Quadratische Gleichungen',
  generate(rng, niveau) {
    const r = eindeutig(6, (i) => {
      const art = niveau === 'M' ? i % 3 : 1 + (i % 2);
      if (art === 0) {
        const w = rng.int(1, 12);
        const k = rng.int(1, 4);
        const t = `${k === 1 ? '' : zahl(k)}x^{2} = ${zahl(k * w * w)}`;
        return {
          frage: t,
          antwort: `${t}  →  **x = ${w}  oder  x = −${w}**`,
          pruef: { art: 'gleichung', links: `${k}*x^2`, rechts: String(k * w * w), loesungen: [{ x: w }, { x: -w }] },
        };
      }
      if (art === 1) {
        const a = rng.int(-9, 9);
        const b = rng.intOhne(-9, 9, [a]);
        const t = `(x ${pm(-a)})(x ${pm(-b)}) = 0`.replace('x + 0', 'x').replace('x − 0', 'x');
        return {
          frage: t,
          antwort: `${t}  →  **x = ${zahl(a)}  oder  x = ${zahl(b)}**`,
          pruef: { art: 'gleichung', links: `(x-(${a}))*(x-(${b}))`, rechts: '0', loesungen: [{ x: a }, { x: b }] },
        };
      }
      const a = rng.int(-9, 9);
      const b = rng.intOhne(-9, 9, [a]);
      const p = -(a + b);
      const q = a * b;
      const t = `x^{2} ${p === 0 ? '' : `${p < 0 ? '−' : '+'} ${kx(Math.abs(p))} `}${q === 0 ? '' : `${pm(q)} `}= 0`;
      return {
        frage: t,
        antwort: `${t}  →  **x = ${zahl(Math.min(a, b))}  oder  x = ${zahl(Math.max(a, b))}**`,
        pruef: { art: 'gleichung', links: `x^2+(${p})*x+(${q})`, rechts: '0', loesungen: [{ x: a }, { x: b }] },
      };
    });
    return rechenliste(
      niveau === 'M'
        ? 'Löse die Gleichungen. Denke daran: Es gibt oft zwei Lösungen!'
        : 'Löse die Gleichungen, z. B. mit der p-q-Formel oder durch Faktorisieren.',
      r,
      1,
    );
  },
});

export { poly, zk };
