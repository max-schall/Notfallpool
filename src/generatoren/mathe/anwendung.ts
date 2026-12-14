import sachBank from '../../../content/mathe/sachkontexte.json';
import { items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Baustein, Niveau } from '../../kern/typen';
import type { Rng } from '../../kern/rng';
import { bruch, eindeutig, kuerze, nachNiveau, rechenliste, rechne, runde, setzeEin, svg, zahl, type Pruef, type Rechnung } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

interface Vorlage {
  id: string;
  stufen: number[];
  text: string;
  vars: Record<string, number[]>;
  abgeleitet?: Record<string, string>;
  formel: string;
  antwort: string;
  format: string;
  ergMin?: number;
  ganzzahlig?: boolean;
}
const VORLAGEN = items<Vorlage>(sachBank);

const hoechstensZweiStellen = (x: number) => Math.abs(x * 100 - Math.round(x * 100)) < 1e-7;

function formatiere(wert: number, format: string, name: string): string {
  if (name.startsWith('ct')) return `${zahl(wert / 100, 2)} €`;
  switch (format) {
    case 'euro':
      return `${zahl(wert / 100, 2)} €`;
    case 'euro2':
      return `${zahl(wert, 2)} €`;
    default:
      return zahl(wert);
  }
}

function fuelleVorlage(rng: Rng, v: Vorlage, name: string, name2: string): Rechnung {
  for (let versuch = 0; versuch < 200; versuch++) {
    const w: Record<string, number> = {};
    for (const [k, [von, bis]] of Object.entries(v.vars)) w[k] = rng.int(von!, bis!);
    for (const [k, f] of Object.entries(v.abgeleitet ?? {})) w[k] = runde(rechne(f, w), 6);
    let erg = runde(rechne(v.formel, w), 6);
    let pruefTerm = setzeEin(v.formel, w);
    if (v.format === 'aufrunden') {
      if (Number.isInteger(erg)) continue; // sonst ist die Aufgabe trivial
      erg = Math.ceil(erg);
      pruefTerm = String(erg); // Aufrunden prüft der Test nicht symbolisch
    }
    if (erg < (v.ergMin ?? 0)) continue;
    if (v.ganzzahlig !== false && !Number.isInteger(erg)) continue;
    if (!hoechstensZweiStellen(erg)) continue;
    const setze = (s: string, ergText: string) =>
      s
        .replace(/\{name\}/g, name)
        .replace(/\{name2\}/g, name2)
        .replace(/\{erg\}/g, ergText)
        .replace(/\{([a-z][a-z0-9]*)\}/gi, (_, k: string) => (k in w ? formatiere(w[k]!, '', k) : `{${k}}`));
    let ergText: string;
    switch (v.format) {
      case 'bruch': {
        const z = w.a!;
        const n = w.n!;
        ergText = bruch(kuerze({ z, n }));
        break;
      }
      case 'prozent':
        ergText = zahl(erg);
        break;
      case 'stundenminuten':
        ergText = `${Math.floor(erg / 60)} h ${erg % 60} min`;
        break;
      default:
        ergText = formatiere(erg, v.format, '');
    }
    return {
      frage: setze(v.text, '___'),
      antwort: `**${setze(v.antwort, ergText)}**`,
      pruef: { art: 'term', term: pruefTerm, erg },
    };
  }
  throw new Error(`Vorlage ${v.id} lässt sich nicht füllen`);
}

