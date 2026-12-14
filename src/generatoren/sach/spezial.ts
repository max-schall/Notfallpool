/**
 * Besondere Generatoren für einzelne Sachfächer (Daten werden berechnet, nicht aus einer Bank gelesen):
 * Klimadiagramm (Geographie), Binärzahlen und Caesar-Verschlüsselung (Informatik), Zeitstrahl (Geschichte).
 */
import { registriere } from '../../kern/registry';
import type { Rng } from '../../kern/rng';
import type { Baustein, Niveau } from '../../kern/typen';
import { esc, svg } from '../mathe/_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];
const MONATE = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONATSNAMEN = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

// ---------------------------------------------------------------------------
// Geographie: Klimadiagramm mit ausgedachten Werten
// ---------------------------------------------------------------------------
export interface Klimatyp {
  id: string;
  zone: string;
  merkmal: string;
  temp: number[];
  nied: number[];
}

/** Grobe, typische Verläufe (Nordhalbkugel). Die Werte im Diagramm werden daraus leicht verändert. */
export const KLIMATYPEN: Klimatyp[] = [
  {
    id: 'gemaessigt',
    zone: 'gemäßigtes Klima (wie in Mitteleuropa)',
    merkmal: 'milde Sommer, kühle Winter, Niederschlag das ganze Jahr',
    temp: [1, 2, 5, 9, 13, 16, 18, 18, 14, 10, 5, 2],
    nied: [55, 45, 50, 50, 65, 75, 75, 70, 55, 55, 60, 60],
  },
  {
    id: 'regenwald',
    zone: 'tropisches Regenwaldklima',
    merkmal: 'das ganze Jahr heiß, sehr viel Niederschlag',
    temp: [26, 26, 27, 27, 27, 26, 26, 26, 27, 27, 27, 26],
    nied: [250, 260, 280, 270, 220, 180, 160, 170, 200, 230, 240, 260],
  },
  {
    id: 'wueste',
    zone: 'Wüstenklima',
    merkmal: 'heiß, fast kein Niederschlag',
    temp: [14, 16, 20, 24, 28, 31, 33, 33, 30, 26, 20, 15],
    nied: [10, 5, 5, 0, 0, 0, 0, 0, 0, 0, 5, 15],
  },
  {
    id: 'mittelmeer',
    zone: 'Mittelmeerklima',
    merkmal: 'heiße, trockene Sommer und milde, feuchte Winter',
    temp: [10, 11, 13, 16, 20, 24, 27, 27, 23, 19, 14, 11],
    nied: [90, 80, 60, 40, 20, 5, 0, 5, 25, 60, 90, 100],
  },
  {
    id: 'polar',
    zone: 'Polar- bzw. Tundrenklima',
    merkmal: 'sehr lange, kalte Winter, kurzer kühler Sommer, wenig Niederschlag',
    temp: [-25, -25, -22, -14, -3, 5, 9, 7, 1, -9, -18, -22],
    nied: [15, 10, 10, 10, 15, 25, 35, 35, 25, 20, 15, 15],
  },
  {
    id: 'savanne',
    zone: 'wechselfeuchtes Tropenklima (Savanne)',
    merkmal: 'immer warm, eine Regenzeit und eine Trockenzeit',
    temp: [25, 27, 29, 30, 29, 27, 26, 26, 27, 27, 26, 25],
    nied: [0, 5, 10, 40, 90, 150, 220, 240, 160, 50, 5, 0],
  },
];

const ORTE = ['Ort A', 'Ort B', 'Ort C', 'Ort D', 'Ort E', 'Ort F'];

function indexMax(a: number[]): number {
  return a.indexOf(Math.max(...a));
}
function indexMin(a: number[]): number {
  return a.indexOf(Math.min(...a));
}
function eindeutig(a: number[], i: number): boolean {
  return a.filter((x) => x === a[i]).length === 1;
}

export function klimadaten(rng: Rng, typ: Klimatyp): { temp: number[]; nied: number[] } {
  for (let v = 0; v < 500; v++) {
    const temp = typ.temp.map((t) => t + rng.int(-1, 1));
    const nied = typ.nied.map((n) => Math.max(0, Math.round((n * (0.85 + rng.zahl() * 0.3)) / 5) * 5));
    if (eindeutig(temp, indexMax(temp)) && eindeutig(temp, indexMin(temp)) && eindeutig(nied, indexMax(nied))) return { temp, nied };
  }
  throw new Error('Klimadaten: keine eindeutigen Extremwerte gefunden');
}

