import { registriere } from '../../kern/registry';
import type { Rng } from '../../kern/rng';
import { bruch, bruchAscii, eindeutig, kgV, kuerze, nachNiveau, rechenliste, type Bruch, type Rechnung } from './_hilfen';

function zufallsBruch(rng: Rng, maxNenner: number, echt = true): Bruch {
  const n = rng.int(2, maxNenner);
  const z = echt ? rng.int(1, n - 1) : rng.int(1, 2 * n);
  return { z, n };
}

const add = (a: Bruch, b: Bruch, minus = false): Bruch =>
  kuerze({ z: a.z * b.n + (minus ? -1 : 1) * b.z * a.n, n: a.n * b.n });
const mul = (a: Bruch, b: Bruch): Bruch => kuerze({ z: a.z * b.z, n: a.n * b.n });
const div = (a: Bruch, b: Bruch): Bruch => kuerze({ z: a.z * b.n, n: a.n * b.z });

registriere({
  id: 'mathe.brueche',
  fach: 'mathe',
  stufen: [5, 8],
  niveaus: ['G', 'M', 'E'],
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Bruchrechnen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    // Aufgabenart nach Stufe: 5 kürzen/erweitern, 6 gleichnamig/ungleichnamig addieren, 7+ auch mal/geteilt
    const arten = s <= 5 ? ['kuerzen', 'erweitern', 'vergleich'] : s === 6 ? ['kuerzen', 'gleichnamig', 'ungleichnamig', 'vergleich'] : ['ungleichnamig', 'mal', 'geteilt', 'vergleich', 'kuerzen'];
    const art = rng.waehle(arten);
    const maxN = nachNiveau(niveau, 8, 10, 12);
    let r: Rechnung[];
    let auftrag: string;
    switch (art) {
      case 'kuerzen':
        auftrag = 'Kürze so weit wie möglich. Schreibe die Aufgaben ab.';
        r = eindeutig(10, () => {
          const grund = kuerze(zufallsBruch(rng, maxN));
          const f = rng.int(2, 9);
          const b = { z: grund.z * f, n: grund.n * f };
          return {
            frage: `${bruch(b)} = ___`,
            antwort: `${bruch(b)} = **${bruch(grund)}**`,
            pruef: { art: 'term', term: bruchAscii(b), erg: bruchAscii(grund) },
          };
        });
        break;
      case 'erweitern':
        auftrag = 'Erweitere auf den angegebenen Nenner. Schreibe die Aufgaben ab.';
        r = eindeutig(10, () => {
          const b = kuerze(zufallsBruch(rng, 10));
          const f = rng.int(2, 8);
          const ziel = { z: b.z * f, n: b.n * f };
          return {
            frage: `${bruch(b)} = [[___/${ziel.n}]]`,
            antwort: `${bruch(b)} = **[[${ziel.z}/${ziel.n}]]**`,
            pruef: { art: 'term', term: bruchAscii(b), erg: bruchAscii(ziel) },
          };
        });
        break;
      case 'vergleich':
        auftrag = 'Setze <, > oder = ein. Tipp: Mache die Brüche gleichnamig.';
        r = eindeutig(10, () => {
          const a = zufallsBruch(rng, maxN);
          const b = rng.chance(0.15) ? { z: a.z * 2, n: a.n * 2 } : zufallsBruch(rng, maxN);
          const d = a.z * b.n - b.z * a.n;
          const z = d < 0 ? '<' : d > 0 ? '>' : '=';
          return {
            frage: `${bruch(a)}  ___  ${bruch(b)}`,
            antwort: `${bruch(a)}  **${z}**  ${bruch(b)}`,
            pruef: { art: 'vergleich', a: bruchAscii(a), b: bruchAscii(b), zeichen: z },
          };
        });
        break;
      case 'gleichnamig':
        auftrag = 'Addiere oder subtrahiere. Kürze das Ergebnis, wenn möglich.';
        r = eindeutig(10, (i) => {
          const n = rng.int(3, 12);
          const a = { z: rng.int(1, n - 1), n };
          const minus = i % 2 === 1;
          const b = { z: minus ? rng.int(1, a.z) : rng.int(1, n - 1), n };
          const e = add(a, b, minus);
          return {
            frage: `${bruch(a)} ${minus ? '−' : '+'} ${bruch(b)} = ___`,
            antwort: `${bruch(a)} ${minus ? '−' : '+'} ${bruch(b)} = **${bruch(e)}**`,
            pruef: { art: 'term', term: `${bruchAscii(a)}${minus ? '-' : '+'}${bruchAscii(b)}`, erg: bruchAscii(e) },
          };
        });
        break;
      case 'ungleichnamig':
        auftrag = 'Mache gleichnamig und rechne. Kürze das Ergebnis.';
        r = eindeutig(10, (i) => {
          const a = zufallsBruch(rng, maxN);
          let b = zufallsBruch(rng, maxN);
          if (b.n === a.n) b = { z: b.z, n: b.n + 1 > maxN ? b.n - 1 : b.n + 1 };
          if (b.z >= b.n) b = { z: b.n - 1, n: b.n };
          const minus = i % 2 === 1 && a.z * b.n > b.z * a.n;
          const e = add(a, b, minus);
          return {
            frage: `${bruch(a)} ${minus ? '−' : '+'} ${bruch(b)} = ___`,
            antwort: `Hauptnenner ${kgV(a.n, b.n)}:  **${bruch(e)}**`,
            pruef: { art: 'term', term: `${bruchAscii(a)}${minus ? '-' : '+'}${bruchAscii(b)}`, erg: bruchAscii(e) },
          };
        });
        break;
      case 'mal':
        auftrag = 'Multipliziere: Zähler mal Zähler, Nenner mal Nenner. Kürze vorher, wenn möglich.';
        r = eindeutig(10, () => {
          const a = zufallsBruch(rng, maxN);
          const b = zufallsBruch(rng, maxN);
          const e = mul(a, b);
          return {
            frage: `${bruch(a)} · ${bruch(b)} = ___`,
            antwort: `${bruch(a)} · ${bruch(b)} = **${bruch(e)}**`,
            pruef: { art: 'term', term: `${bruchAscii(a)}*(${bruchAscii(b)})`, erg: bruchAscii(e) },
          };
        });
        break;
      default:
        auftrag = 'Dividiere: Multipliziere mit dem Kehrwert. Kürze das Ergebnis.';
        r = eindeutig(10, () => {
          const a = zufallsBruch(rng, maxN);
          const b = zufallsBruch(rng, maxN);
          const e = div(a, b);
          return {
            frage: `${bruch(a)} : ${bruch(b)} = ___`,
            antwort: `${bruch(a)} : ${bruch(b)} = **${bruch(e)}**`,
            pruef: { art: 'term', term: `${bruchAscii(a)}/(${bruchAscii(b)})`, erg: bruchAscii(e) },
          };
        });
    }
    return rechenliste(auftrag, r, 2);
  },
});