registriere({
  id: 'mathe.sachaufgaben',
  fach: 'mathe',
  stufen: [1, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'anwendung',
  titel: 'Sachaufgaben',
  budget: 4,
  generate(rng, _niveau, ctx) {
    const passend = VORLAGEN.filter((v) => ctx.stufe >= v.stufen[0]! && ctx.stufe <= v.stufen[1]!);
    const anzahl = ctx.stufe <= 2 ? 3 : 4;
    const gewaehlt = ctx.ziehe(`kl${ctx.stufe}`, passend, anzahl, anzahl);
    const r = gewaehlt.map((v) => fuelleVorlage(rng, v, ctx.name(), ctx.name()));
    return {
      ...rechenliste(
        ctx.stufe <= 2
          ? 'Lies genau. Rechne im Heft und schreibe einen Antwortsatz.'
          : 'Lies genau. Schreibe ins Heft: Frage – Rechnung – Antwortsatz.',
        r,
        1,
      ),
    };
  },
});

// ---------------------------------------------------------------------------
const PROZENT_KONTEXTE = [
  { ding: 'Schülerinnen und Schüler einer Schule', einheit: '' },
  { ding: 'Euro Taschengeld', einheit: '€' },
  { ding: 'Gramm Müsli', einheit: 'g' },
  { ding: 'Besucher eines Konzerts', einheit: '' },
  { ding: 'Euro Preis einer Jacke', einheit: '€' },
  { ding: 'Bäume in einem Wald', einheit: '' },
];

registriere({
  id: 'mathe.prozent',
  fach: 'mathe',
  stufen: [7, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Prozentrechnung',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const r = eindeutig(8, (i) => {
      const art = s <= 7 ? i % 2 : i % 3;
      const k = rng.waehle(PROZENT_KONTEXTE);
      const p = rng.waehle(niveau === 'G' ? [10, 20, 25, 50, 75] : [5, 10, 12, 15, 20, 25, 30, 40, 60, 75, 80]);
      const G = rng.int(2, 40) * 20;
      const W = (G * p) / 100;
      if (art === 0) {
        return {
          frage: `${p} % von ${zahl(G)} ${k.ding} = ___`,
          antwort: `W = ${zahl(G)} · ${p} : 100 = **${zahl(W)}**`,
          pruef: { art: 'term', term: `${G}*${p}/100`, erg: W },
        };
      }
      if (art === 1) {
        return {
          frage: `${zahl(W)} von ${zahl(G)} ${k.ding} sind ___ %`,
          antwort: `p = ${zahl(W)} : ${zahl(G)} · 100 = **${p} %**`,
          pruef: { art: 'term', term: `${W}/${G}*100`, erg: p },
        };
      }
      return {
        frage: `${p} % sind ${zahl(W)} ${k.ding}. Wie viel sind 100 %?`,
        antwort: `G = ${zahl(W)} · 100 : ${p} = **${zahl(G)}**`,
        pruef: { art: 'term', term: `${W}*100/${p}`, erg: G },
      };
    });
    return rechenliste('Berechne. Schreibe die Formel und die Rechnung ins Heft.', r, 1, [
      { t: 'text', text: 'W = G · p : 100    (G = Grundwert, W = Prozentwert, p = Prozentsatz)' },
    ]);
  },
});

// ---------------------------------------------------------------------------
const DREISATZ_PROP = [
  { menge: 'Brötchen', preis: 'Euro', a: [3, 6], p: [1, 4] },
  { menge: 'Liter Benzin', preis: 'Euro', a: [5, 20], p: [1, 2] },
  { menge: 'kg Äpfel', preis: 'Euro', a: [2, 5], p: [2, 4] },
  { menge: 'Hefte', preis: 'Euro', a: [3, 10], p: [1, 3] },
  { menge: 'Kinokarten', preis: 'Euro', a: [2, 6], p: [7, 12] },
] as const;

registriere({
  id: 'mathe.dreisatz',
  fach: 'mathe',
  stufen: [6, 9],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'anwendung',
  titel: 'Dreisatz',
  generate(rng, niveau, ctx) {
    const r = eindeutig(nachNiveau(niveau, 4, 5, 5), (i) => {
      if (i % 3 !== 2 || (ctx.stufe <= 6 && niveau !== 'E')) {
        const k = rng.waehle(DREISATZ_PROP);
        const a = rng.int(k.a[0], k.a[1]);
        const einzel = rng.int(k.p[0], k.p[1]) + rng.waehle([0, 0.5, 0.25]);
        const b = rng.intOhne(2, 15, [a]);
        const gesamtA = runde(a * einzel, 2);
        const gesamtB = runde(b * einzel, 2);
        return {
          frage: `${a} ${k.menge} kosten ${zahl(gesamtA, 2)} ${k.preis}. Wie viel kosten ${b} ${k.menge}?`,
          antwort: `1 → ${zahl(einzel, 2)} ${k.preis};  ${b} → **${zahl(gesamtB, 2)} ${k.preis}**`,
          pruef: { art: 'term', term: `${gesamtA}/${a}*${b}`, erg: gesamtB },
        };
      }
      // antiproportional
      const n = rng.int(2, 6);
      const x = rng.int(2, 8);
      const m = rng.intOhne(1, 8, [n]);
      const t = x * m * rng.int(1, 3);
      const gesamt = n * t;
      const erg = gesamt / m;
      return {
        frage: `${n} Kinder brauchen ${t} Minuten, um die Turnhalle aufzuräumen. Wie lange brauchen ${m} Kinder?`,
        antwort: `1 Kind → ${gesamt} min;  ${m} Kinder → **${zahl(runde(erg, 2))} min**`,
        pruef: { art: 'term', term: `${n}*${t}/${m}`, erg: runde(erg, 6) },
      };
    });
    return rechenliste('Löse mit dem Dreisatz. Schreibe die drei Zeilen ins Heft.', r, 1);
  },
});