function klimaSvg(ort: string, temp: number[], nied: number[]): string {
  const B = 1000;
  const H = 520;
  const x0 = 110;
  const x1 = B - 110;
  const yOben = 70;
  const yUnten = 450;
  const tMin = Math.min(-10, Math.floor(Math.min(...temp) / 10) * 10);
  const tMax = Math.max(30, Math.ceil(Math.max(...temp) / 10) * 10);
  const nMax = Math.max(100, Math.ceil(Math.max(...nied) / 50) * 50);
  const yT = (t: number) => yUnten - ((t - tMin) / (tMax - tMin)) * (yUnten - yOben);
  const yN = (n: number) => yUnten - (n / nMax) * (yUnten - yOben);
  const bw = (x1 - x0) / 12;
  let s = `<text x="${B / 2}" y="34" font-size="30" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">${esc(ort)} (ausgedachte Werte)</text>`;
  // Gitter + linke Achse (Temperatur)
  for (let t = tMin; t <= tMax; t += 10) {
    const y = yT(t);
    s += `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke-width="1.5" stroke-dasharray="4 6" opacity="0.5"/>`;
    s += `<text x="${x0 - 12}" y="${y + 9}" font-size="24" text-anchor="end" fill="currentColor" stroke="none">${t}</text>`;
  }
  const nSchritt = nMax <= 100 ? 20 : nMax <= 200 ? 50 : 100;
  for (let n = 0; n <= nMax; n += nSchritt)
    s += `<text x="${x1 + 12}" y="${yN(n) + 9}" font-size="24" fill="currentColor" stroke="none">${n}</text>`;
  s += `<text x="${x0 - 12}" y="${yOben - 26}" font-size="24" text-anchor="end" fill="currentColor" stroke="none" font-weight="700">°C</text>`;
  s += `<text x="${x1 + 12}" y="${yOben - 26}" font-size="24" fill="currentColor" stroke="none" font-weight="700">mm</text>`;
  // Niederschlag: Balken
  nied.forEach((n, i) => {
    const x = x0 + i * bw + bw * 0.15;
    const y = yN(n);
    if (n > 0) s += `<rect x="${x}" y="${y}" width="${bw * 0.7}" height="${yUnten - y}" fill="currentColor" fill-opacity="0.25" stroke-width="2"/>`;
    s += `<text x="${x0 + i * bw + bw / 2}" y="${yUnten + 34}" font-size="24" text-anchor="middle" fill="currentColor" stroke="none">${MONATE[i]}</text>`;
  });
  // Temperatur: Linie mit Punkten
  const punkte = temp.map((t, i) => `${x0 + i * bw + bw / 2},${yT(t)}`).join(' ');
  s += `<polyline points="${punkte}" stroke-width="6" stroke-linejoin="round"/>`;
  temp.forEach((t, i) => (s += `<circle cx="${x0 + i * bw + bw / 2}" cy="${yT(t)}" r="8" fill="currentColor"/>`));
  if (tMin < 0) s += `<line x1="${x0}" y1="${yT(0)}" x2="${x1}" y2="${yT(0)}" stroke-width="3"/>`;
  s += `<line x1="${x0}" y1="${yUnten}" x2="${x1}" y2="${yUnten}" stroke-width="4"/>`;
  s += `<line x1="${x0}" y1="${yUnten}" x2="${x0}" y2="${yOben - 10}" stroke-width="4"/><line x1="${x1}" y1="${yUnten}" x2="${x1}" y2="${yOben - 10}" stroke-width="4"/>`;
  return svg(B, H, s);
}

