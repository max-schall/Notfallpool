import { registriere } from '../../kern/registry';
import type { Niveau } from '../../kern/typen';
import { eindeutig, nachNiveau, rechenliste, runde, svg, zahl, type Pruef, type Rechnung } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

/** L-Form: großes Rechteck a×b, rechts oben fehlt ein Rechteck c×d. Beschriftet sind die vier Außenmaße. */
function lFormSvg(a: number, b: number, c: number, d: number): string {
  const s = Math.min(420 / a, 280 / b);
  const W = a * s;
  const H = b * s;
  const cw = c * s;
  const dh = d * s;
  const ox = 140;
  const oy = 60;
  const pfad = `M${ox} ${oy} L${ox + W - cw} ${oy} L${ox + W - cw} ${oy + dh} L${ox + W} ${oy + dh} L${ox + W} ${oy + H} L${ox} ${oy + H} Z`;
  const T = (x: number, y: number, t: string, anker = 'middle') =>
    `<text x="${x}" y="${y}" font-size="32" text-anchor="${anker}" fill="currentColor" stroke="none" font-weight="700">${t}</text>`;
  let t = `<path d="${pfad}" stroke-width="5"/>`;
  t += T(ox + W / 2, oy + H + 44, `${a} cm`);
  t += T(ox - 16, oy + H / 2 + 11, `${b} cm`, 'end');
  t += T(ox + (W - cw) / 2, oy - 16, `${a - c} cm`);
  t += T(ox + W + 14, oy + dh + (H - dh) / 2 + 11, `${b - d} cm`, 'start');
  return svg(ox + W + 140, oy + H + 70, t);
}

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.flaeche',
  fach: 'mathe',
  stufen: [3, 7],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'anwendung',
  titel: 'Umfang und Flächeninhalt',
  generate(rng, niveau, ctx) {
    const r: Rechnung[] = eindeutig(nachNiveau(niveau, 5, 4, 4), (i) => {
      const a = rng.int(2, ctx.stufe <= 4 ? 12 : 25);
      const b = rng.intOhne(2, ctx.stufe <= 4 ? 10 : 20, [a]);
      if (ctx.stufe <= 3 || i % 2 === 0) {
        return {
          frage: `Rechteck: a = ${a} cm, b = ${b} cm.  Umfang u = ___  ${ctx.stufe >= 4 ? 'Fläche A = ___' : ''}`.trim(),
          antwort: `u = 2 · ${a} cm + 2 · ${b} cm = **${2 * (a + b)} cm**${ctx.stufe >= 4 ? `;  A = ${a} cm · ${b} cm = **${a * b} cm²**` : ''}`,
          pruef: { art: 'term', term: `2*${a}+2*${b}`, erg: 2 * (a + b) },
        };
      }
      const flaeche = a * a;
      return {
        frage: `Ein Quadrat hat den Flächeninhalt ${flaeche} cm². Wie lang ist eine Seite? Wie groß ist der Umfang?`,
        antwort: `Seite **${a} cm**, Umfang **${4 * a} cm**`,
        pruef: { art: 'term', term: `4*sqrt(${flaeche})`, erg: 4 * a },
      };
    });
    const inhalt: import('../../kern/typen').Baustein[] = [{ t: 'liste', items: r.map((x) => x.frage) }];
    const loesung: import('../../kern/typen').Baustein[] = [{ t: 'liste', items: r.map((x) => x.antwort) }];
    const pruef: Pruef[] = r.map((x) => x.pruef);
    if (ctx.stufe >= 5 && niveau !== 'G') {
      const a = rng.int(8, 16);
      const b = rng.int(6, 12);
      const c = rng.int(2, a - 3);
      const d = rng.int(2, b - 2);
      const A = a * b - c * d;
      const u = 2 * (a + b);
      inhalt.push({
        t: 'spalten',
        links: [{ t: 'text', text: '**Zusammengesetzte Figur:** Berechne Fläche und Umfang der L-Form. Tipp: Berechne zuerst die fehlenden Seiten.' }],
        rechts: [{ t: 'svg', svg: lFormSvg(a, b, c, d), breite: 640 }],
      });
      loesung.push({
        t: 'text',
        text: `L-Form: fehlendes Stück ${c} cm × ${d} cm.  A = ${a} · ${b} − ${c} · ${d} = **${A} cm²**;  u = 2 · ${a} + 2 · ${b} = **${u} cm**`,
      });
      pruef.push({ art: 'term', term: `${a}*${b}-${c}*${d}`, erg: A }, { art: 'term', term: `2*(${a}+${b})`, erg: u });
    }
    return {
      aufgabe: {
        auftrag: 'Berechne. Schreibe die Rechnung mit Einheiten ins Heft. Tipp: Eine Skizze hilft!',
        inhalt,
      },
      loesung,
      pruefung: pruef,
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.winkel',
  fach: 'mathe',
  stufen: [5, 8],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Winkel berechnen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const arten = s <= 5 ? ['art', 'neben', 'voll'] : s === 6 ? ['art', 'neben', 'scheitel', 'dreieck'] : ['neben', 'scheitel', 'dreieck', 'viereck', 'gleichschenklig'];
    const r = eindeutig(8, (i) => {
      const art = arten[i % arten.length]!;
      switch (art) {
        case 'art': {
          const w = rng.waehle([rng.int(5, 85), 90, rng.int(95, 175), 180, rng.int(185, 355)]);
          const name = w < 90 ? 'spitzer Winkel' : w === 90 ? 'rechter Winkel' : w < 180 ? 'stumpfer Winkel' : w === 180 ? 'gestreckter Winkel' : 'überstumpfer Winkel';
          return { frage: `Welche Winkelart ist ${w}°?`, antwort: `${w}°: **${name}**`, pruef: { art: 'wahr', text: name, ok: true } };
        }
        case 'neben': {
          const a = rng.int(15, 165);
          return {
            frage: `Nebenwinkel: α = ${a}°.  Wie groß ist β?`,
            antwort: `β = 180° − ${a}° = **${180 - a}°**`,
            pruef: { art: 'term', term: `180-${a}`, erg: 180 - a },
          };
        }
        case 'voll': {
          const a = rng.int(20, 170);
          const b = rng.int(20, 340 - a - 20);
          return {
            frage: `Drei Winkel ergeben zusammen einen Vollwinkel. Zwei sind ${a}° und ${b}°. Wie groß ist der dritte?`,
            antwort: `360° − ${a}° − ${b}° = **${360 - a - b}°**`,
            pruef: { art: 'term', term: `360-${a}-${b}`, erg: 360 - a - b },
          };
        }
        case 'scheitel': {
          const a = rng.int(15, 165);
          return {
            frage: `Zwei Geraden schneiden sich. Ein Winkel ist ${a}°. Wie groß sind die anderen drei?`,
            antwort: `**${a}°** (Scheitelwinkel), **${180 - a}°** und **${180 - a}°** (Nebenwinkel)`,
            pruef: { art: 'term', term: `180-${a}`, erg: 180 - a },
          };
        }
        case 'dreieck': {
          const a = rng.int(20, 120);
          const b = rng.int(20, 160 - a);
          return {
            frage: `Dreieck: α = ${a}°, β = ${b}°.  γ = ___`,
            antwort: `γ = 180° − ${a}° − ${b}° = **${180 - a - b}°**`,
            pruef: { art: 'term', term: `180-${a}-${b}`, erg: 180 - a - b },
          };
        }
        case 'viereck': {
          const a = rng.int(50, 130);
          const b = rng.int(50, 130);
          const c = rng.int(50, Math.min(130, 360 - a - b - 30));
          return {
            frage: `Viereck: α = ${a}°, β = ${b}°, γ = ${c}°.  δ = ___`,
            antwort: `δ = 360° − ${a}° − ${b}° − ${c}° = **${360 - a - b - c}°**`,
            pruef: { art: 'term', term: `360-${a}-${b}-${c}`, erg: 360 - a - b - c },
          };
        }
        default: {
          const g = 2 * rng.int(10, 70);
          return {
            frage: `Gleichschenkliges Dreieck: Der Winkel an der Spitze ist ${g}°. Wie groß sind die beiden Basiswinkel?`,
            antwort: `(180° − ${g}°) : 2 = **${(180 - g) / 2}°**`,
            pruef: { art: 'term', term: `(180-${g})/2`, erg: (180 - g) / 2 },
          };
        }
      }
    });
    return rechenliste('Berechne die Winkel. Schreibe die Rechnung ins Heft.', r, 1, [
      { t: 'text', text: 'Merke: Winkelsumme im Dreieck 180°, im Viereck 360°. Nebenwinkel ergeben 180°.' },
    ]);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.koerper',
  fach: 'mathe',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'anwendung',
  titel: 'Volumen und Oberfläche',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const r = eindeutig(4, (i) => {
      const art = s <= 7 ? i % 2 : s <= 8 ? i % 3 : i % 4;
      if (art === 0) {
        const a = rng.int(2, 15);
        const b = rng.int(2, 12);
        const c = rng.int(2, 10);
        return {
          frage: `Quader: a = ${a} cm, b = ${b} cm, c = ${c} cm. Berechne das Volumen V.`,
          antwort: `V = ${a} · ${b} · ${c} = **${zahl(a * b * c)} cm³**`,
          pruef: { art: 'term', term: `${a}*${b}*${c}`, erg: a * b * c },
        };
      }
      if (art === 1) {
        const a = rng.int(2, 12);
        const b = rng.int(2, 10);
        const c = rng.int(2, 8);
        const O = 2 * (a * b + a * c + b * c);
        return {
          frage: `Quader: a = ${a} cm, b = ${b} cm, c = ${c} cm. Berechne die Oberfläche O.`,
          antwort: `O = 2 · (${a}·${b} + ${a}·${c} + ${b}·${c}) = **${zahl(O)} cm²**`,
          pruef: { art: 'term', term: `2*(${a}*${b}+${a}*${c}+${b}*${c})`, erg: O },
        };
      }
      if (art === 2) {
        const g = rng.int(3, 12);
        const h = rng.int(2, 10);
        const hk = rng.int(4, 15);
        const V = (g * h * hk) / 2;
        return {
          frage: `Dreiecksprisma: Grundseite des Dreiecks g = ${g} cm, Dreieckshöhe h = ${h} cm, Körperhöhe ${hk} cm. Volumen?`,
          antwort: `V = (${g} · ${h} : 2) · ${hk} = **${zahl(V)} cm³**`,
          pruef: { art: 'term', term: `${g}*${h}/2*${hk}`, erg: V },
        };
      }
      const rr = rng.int(1, 10);
      const h = rng.int(2, 20);
      const V = runde(3.14 * rr * rr * h, 2);
      return {
        frage: `Zylinder: r = ${rr} cm, h = ${h} cm. Berechne das Volumen (π ≈ 3,14).`,
        antwort: `V = 3,14 · ${rr}² · ${h} ≈ **${zahl(V)} cm³**`,
        pruef: { art: 'term', term: `pi*${rr}^2*${h}`, erg: V },
      };
    });
    return rechenliste('Berechne. Schreibe Formel, Rechnung und Einheit ins Heft.', r, 1, [
      { t: 'text', text: 'Formeln: Quader V = a · b · c   ·   Prisma V = G · h   ·   Zylinder V = π · r² · h' },
    ]);
  },
});