// ---------------------------------------------------------------------------
const DATEN_KONTEXTE = [
  { titel: 'Verkaufte Brötchen', labels: ['Mo', 'Di', 'Mi', 'Do', 'Fr'], min: 20, max: 90, einheit: 'Brötchen' },
  { titel: 'Höchsttemperatur in °C', labels: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], min: 8, max: 30, einheit: '°C' },
  { titel: 'Lieblingssport der Klasse', labels: ['Fußball', 'Tanzen', 'Schwimmen', 'Basketball', 'Turnen'], min: 1, max: 9, einheit: 'Kinder' },
  { titel: 'Gelesene Bücher im Jahr', labels: ['5a', '5b', '5c', '5d'], min: 30, max: 120, einheit: 'Bücher' },
  { titel: 'Regentage pro Monat', labels: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun'], min: 6, max: 18, einheit: 'Tage' },
  { titel: 'Besucher in der Bücherei', labels: ['Mo', 'Di', 'Mi', 'Do', 'Fr'], min: 15, max: 60, einheit: 'Besucher' },
];

function balkenSvg(labels: string[], werte: number[], titel: string): string {
  const max = Math.max(...werte);
  const schritt = max <= 10 ? 1 : max <= 20 ? 2 : max <= 50 ? 5 : max <= 100 ? 10 : 20;
  const oben = Math.ceil(max / schritt) * schritt;
  const B = 1000;
  const H = 440;
  const x0 = 90;
  const y0 = 380;
  const hoehe = 320;
  const bw = (B - x0 - 30) / labels.length;
  let t = `<text x="${x0}" y="34" font-size="32" fill="currentColor" stroke="none" font-weight="700">${titel}</text>`;
  for (let v = 0; v <= oben; v += schritt) {
    const y = y0 - (v / oben) * hoehe;
    if ((v / schritt) % (oben / schritt > 10 ? 2 : 1) !== 0) continue;
    t += `<line x1="${x0}" y1="${y}" x2="${B - 20}" y2="${y}" stroke-width="1.5" stroke-dasharray="4 6" opacity="0.6"/>`;
    t += `<text x="${x0 - 12}" y="${y + 9}" font-size="26" text-anchor="end" fill="currentColor" stroke="none">${v}</text>`;
  }
  werte.forEach((w, i) => {
    const h = (w / oben) * hoehe;
    const x = x0 + i * bw + bw * 0.18;
    t += `<rect x="${x}" y="${y0 - h}" width="${bw * 0.64}" height="${h}" fill="currentColor" fill-opacity="0.35" stroke-width="3"/>`;
    t += `<text x="${x + bw * 0.32}" y="${y0 + 36}" font-size="28" text-anchor="middle" fill="currentColor" stroke="none">${labels[i]}</text>`;
  });
  t += `<line x1="${x0}" y1="${y0}" x2="${B - 20}" y2="${y0}" stroke-width="4"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 - hoehe - 10}" stroke-width="4"/>`;
  return svg(B, H, t);
}