registriere({
  id: 'geographie.klimadiagramm',
  fach: 'geographie',
  stufen: [5, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'anwendung',
  titel: 'Klimadiagramm lesen',
  budget: 1,
  generate(rng, niveau, ctx) {
    const [typ] = ctx.ziehe('klimatyp', KLIMATYPEN, 1, 1);
    const { temp, nied } = klimadaten(rng, typ!);
    const ort = rng.waehle(ORTE);
    const warm = indexMax(temp);
    const kalt = indexMin(temp);
    const nass = indexMax(nied);
    const spanne = temp[warm]! - temp[kalt]!;
    const summe = nied.reduce((a, b) => a + b, 0);
    const fragen: { f: string; a: string }[] = [
      { f: 'Welcher Monat ist am wärmsten? Wie warm ist es dann?', a: `**${MONATSNAMEN[warm]}** mit **${temp[warm]} °C**` },
      { f: 'Welcher Monat ist am kältesten? Wie kalt ist es dann?', a: `**${MONATSNAMEN[kalt]}** mit **${temp[kalt]} °C**` },
      { f: 'In welchem Monat fällt der meiste Niederschlag? Wie viel?', a: `**${MONATSNAMEN[nass]}** mit **${nied[nass]} mm**` },
    ];
    if (niveau !== 'G' || ctx.stufe >= 7)
      fragen.push({ f: 'Wie groß ist der Unterschied zwischen dem wärmsten und dem kältesten Monat?', a: `${temp[warm]} − ${temp[kalt]! < 0 ? `(${temp[kalt]})` : temp[kalt]} = **${spanne} °C**` });
    if (niveau === 'E') fragen.push({ f: 'Wie viel Niederschlag fällt im ganzen Jahr? (Addiere.)', a: `**${summe} mm**` });
    const optionen = rng.mische([typ!, ...rng.stichprobe(KLIMATYPEN.filter((k) => k.id !== typ!.id), 2)]);
    fragen.push({
      f: `Welches Klima passt? ${optionen.map((o, i) => `(${'ABC'[i]}) ${o.zone}`).join('  ')}`,
      a: `**${'ABC'[optionen.indexOf(typ!)]}: ${typ!.zone}** – ${typ!.merkmal}`,
    });
    return {
      aufgabe: {
        zusatz: 'Schnell fertig? Beschreibe das Klima des Ortes in zwei Sätzen. Wann würdest du dort Urlaub machen?',
        auftrag: 'Lies das Klimadiagramm: Die Linie zeigt die Temperatur (°C, links), die Balken zeigen den Niederschlag (mm, rechts). Beantworte die Fragen im Heft.',
        inhalt: [
          {
            t: 'spalten',
            links: [{ t: 'svg', svg: klimaSvg(ort, temp, nied), breite: 900 }],
            rechts: [{ t: 'liste', items: fragen.map((x) => x.f) }],
          },
        ],
      },
      loesung: [{ t: 'liste', items: fragen.map((x) => x.a) }],
      pruefung: [
        { art: 'term', term: `${temp[warm]}-(${temp[kalt]})`, erg: spanne },
        { art: 'term', term: nied.join('+'), erg: summe },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
// Informatik: Binärzahlen
// ---------------------------------------------------------------------------
export function binaer(n: number, stellen = 0): string {
  return n.toString(2).padStart(stellen, '0');
}

registriere({
  id: 'informatik.binaer',
  fach: 'informatik',
  stufen: [7, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Binärzahlen',
  generate(rng, niveau) {
    const bits = niveau === 'G' ? 4 : niveau === 'M' ? 6 : 8;
    const max = 2 ** bits - 1;
    const zahlen = new Set<number>();
    while (zahlen.size < 6) zahlen.add(rng.int(3, max));
    const liste = [...zahlen];
    const zuDez = liste.slice(0, 3);
    const zuBin = liste.slice(3);
    const werte = Array.from({ length: bits }, (_, i) => 2 ** (bits - 1 - i));
    const aufgaben = [
      ...zuDez.map((n) => `Binär **${binaer(n)}** → dezimal?`),
      ...zuBin.map((n) => `Dezimal **${n}** → binär?`),
    ];
    const zerlege = (n: number) =>
      werte
        .filter((w) => n & w)
        .map(String)
        .join(' + ');
    const inhalt: Baustein[] = [
      { t: 'tabelle', kopf: werte.map(String), zeilen: [werte.map(() => ' ')] },
      { t: 'liste', items: aufgaben },
    ];
    if (niveau === 'E') {
      inhalt.push({ t: 'text', text: `Zusatz: Wie viele verschiedene Zahlen kann man mit ${bits} Bit darstellen?` });
      return {
        aufgabe: { auftrag: 'Rechne um. Die Stellenwerttafel hilft dir: Jede Stelle ist doppelt so viel wert wie die rechts daneben.', zusatz: 'Schnell fertig? Schreibe dein Alter und dein Geburtsjahr als Binärzahl.', inhalt },
        loesung: [
          {
            t: 'liste',
            items: [...zuDez.map((n) => `${binaer(n)} = ${zerlege(n)} = **${n}**`), ...zuBin.map((n) => `${n} = ${zerlege(n)} → **${binaer(n)}**`), `Zusatz: 2^{${bits}} = **${2 ** bits}** Zahlen (0 bis ${max})`],
          },
        ],
        pruefung: [...liste.map((n) => ({ art: 'wahr' as const, text: binaer(n), ok: parseInt(binaer(n), 2) === n })), { art: 'term', term: `2^${bits}`, erg: 2 ** bits }],
      };
    }
    return {
      aufgabe: { auftrag: 'Rechne um. Die Stellenwerttafel hilft dir: Jede Stelle ist doppelt so viel wert wie die rechts daneben.', zusatz: 'Schnell fertig? Schreibe dein Alter und dein Geburtsjahr als Binärzahl.', inhalt },
      loesung: [{ t: 'liste', items: [...zuDez.map((n) => `${binaer(n)} = ${zerlege(n)} = **${n}**`), ...zuBin.map((n) => `${n} = ${zerlege(n)} → **${binaer(n)}**`)] }],
      pruefung: liste.map((n) => ({ art: 'wahr' as const, text: binaer(n), ok: parseInt(binaer(n), 2) === n })),
    };
  },
});

// ---------------------------------------------------------------------------
// Informatik: Caesar-Verschlüsselung
// ---------------------------------------------------------------------------
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function caesar(text: string, k: number): string {
  return text.replace(/[A-Z]/g, (c) => ABC[(ABC.indexOf(c) + k + 26) % 26]!);
}

/** Kurze, unverfängliche Botschaften ohne Umlaute. */
export const BOTSCHAFTEN = [
  'TREFFPUNKT AM BRUNNEN',
  'DER SCHATZ LIEGT UNTER DER BANK',
  'HEUTE KEINE HAUSAUFGABEN',
  'DAS PASSWORT IST GEHEIM',
  'WIR SEHEN UNS IN DER PAUSE',
  'DIE BIBLIOTHEK HAT OFFEN',
  'MORGEN GIBT ES PIZZA',
  'ALLE TREFFEN SICH IM PARK',
  'DER BUS KOMMT SPAETER',
  'INFORMATIK MACHT SPASS',
  'DIE KATZE SCHLAEFT AUF DEM SOFA',
  'SIEBEN ZWERGE UND EIN APFEL',
  'BRINGT EURE TURNSCHUHE MIT',
  'DER KUCHEN STEHT IM REGAL',
  'ACHTUNG DER TEST BEGINNT',
  'WIR BAUEN EINEN ROBOTER',
  'DIE LOESUNG IST VIERZIG',
  'KEINE ANGST VOR BITS',
  'DER SCHLUESSEL LIEGT IM SCHRANK',
  'HALLO AUS DEM COMPUTERRAUM',
].map((text, i) => ({ id: `caesar-${i + 1}`, text }));

registriere({
  id: 'informatik.caesar',
  fach: 'informatik',
  stufen: [7, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Geheimschrift: Caesar',
  budget: 2,
  generate(rng, niveau, ctx) {
    const [klar, geheim] = ctx.ziehe('botschaften', BOTSCHAFTEN, 2, 2);
    const k = rng.int(2, 12);
    const k2 = niveau === 'E' ? rng.int(3, 23) : k;
    const verschluesselt = caesar(geheim!.text, k2);
    const inhalt: Baustein[] = [];
    if (niveau !== 'E')
      inhalt.push({
        t: 'tabelle',
        zeilen: [ABC.slice(0, 13), ABC.slice(13)].flatMap((teil) => [
          ['klar', ...teil.split('')],
          ['geheim', ...teil.split('').map((c) => `**${caesar(c, k)}**`)],
        ]),
      });
    inhalt.push({
      t: 'liste',
      items: [
        `Verschlüssele mit Verschiebung **${k}**: ${klar!.text}`,
        niveau === 'E'
          ? `Knacke diese Botschaft (Verschiebung unbekannt – Tipp: Der häufigste Buchstabe im Deutschen ist E): **${verschluesselt}**`
          : `Entschlüssele: **${verschluesselt}**`,
      ],
    });
    if (niveau !== 'G') inhalt.push({ t: 'text', text: 'Zusatz: Warum ist die Caesar-Verschlüsselung heute nicht mehr sicher?' });
    return {
      aufgabe: {
        zusatz: 'Schnell fertig? Verschlüssele deinen Vornamen und lass die Person neben dir raten.',
        auftrag: 'Bei der Caesar-Verschlüsselung wird jeder Buchstabe um gleich viele Stellen im Alphabet verschoben. Nach Z geht es wieder bei A weiter.',
        inhalt,
      },
      loesung: [
        {
          t: 'liste',
          items: [
            `${klar!.text} → **${caesar(klar!.text, k)}**`,
            `${verschluesselt} → **${geheim!.text}**${niveau === 'E' ? ` (Verschiebung ${k2})` : ''}`,
            ...(niveau !== 'G' ? ['Es gibt nur 25 Möglichkeiten – man kann alle ausprobieren. Außerdem verrät die Buchstabenhäufigkeit den Schlüssel.'] : []),
          ],
        },
      ],
      pruefung: [
        { art: 'wahr', text: 'hin-zurueck', ok: caesar(caesar(klar!.text, k), -k) === klar!.text },
        { art: 'wahr', text: 'entschluesselt', ok: caesar(verschluesselt, -k2) === geheim!.text },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
// Geschichte: Zeitstrahl
// ---------------------------------------------------------------------------
export interface Ereignis {
  id: string;
  /** negativ = vor Christus */
  jahr: number;
  text: string;
  stufen: [number, number];
  /** ungefähre Jahresangabe („um 1450“) */
  um?: boolean;
}

const E = (jahr: number, text: string, stufen: [number, number] = [5, 10], um = false) => ({ jahr, text, stufen, ...(um ? { um } : {}) });
export const EREIGNISSE: Ereignis[] = [
  E(-2600, 'Bau der großen Pyramiden von Gizeh', [5, 10], true),
  E(-776, 'Erste überlieferte Olympische Spiele in Olympia'),
  E(-753, 'Gründung Roms (der Sage nach)'),
  E(-44, 'Ermordung Julius Caesars'),
  E(9, 'Schlacht im Teutoburger Wald'),
  E(79, 'Ausbruch des Vesuvs zerstört Pompeji'),
  E(476, 'Ende des Weströmischen Reiches'),
  E(800, 'Kaiserkrönung Karls des Großen'),
  E(1096, 'Beginn des ersten Kreuzzugs'),
  E(1347, 'Die Pest erreicht Europa'),
  E(1450, 'Gutenberg entwickelt den Buchdruck', [5, 10], true),
  E(1492, 'Kolumbus erreicht Amerika'),
  E(1517, 'Luthers 95 Thesen'),
  E(1525, 'Bauernkrieg in Süddeutschland'),
  E(1618, 'Beginn des Dreißigjährigen Krieges'),
  E(1648, 'Westfälischer Frieden'),
  E(1769, 'James Watt lässt seine verbesserte Dampfmaschine patentieren'),
  E(1776, 'Unabhängigkeitserklärung der USA'),
  E(1789, 'Beginn der Französischen Revolution'),
  E(1817, 'Karl Drais fährt mit seiner Laufmaschine'),
  E(1835, 'Erste Eisenbahn in Deutschland (Nürnberg–Fürth)'),
  E(1848, 'Revolution in Deutschland, Nationalversammlung in Frankfurt'),
  E(1871, 'Gründung des Deutschen Kaiserreichs'),
  E(1886, 'Carl Benz meldet sein Automobil zum Patent an'),
  E(1914, 'Beginn des Ersten Weltkriegs', [7, 10]),
  E(1918, 'Ende des Ersten Weltkriegs', [7, 10]),
  E(1919, 'Frauen wählen in Deutschland zum ersten Mal', [7, 10]),
  E(1933, 'Die Nationalsozialisten kommen an die Macht', [8, 10]),
  E(1939, 'Beginn des Zweiten Weltkriegs', [8, 10]),
  E(1945, 'Ende des Zweiten Weltkriegs in Europa', [8, 10]),
  E(1949, 'Gründung der Bundesrepublik Deutschland und der DDR', [7, 10]),
  E(1952, 'Gründung des Landes Baden-Württemberg'),
  E(1961, 'Bau der Berliner Mauer', [7, 10]),
  E(1969, 'Erste Menschen auf dem Mond'),
  E(1989, 'Fall der Berliner Mauer'),
  E(1990, 'Deutsche Wiedervereinigung'),
  E(2002, 'Der Euro wird als Bargeld eingeführt'),
].map((e, i) => ({ ...e, id: `ereignis-${i + 1}` }));

export function jahrText(j: number, um = false): string {
  return (um ? 'um ' : '') + (j < 0 ? `${-j} v. Chr.` : `${j}`);
}
/** Jahrhundert eines Jahres n. Chr. (1517 → 16.) */
export function jahrhundert(j: number): number {
  return Math.ceil(j / 100);
}

registriere({
  id: 'geschichte.zeitstrahl',
  fach: 'geschichte',
  stufen: [5, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'anwendung',
  titel: 'Zeitstrahl',
  budget: 5,
  generate(rng, niveau, ctx) {
    const pool = EREIGNISSE.filter((e) => e.stufen[0] <= ctx.stufe && ctx.stufe <= e.stufen[1]);
    const gezogen = ctx.ziehe(`kl${ctx.stufe}`, pool, 5, 5);
    const gemischt = rng.mische(gezogen);
    const sortiert = [...gezogen].sort((a, b) => a.jahr - b.jahr);
    const mitJahr = niveau !== 'G';
    const items = gemischt.map((e) => (mitJahr ? `${e.text} (${jahrText(e.jahr, e.um)})` : e.text));
    const fragen: string[] = [];
    const loes: string[] = [`Reihenfolge: ${sortiert.map((e) => `**${'ABCDE'[gemischt.indexOf(e)]}**`).join(' – ')}`, ...sortiert.map((e) => `${jahrText(e.jahr, e.um)}: ${e.text}`)];
    const nChr = sortiert.filter((e) => e.jahr > 0);
    if (mitJahr && nChr.length >= 2) {
      const a = nChr[0]!;
      const b = nChr[nChr.length - 1]!;
      fragen.push(`Wie viele Jahre liegen zwischen „${a.text}“ und „${b.text}“?`);
      loes.push(`${b.jahr} − ${a.jahr} = **${b.jahr - a.jahr} Jahre**`);
    }
    if (niveau === 'E' && nChr.length >= 1) {
      const e = nChr[nChr.length - 1]!;
      fragen.push(`In welchem Jahrhundert fand „${e.text}“ statt?`);
      loes.push(`${e.jahr} → **${jahrhundert(e.jahr)}. Jahrhundert**`);
    }
    return {
      aufgabe: {
        zusatz: 'Schnell fertig? Ergänze zwei weitere Ereignisse, die du kennst, auf deinem Zeitstrahl.',
        auftrag: mitJahr
          ? 'Zeichne einen Zeitstrahl ins Heft und trage die Ereignisse in der richtigen Reihenfolge ein.'
          : 'Was geschah zuerst? Ordne die Ereignisse von früh nach spät. Schreibe die Buchstaben auf.',
        inhalt: [
          { t: 'liste', items: items.map((x, i) => `**${'ABCDE'[i]}** ${x}`), nummeriert: false },
          ...(fragen.length ? [{ t: 'liste', items: fragen } as Baustein] : []),
        ],
      },
      loesung: [{ t: 'liste', nummeriert: false, items: loes }],
      pruefung: [{ art: 'wahr', text: 'sortiert', ok: sortiert.every((e, i) => i === 0 || sortiert[i - 1]!.jahr <= e.jahr) }],
    };
  },
});
