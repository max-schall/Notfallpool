import { registriere } from '../../kern/registry';
import { eindeutig, rechenliste, svg, zahl, type Pruef, type Rechnung } from './_hilfen';

const ALLE = ['G', 'M', 'E'] as const;


// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.vergleichen',
  fach: 'mathe',
  stufen: [1, 3],
  niveaus: [...ALLE],
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Größer, kleiner oder gleich?',
  generate(rng, _n, ctx) {
    const g = [10, 20, 100][ctx.stufe - 1]!;
    const r = eindeutig(10, () => {
      const a1 = rng.int(1, g - 1);
      const a2 = rng.int(0, g - a1);
      const links = a1 + a2;
      const b = rng.chance(0.25) ? links : rng.int(Math.max(1, links - 4), Math.min(g, links + 4));
      const z = links < b ? '<' : links > b ? '>' : '=';
      return {
        frage: `${zahl(a1)} + ${zahl(a2)}  ___  ${zahl(b)}`,
        antwort: `${zahl(a1)} + ${zahl(a2)}  **${z}**  ${zahl(b)}`,
        pruef: { art: 'vergleich', a: `${a1}+${a2}`, b: String(b), zeichen: z },
      };
    });
    return {
      ...rechenliste('Setze <, > oder = ein. Schreibe in dein Heft.', r, 2, [
        { t: 'text', text: 'Erinnerung:  3 **<** 5   (3 ist kleiner als 5)' },
      ]),
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.verdoppeln',
  fach: 'mathe',
  stufen: [1, 3],
  niveaus: [...ALLE],
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Verdoppeln und halbieren',
  generate(rng, _n, ctx) {
    const g = [10, 50, 500][ctx.stufe - 1]!;
    const r = eindeutig(10, (i) => {
      if (i % 2 === 0) {
        const a = rng.int(1, g);
        return {
          frage: `Das Doppelte von ${zahl(a)}: ___`,
          antwort: `Das Doppelte von ${zahl(a)}: **${zahl(2 * a)}**`,
          pruef: { art: 'term', term: `2*${a}`, erg: 2 * a },
        };
      }
      const a = 2 * rng.int(1, g);
      return {
        frage: `Die Hälfte von ${zahl(a)}: ___`,
        antwort: `Die Hälfte von ${zahl(a)}: **${zahl(a / 2)}**`,
        pruef: { art: 'term', term: `${a}/2`, erg: a / 2 },
      };
    });
    return rechenliste('Rechne und schreibe in dein Heft.', r, 2);
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.einmaleins',
  fach: 'mathe',
  stufen: [2, 5],
  niveaus: [...ALLE],
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Einmaleins',
  generate(rng, niveau, ctx) {
    const reihen = ctx.stufe === 2 ? [2, 5, 10, 3, 4] : [2, 3, 4, 5, 6, 7, 8, 9, 10];
    const mitRest = ctx.stufe >= 4 && niveau !== 'G';
    const r = eindeutig(12, (i) => {
      const a = rng.waehle(reihen);
      const b = rng.int(1, 10);
      const art = i % 3;
      if (art === 0 || ctx.stufe === 2) {
        return {
          frage: `${a} · ${b} = ___`,
          antwort: `${a} · ${b} = **${a * b}**`,
          pruef: { art: 'term', term: `${a}*${b}`, erg: a * b },
        };
      }
      if (art === 1 || !mitRest) {
        return {
          frage: `${a * b} : ${a} = ___`,
          antwort: `${a * b} : ${a} = **${b}**`,
          pruef: { art: 'term', term: `${a * b}/${a}`, erg: b },
        };
      }
      const rest = rng.int(1, a - 1);
      const d = a * b + rest;
      return {
        frage: `${d} : ${a} = ___`,
        antwort: `${d} : ${a} = **${b} Rest ${rest}**`,
        pruef: { art: 'term', term: `${a}*${b}+${rest}`, erg: d },
      };
    });
    return rechenliste(
      mitRest ? 'Rechne im Kopf. Manchmal bleibt ein Rest. Schreibe nur die Ergebnisse auf.' : 'Rechne im Kopf. Schreibe nur die Ergebnisse auf.',
      r,
      3,
    );
  },
});

// ---------------------------------------------------------------------------
function mauerSvg(mauern: (number | null)[][][], breiteStein = 130): string {
  // mauern[k][zeile][i]; zeile 0 = unten
  const h = 74;
  let x0 = 0;
  let teile = '';
  let maxH = 0;
  for (const m of mauern) {
    const unten = m[0]!.length;
    const breite = unten * breiteStein;
    m.forEach((zeile, z) => {
      const y = (m.length - 1 - z) * h + 4;
      zeile.forEach((wert, i) => {
        const x = x0 + (z * breiteStein) / 2 + i * breiteStein + 4;
        teile += `<rect x="${x}" y="${y}" width="${breiteStein}" height="${h}" stroke-width="4"/>`;
        if (wert !== null)
          teile += `<text x="${x + breiteStein / 2}" y="${y + h / 2 + 15}" font-size="42" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">${zahl(wert)}</text>`;
      });
    });
    maxH = Math.max(maxH, m.length * h + 8);
    x0 += breite + 80;
  }
  return svg(x0 - 80 + 8, maxH, teile);
}

function baueMauer(unten: number[]): number[][] {
  const z: number[][] = [unten];
  while (z[z.length - 1]!.length > 1) {
    const l = z[z.length - 1]!;
    z.push(l.slice(1).map((v, i) => l[i]! + v));
  }
  return z;
}

registriere({
  id: 'mathe.zahlenmauer',
  fach: 'mathe',
  stufen: [1, 6],
  niveaus: [...ALLE],
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Zahlenmauern',
  generate(rng, niveau, ctx) {
    const stufe = ctx.stufe;
    const breite = stufe <= 1 ? 3 : 4;
    const spitzeMax = [20, 100, 1000, 1000, 10000, 10000][stufe - 1]!;
    const mauern: number[][][] = [];
    const versteckt: (number | null)[][][] = [];
    const pruef: Pruef[] = [];
    const anzahl = stufe <= 2 ? 2 : 3;
    for (let k = 0; k < anzahl; k++) {
      let m: number[][];
      do {
        const faktor = breite === 3 ? 4 : 8;
        const u = Array.from({ length: breite }, () => rng.int(1, Math.max(2, Math.floor(spitzeMax / faktor))));
        m = baueMauer(u);
      } while (m[m.length - 1]![0]! > spitzeMax);
      mauern.push(m);
      // Schwerer: ein unterer Stein fehlt, dafür ist die Spitze gegeben
      const rueckwaerts = (stufe >= 3 && k === anzahl - 1) || (niveau === 'E' && k > 0);
      const fehlt = rueckwaerts ? rng.int(0, breite - 1) : -1;
      versteckt.push(
        m.map((zeile, z) =>
          zeile.map((v, i) => {
            if (z === 0) return i === fehlt ? null : v;
            if (rueckwaerts && z === m.length - 1) return v;
            return null;
          }),
        ),
      );
      for (let z = 1; z < m.length; z++)
        m[z]!.forEach((v, i) => pruef.push({ art: 'term', term: `${m[z - 1]![i]}+${m[z - 1]![i + 1]}`, erg: v }));
    }
    return {
      aufgabe: {
        auftrag: 'Zeichne die Zahlenmauern ab und fülle sie aus. Zwei Steine nebeneinander ergeben zusammen den Stein darüber.',
        inhalt: [{ t: 'svg', svg: mauerSvg(versteckt), breite: anzahl === 2 ? 1100 : 1700 }],
      },
      loesung: [{ t: 'svg', svg: mauerSvg(mauern), breite: anzahl === 2 ? 1100 : 1700 }],
      pruefung: pruef,
    };
  },
});

// ---------------------------------------------------------------------------
function dreieckSvg(ecken: (number | null)[], seiten: (number | null)[]): string {
  // Klassisches Rechendreieck: drei Felder innen (oben, links, rechts), drei Zahlen außen an den Seiten.
  const T = (x: number, y: number, v: number | null) =>
    v === null
      ? `<rect x="${x - 55}" y="${y - 36}" width="110" height="62" rx="8" stroke-width="3" stroke-dasharray="8 6"/>`
      : `<text x="${x}" y="${y + 14}" font-size="44" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">${zahl(v)}</text>`;
  return svg(
    600,
    490,
    `<path d="M300 20 L560 410 L40 410 Z" stroke-width="5"/>
     <path d="M300 280 L170 215 M300 280 L430 215 M300 280 L300 410" stroke-width="4"/>` +
      T(300, 170, ecken[0]!) +
      T(185, 350, ecken[1]!) +
      T(415, 350, ecken[2]!) +
      T(95, 190, seiten[0]!) +
      T(300, 458, seiten[1]!) +
      T(505, 190, seiten[2]!),
  );
}

registriere({
  id: 'mathe.rechendreieck',
  fach: 'mathe',
  stufen: [1, 4],
  niveaus: [...ALLE],
  dauerMin: 10,
  typ: 'knobel',
  titel: 'Rechendreiecke',
  generate(rng, _n, ctx) {
    const g = [6, 30, 200, 500][ctx.stufe - 1]!;
    const aufgaben: string[] = [];
    const loesungen: string[] = [];
    const pruef: Pruef[] = [];
    for (let k = 0; k < 3; k++) {
      const e = [rng.int(1, g), rng.int(1, g), rng.int(1, g)];
      // Seiten: links = oben + links unten, unten = links + rechts unten, rechts = oben + rechts unten
      const s = [e[0]! + e[1]!, e[1]! + e[2]!, e[0]! + e[2]!];
      const schwer = k === 2 && ctx.stufe >= 2;
      aufgaben.push(schwer ? dreieckSvg([null, null, null], s) : dreieckSvg(e, [null, null, null]));
      loesungen.push(dreieckSvg(e, s));
      pruef.push({ art: 'term', term: `${e[0]}+${e[1]}`, erg: s[0]! });
    }
    const zeile = (arr: string[]) =>
      svg(1840, 490, arr.map((s, i) => s.replace('<svg', `<svg x="${i * 620}" width="600" height="490"`)).join(''));
    return {
      aufgabe: {
        auftrag:
          ctx.stufe >= 2
            ? 'Zeichne die Rechendreiecke ab. Außen steht die Summe der zwei Zahlen innen daneben. Beim letzten Dreieck musst du rückwärts denken!'
            : 'Zeichne die Rechendreiecke ab. Außen steht die Summe der zwei Zahlen innen daneben.',
        inhalt: [{ t: 'svg', svg: zeile(aufgaben), breite: 1650 }],
      },
      loesung: [{ t: 'svg', svg: zeile(loesungen), breite: 1650 }],
      pruefung: pruef,
    };
  },
});

// ---------------------------------------------------------------------------
function uhrSvg(h: number, m: number): string {
  let s = '<circle cx="150" cy="150" r="140" stroke-width="6"/>';
  for (let i = 0; i < 60; i++) {
    const w = (i * Math.PI) / 30;
    const r1 = i % 5 === 0 ? 118 : 128;
    s += `<line x1="${150 + r1 * Math.sin(w)}" y1="${150 - r1 * Math.cos(w)}" x2="${150 + 136 * Math.sin(w)}" y2="${150 - 136 * Math.cos(w)}" stroke-width="${i % 5 === 0 ? 5 : 2}"/>`;
  }
  for (let i = 1; i <= 12; i++) {
    const w = (i * Math.PI) / 6;
    s += `<text x="${150 + 90 * Math.sin(w)}" y="${150 - 90 * Math.cos(w) + 11}" font-size="32" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">${i}</text>`;
  }
  const wm = (m * Math.PI) / 30;
  const wh = (((h % 12) + m / 60) * Math.PI) / 6;
  s += `<line x1="150" y1="150" x2="${150 + 62 * Math.sin(wh)}" y2="${150 - 62 * Math.cos(wh)}" stroke-width="12"/>`;
  s += `<line x1="150" y1="150" x2="${150 + 112 * Math.sin(wm)}" y2="${150 - 112 * Math.cos(wm)}" stroke-width="6"/>`;
  s += '<circle cx="150" cy="150" r="9" fill="currentColor"/>';
  return svg(300, 300, s);
}

const zeit = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')} Uhr`;

registriere({
  id: 'mathe.uhr',
  fach: 'mathe',
  stufen: [2, 5],
  niveaus: [...ALLE],
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Die Uhr lesen',
  generate(rng, _n, ctx) {
    const schritt = ctx.stufe === 2 ? 30 : ctx.stufe === 3 ? 15 : 5;
    const uhren: { h: number; m: number }[] = [];
    while (uhren.length < 4) {
      const h = rng.int(1, 12);
      const m = rng.int(0, 60 / schritt - 1) * schritt;
      if (!uhren.some((u) => u.h === h && u.m === m)) uhren.push({ h, m });
    }
    const bild = svg(
      1360,
      320,
      uhren.map((u, i) => uhrSvg(u.h, u.m).replace('<svg', `<svg x="${i * 350}" width="300" height="300"`)).join('') +
        uhren
          .map(
            (_, i) =>
              `<text x="${i * 350 + 20}" y="40" font-size="40" fill="currentColor" stroke="none" font-weight="700">${'ABCD'[i]}</text>`,
          )
          .join(''),
    );
    const inhalt: import('../../kern/typen').Baustein[] = [{ t: 'svg', svg: bild, breite: ctx.stufe >= 4 ? 1250 : 1700 }];
    const loes: string[] = uhren.map((u, i) => `${'ABCD'[i]}: **${zeit(u.h, u.m)}** oder **${zeit(u.h + 12 === 24 ? 0 : u.h + 12, u.m)}**`);
    const pruef: Pruef[] = uhren.map((u) => ({ art: 'term', term: `${u.h}*60+${u.m}`, erg: u.h * 60 + u.m }));
    if (ctx.stufe >= 4) {
      const r: Rechnung[] = [];
      for (let i = 0; i < 2; i++) {
        const sh = rng.int(7, 15);
        const sm = rng.int(0, 11) * 5;
        const dauer = rng.int(2, 15) * 5 + (rng.chance(0.4) ? 60 : 0);
        const ende = sh * 60 + sm + dauer;
        r.push({
          frage: `Ein Film beginnt um ${zeit(sh, sm)} und dauert ${dauer} Minuten. Wann endet er?`,
          antwort: `Er endet um **${zeit(Math.floor(ende / 60), ende % 60)}**.`,
          pruef: { art: 'term', term: `${sh}*60+${sm}+${dauer}`, erg: ende },
        });
      }
      inhalt.push({ t: 'liste', items: r.map((x) => x.frage) });
      loes.push(...r.map((x) => x.antwort));
      pruef.push(...r.map((x) => x.pruef));
    }
    return {
      aufgabe: { auftrag: 'Wie spät ist es? Schreibe die Uhrzeiten in dein Heft.', inhalt },
      loesung: [{ t: 'liste', items: loes }],
      pruefung: pruef,
    };
  },
});

// ---------------------------------------------------------------------------
const STELLEN = ['E', 'Z', 'H', 'T', 'ZT', 'HT'];

registriere({
  id: 'mathe.stellenwert',
  fach: 'mathe',
  stufen: [2, 6],
  niveaus: [...ALLE],
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Stellenwerte und Runden',
  generate(rng, niveau, ctx) {
    const stellen = Math.min(6, ctx.stufe + (niveau === 'E' ? 1 : niveau === 'G' ? -1 : 0));
    const max = 10 ** Math.max(2, stellen) - 1;
    const art = rng.int(0, 2);
    const zahlen = Array.from({ length: 6 }, () => rng.int(Math.floor(max / 10) + 1, max));
    if (art === 0) {
      const r = eindeutig(6, (i) => {
        const z = zahlen[i] ?? rng.int(10, max);
        const ziffern = String(z).split('').reverse();
        const teile = ziffern.map((d, k) => `${d} ${STELLEN[k]}`).reverse().join(' + ');
        return {
          frage: `${zahl(z)} = ___`,
          antwort: `${zahl(z)} = **${teile}**`,
          pruef: { art: 'term', term: ziffern.map((d, k) => `${d}*${10 ** k}`).join('+'), erg: z },
        };
      });
      return rechenliste(
        'Zerlege die Zahlen in Stellenwerte. Beispiel: 352 = 3 H + 5 Z + 2 E',
        r,
        1,
        [{ t: 'text', text: 'HT = Hunderttausender, ZT = Zehntausender, T = Tausender, H = Hunderter, Z = Zehner, E = Einer' }],
      );
    }
    if (art === 1) {
      const auf = [10, 100, 1000].filter((a) => a * 10 <= max + 1);
      const r = eindeutig(8, () => {
        const z = rng.int(11, max);
        const a = rng.waehle(auf);
        const erg = Math.round(z / a) * a;
        const name = a === 10 ? 'Zehner' : a === 100 ? 'Hunderter' : 'Tausender';
        return {
          frage: `${zahl(z)} auf ${name}: ___`,
          antwort: `${zahl(z)} ≈ **${zahl(erg)}**`,
          pruef: { art: 'runden', zahl: z, auf: a, erg },
        };
      });
      return rechenliste('Runde die Zahlen. Bei 5, 6, 7, 8, 9 wird aufgerundet.', r, 2);
    }
    const sortiert = [...new Set(zahlen)].sort((a, b) => a - b);
    return {
      aufgabe: {
        auftrag: 'Ordne die Zahlen. Beginne mit der kleinsten. Schreibe sie mit < in dein Heft.',
        inhalt: [{ t: 'woerter', woerter: rng.mische(sortiert).map((z) => zahl(z)) }],
      },
      loesung: [{ t: 'text', text: sortiert.map((z) => zahl(z)).join('  <  ') }],
      pruefung: sortiert.slice(1).map((z, i) => ({ art: 'vergleich', a: String(sortiert[i]), b: String(z), zeichen: '<' }) as Pruef),
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.folgen',
  fach: 'mathe',
  stufen: [1, 7],
  niveaus: [...ALLE],
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Zahlenfolgen',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + (niveau === 'E' ? 1 : niveau === 'G' ? -1 : 0);
    const folgen: { zahlen: number[]; regel: string }[] = [];
    const arten = s <= 2 ? ['plus', 'minus'] : s <= 4 ? ['plus', 'minus', 'mal', 'wechsel'] : ['plus', 'minus', 'mal', 'wechsel', 'wachsend', 'quadrat'];
    const benutzt = new Set<string>();
    while (folgen.length < 5) {
      const art = rng.waehle(arten);
      if (benutzt.has(art) && benutzt.size < arten.length) continue;
      benutzt.add(art);
      const start = rng.int(1, s <= 1 ? 5 : s <= 2 ? 20 : 50);
      let z: number[] = [];
      let regel = '';
      if (art === 'plus') {
        const d = rng.int(2, s <= 1 ? 3 : s <= 3 ? 10 : 25);
        z = Array.from({ length: 7 }, (_, i) => start + i * d);
        regel = `immer + ${d}`;
      } else if (art === 'minus') {
        const d = rng.int(2, s <= 1 ? 2 : s <= 3 ? 9 : 15);
        const st = start + 6 * d;
        z = Array.from({ length: 7 }, (_, i) => st - i * d);
        regel = `immer − ${d}`;
      } else if (art === 'mal') {
        const f = rng.int(2, 3);
        const st = rng.int(1, 4);
        z = Array.from({ length: 7 }, (_, i) => st * f ** i);
        regel = `immer · ${f}`;
      } else if (art === 'wechsel') {
        const a = rng.int(3, 10);
        const b = rng.int(1, a - 1);
        z = [start];
        for (let i = 1; i < 7; i++) z.push(i % 2 ? z[i - 1]! + a : z[i - 1]! - b);
        regel = `abwechselnd + ${a} und − ${b}`;
      } else if (art === 'wachsend') {
        const d = rng.int(1, 3);
        z = [start];
        for (let i = 1; i < 7; i++) z.push(z[i - 1]! + i * d);
        regel = `der Abstand wächst: + ${d}, + ${2 * d}, + ${3 * d} …`;
      } else {
        const st = rng.int(1, 4);
        z = Array.from({ length: 7 }, (_, i) => (st + i) ** 2);
        regel = 'Quadratzahlen';
      }
      folgen.push({ zahlen: z, regel });
    }
    return {
      aufgabe: {
        auftrag: 'Wie geht es weiter? Schreibe jede Folge ab und ergänze die nächsten drei Zahlen.',
        inhalt: [{ t: 'liste', items: folgen.map((f) => `${f.zahlen.slice(0, 4).map((x) => zahl(x)).join(',  ')},  ___,  ___,  ___`) }],
      },
      loesung: [
        {
          t: 'liste',
          items: folgen.map((f) => `${f.zahlen.slice(0, 4).map((x) => zahl(x)).join(', ')}, **${f.zahlen.slice(4).map((x) => zahl(x)).join(', ')}**  (${f.regel})`),
        },
      ],
      pruefung: folgen.map((f) => ({ art: 'wahr', text: f.regel, ok: f.zahlen.length === 7 }) as Pruef),
    };
  },
});