registriere({
  id: 'mathe.statistik',
  fach: 'mathe',
  stufen: [4, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'anwendung',
  titel: 'Diagramme lesen',
  generate(rng, niveau, ctx) {
    const k = rng.waehle(DATEN_KONTEXTE);
    const labels = k.titel.startsWith('Gelesene') ? k.labels.map((l) => `${ctx.stufe}${l.slice(1)}`) : [...k.labels];
    let werte: number[];
    // Mittelwert soll aufgehen
    do {
      werte = labels.map(() => rng.int(k.min, k.max));
    } while (werte.reduce((a, b) => a + b, 0) % werte.length !== 0 || new Set(werte).size < werte.length - 1);
    const summe = werte.reduce((a, b) => a + b, 0);
    const mittel = summe / werte.length;
    const maxI = werte.indexOf(Math.max(...werte));
    const minI = werte.indexOf(Math.min(...werte));
    const sortiert = [...werte].sort((a, b) => a - b);
    const median = sortiert.length % 2 ? sortiert[(sortiert.length - 1) / 2]! : (sortiert[sortiert.length / 2 - 1]! + sortiert[sortiert.length / 2]!) / 2;
    const fragen: Rechnung[] = [
      {
        frage: 'Wo ist der Wert am größten, wo am kleinsten?',
        antwort: `Am größten: **${labels[maxI]} (${werte[maxI]})**, am kleinsten: **${labels[minI]} (${werte[minI]})**`,
        pruef: { art: 'wahr', text: 'max', ok: werte[maxI]! >= Math.max(...werte) },
      },
      {
        frage: 'Wie groß ist der Unterschied zwischen dem größten und dem kleinsten Wert?',
        antwort: `${werte[maxI]} − ${werte[minI]} = **${werte[maxI]! - werte[minI]!}**`,
        pruef: { art: 'term', term: `${werte[maxI]}-${werte[minI]}`, erg: werte[maxI]! - werte[minI]! },
      },
      {
        frage: 'Wie viel ist es insgesamt?',
        antwort: `${werte.join(' + ')} = **${summe}**`,
        pruef: { art: 'term', term: werte.join('+'), erg: summe },
      },
    ];
    if (ctx.stufe >= 5)
      fragen.push({
        frage: 'Berechne den Mittelwert (Durchschnitt).',
        antwort: `${summe} : ${werte.length} = **${zahl(mittel)}**`,
        pruef: { art: 'term', term: `(${werte.join('+')})/${werte.length}`, erg: mittel },
      });
    if (ctx.stufe >= 7 && niveau !== 'G')
      fragen.push({
        frage: 'Bestimme den Median (Zentralwert).',
        antwort: `Geordnet: ${sortiert.join(', ')}  →  Median **${zahl(median)}**`,
        pruef: { art: 'wahr', text: 'median', ok: sortiert.filter((x) => x <= median).length >= sortiert.length / 2 },
      });
    const inhalt: Baustein[] = [
      {
        t: 'spalten',
        links: [{ t: 'svg', svg: balkenSvg(labels, werte, k.titel), breite: 860 }],
        rechts: [{ t: 'liste', items: fragen.map((f) => f.frage) }],
      },
    ];
    return {
      aufgabe: { auftrag: 'Lies die Werte im Diagramm ab und beantworte die Fragen im Heft. (Die Zahlen sind ausgedacht.)', inhalt },
      loesung: [
        { t: 'text', text: `Werte: ${labels.map((l, i) => `${l}: ${werte[i]}`).join(' · ')}` },
        { t: 'liste', items: fragen.map((f) => f.antwort) },
      ],
      pruefung: fragen.map((f) => f.pruef),
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'mathe.wahrscheinlichkeit',
  fach: 'mathe',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'anwendung',
  titel: 'Wahrscheinlichkeit',
  generate(rng, niveau, ctx) {
    const s = ctx.stufe + nachNiveau(niveau, -1, 0, 1);
    const r: Rechnung[] = [];
    const pb = (z: number, n: number): { text: string; pruef: Pruef } => {
      const k = kuerze({ z, n });
      return { text: bruch(k), pruef: { art: 'term', term: `${z}/${n}`, erg: `${k.z}/${k.n}` } };
    };
    // Würfel
    const ereignisse = [
      { text: 'eine gerade Zahl', z: 3 },
      { text: 'eine Zahl größer als 4', z: 2 },
      { text: 'eine 6', z: 1 },
      { text: 'eine Zahl kleiner als 3', z: 2 },
      { text: 'eine Primzahl (2, 3 oder 5)', z: 3 },
      { text: 'höchstens eine 4', z: 4 },
    ];
    for (const e of rng.stichprobe(ereignisse, 2)) {
      const p = pb(e.z, 6);
      r.push({ frage: `Ein Würfel wird einmal geworfen. Wie wahrscheinlich ist ${e.text}?`, antwort: `${e.z} von 6 → **${p.text}**`, pruef: p.pruef });
    }
    // Urne
    const rot = rng.int(1, 8);
    const blau = rng.int(1, 8);
    const gruen = rng.int(0, 5);
    const n = rot + blau + gruen;
    const farbe = rng.waehle([
      { name: 'rot', z: rot },
      { name: 'blau', z: blau },
    ]);
    const pu = pb(farbe.z, n);
    r.push({
      frage: `In einem Beutel sind ${rot} rote, ${blau} blaue${gruen ? ` und ${gruen} grüne` : ''} Kugeln. Wie wahrscheinlich ziehst du ohne hinzusehen eine ${farbe.name}e Kugel?`,
      antwort: `${farbe.z} von ${n} → **${pu.text}**`,
      pruef: pu.pruef,
    });
    // Glücksrad
    const felder = rng.waehle([4, 5, 8, 10]);
    const gewinn = rng.int(1, felder - 1);
    const pg = pb(gewinn, felder);
    r.push({
      frage: `Ein Glücksrad hat ${felder} gleich große Felder. ${gewinn} davon sind Gewinnfelder. Wie groß ist die Gewinnchance? Gib sie auch in Prozent an.`,
      antwort: `**${pg.text} = ${zahl(runde((gewinn / felder) * 100, 1))} %**`,
      pruef: pg.pruef,
    });
    if (s >= 8) {
      const muenzen = rng.int(2, 3);
      const p2 = pb(1, 2 ** muenzen);
      r.push({
        frage: `Du wirfst ${muenzen}-mal eine Münze. Wie wahrscheinlich ist ${muenzen === 2 ? 'zweimal' : 'dreimal'} „Kopf“?`,
        antwort: `${Array(muenzen).fill('[[1/2]]').join(' · ')} = **${p2.text}**`,
        pruef: p2.pruef,
      });
    }
    return rechenliste('Gib die Wahrscheinlichkeit als gekürzten Bruch an. Schreibe ins Heft.', r, 1);
  },
});