// ---------------------------------------------------------------------------
const TRIPEL = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [9, 12, 15],
  [7, 24, 25],
  [12, 16, 20],
  [20, 21, 29],
  [9, 40, 41],
  [15, 20, 25],
] as const;

registriere({
  id: 'mathe.pythagoras',
  fach: 'mathe',
  stufen: [8, 10],
  niveaus: ALLE,
  dauerMin: 20,
  typ: 'anwendung',
  titel: 'Satz des Pythagoras und Kreis',
  generate(rng, niveau) {
    const r: Rechnung[] = [];
    const tripel = rng.stichprobe(TRIPEL, 3);
    tripel.forEach(([a, b, c], i) => {
      const k = rng.int(1, 3);
      const [A, B, C] = [a * k, b * k, c * k];
      if (i === 1 && niveau !== 'G') {
        r.push({
          frage: `Rechtwinkliges Dreieck: Hypotenuse c = ${C} cm, Kathete a = ${A} cm. Wie lang ist b?`,
          antwort: `b = √(${C}² − ${A}²) = √${C * C - A * A} = **${B} cm**`,
          pruef: { art: 'term', term: `sqrt(${C}^2-${A}^2)`, erg: B },
        });
      } else {
        r.push({
          frage: `Rechtwinkliges Dreieck: Katheten a = ${A} cm und b = ${B} cm. Wie lang ist die Hypotenuse c?`,
          antwort: `c = √(${A}² + ${B}²) = √${A * A + B * B} = **${C} cm**`,
          pruef: { art: 'term', term: `sqrt(${A}^2+${B}^2)`, erg: C },
        });
      }
    });
    const [la, lb, lc] = rng.waehle(TRIPEL);
    const f = rng.int(1, 2);
    r.push({
      frage: `Eine Leiter ist ${lc * f} dm lang. Ihr Fuß steht ${la * f} dm von der Wand entfernt. In welcher Höhe lehnt sie an der Wand?`,
      antwort: `h = √(${lc * f}² − ${la * f}²) = **${lb * f} dm**`,
      pruef: { art: 'term', term: `sqrt(${lc * f}^2-${la * f}^2)`, erg: lb * f },
    });
    const rr = rng.int(2, 15);
    const u = runde(2 * 3.14 * rr, 2);
    const A = runde(3.14 * rr * rr, 2);
    r.push({
      frage: `Kreis mit r = ${rr} cm: Umfang und Flächeninhalt? (π ≈ 3,14)`,
      antwort: `u = 2 · 3,14 · ${rr} ≈ **${zahl(u)} cm**;  A = 3,14 · ${rr}² ≈ **${zahl(A)} cm²**`,
      pruef: { art: 'term', term: `pi*${rr}^2`, erg: A },
    });
    return rechenliste('Berechne. Fertige zu jeder Aufgabe eine kleine Skizze an.', r, 1, [
      { t: 'text', text: 'a² + b² = c²   (c ist die längste Seite, gegenüber vom rechten Winkel)' },
    ]);
  },
});
