import impulsBank from '../../../content/franzoesisch/schreibimpulse.json';
import vokabelBank from '../../../content/franzoesisch/vokabeln.json';
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Niveau } from '../../kern/typen';
import { bestimmterArtikel, ER_VERBEN, hatRegelPlural, konjugiere, PRONOMEN, UNREGELMAESSIG, zahlFr } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

interface Vokabel {
  id: string;
  fr: string;
  de: string;
  thema: string;
  genus?: 'm' | 'f';
  stufen: number[];
}
interface Impuls {
  id: string;
  auftrag: string;
  hilfen: string[];
  stufen: number[];
}
const VOKABELN = items<Vokabel>(vokabelBank);
const IMPULSE = items<Impuls>(impulsBank);

// ---------------------------------------------------------------------------
registriere({
  id: 'franzoesisch.vokabeln',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'einstieg',
  titel: 'Vokabeln',
  budget: 8,
  generate(rng, niveau, ctx) {
    const w = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(VOKABELN, ctx.stufe), 8, 8);
    const loesung = [{ t: 'liste' as const, nummeriert: false, items: w.map((x) => `**${x.fr}** – ${x.de}`) }];
    if (niveau === 'G')
      return {
        aufgabe: {
          auftrag: 'Was passt zusammen? Ordne jedem französischen Wort die deutsche Bedeutung zu. Schreibe so: 1 C, 2 A …',
          inhalt: [{ t: 'zuordnen', links: w.map((x) => x.fr), rechts: rng.mische(w.map((x) => x.de)) }],
        },
        loesung,
      };
    const fr2de = niveau === 'M';
    return {
      aufgabe: {
        auftrag: fr2de ? 'Übersetze die Wörter ins Deutsche.' : 'Übersetze die Wörter ins Französische. Schreibe bei Nomen den Artikel dazu (le, la oder l’).',
        inhalt: [{ t: 'liste', spalten: 2, items: w.map((x) => (fr2de ? x.fr : x.de)) }],
      },
      loesung: fr2de ? loesung : [{ t: 'liste', nummeriert: false, items: w.map((x) => `${x.de} – **${x.genus ? bestimmterArtikel(x.fr, x.genus) : x.fr}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'franzoesisch.verben',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Verben konjugieren',
  generate(rng, niveau) {
    const unregel = niveau === 'G' ? ['être', 'avoir'] : Object.keys(UNREGELMAESSIG);
    const er = rng.stichprobe(Object.keys(ER_VERBEN), niveau === 'G' ? 2 : 3);
    const verben = [...rng.stichprobe(unregel, 2), ...er];
    const aufgaben: { v: string; p: (typeof PRONOMEN)[number]; form: string }[] = [];
    const gesehen = new Set<string>();
    for (let i = 0; aufgaben.length < (niveau === 'E' ? 10 : 8); i++) {
      const v = verben[i % verben.length]!;
      const p = rng.waehle(PRONOMEN);
      if (gesehen.has(`${v}|${p}`)) continue;
      gesehen.add(`${v}|${p}`);
      aufgaben.push({ v, p, form: konjugiere(v, p) });
    }
    const de = (v: string) => UNREGELMAESSIG[v]?.de ?? ER_VERBEN[v]!;
    return {
      aufgabe: {
        auftrag: 'Setze die richtige Verbform ein. Achtung: Vor einem Vokal wird aus je ein j’ (j’aime).',
        zusatz: 'Schnell fertig? Schreibe mit drei der Verben einen ganzen Satz.',
        inhalt: [
          { t: 'liste', spalten: 2, items: aufgaben.map((a) => `${a.p} + ${a.v} → ___`) },
          { t: 'text', text: `Verben: ${verben.map((v) => `**${v}** (${de(v)})`).join(' · ')}` },
        ],
      },
      loesung: [{ t: 'liste', spalten: 2, items: aufgaben.map((a) => `${a.p} + ${a.v} → **${a.form}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'franzoesisch.artikel',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Artikel',
  budget: 8,
  generate(rng, niveau, ctx) {
    const nomen = fuerStufe(VOKABELN, ctx.stufe)
      .filter((x) => x.genus && (niveau !== 'E' || hatRegelPlural(x.fr)))
      .map((x) => ({ ...x, id: `artikel-${x.id}` }));
    const w = ctx.ziehe(`kl${ctx.stufe}-${niveau === 'E' ? 'pl' : 'sg'}`, nomen, 8, 8);
    const unbestimmt = niveau === 'M';
    const plural = niveau === 'E' ? new Set(rng.stichprobe(w, 4).map((x) => x.id)) : new Set<string>();
    const loes = (x: Vokabel) =>
      plural.has(x.id) ? `les ${x.fr}s` : unbestimmt ? `${x.genus === 'm' ? 'un' : 'une'} ${x.fr}` : bestimmterArtikel(x.fr, x.genus!);
    return {
      aufgabe: {
        auftrag: unbestimmt
          ? 'Setze den unbestimmten Artikel ein: un oder une?'
          : niveau === 'E'
            ? 'Setze den bestimmten Artikel ein (le, la, l’). Wörter mit (Pl.) stehen im Plural: les … + s.'
            : 'Setze den bestimmten Artikel ein: le, la oder l’?',
        inhalt: [{ t: 'liste', spalten: 2, items: w.map((x) => `___ ${x.fr}${plural.has(x.id) ? 's (Pl.)' : ''} (${x.de})`) }],
      },
      loesung: [{ t: 'liste', spalten: 2, items: w.map((x) => `**${loes(x)}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'franzoesisch.zahlen',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'anwendung',
  titel: 'Zahlen auf Französisch',
  generate(rng, niveau) {
    const max = niveau === 'G' ? 69 : 100;
    const zahlen = new Set<number>();
    while (zahlen.size < 6) zahlen.add(rng.int(niveau === 'G' ? 11 : 17, max));
    const liste = [...zahlen];
    const items = liste.map((z, i) => (i % 2 === 0 ? `${z} → ?` : `${zahlFr(z)} → ?`));
    const loes = liste.map((z, i) => (i % 2 === 0 ? `${z} → **${zahlFr(z)}**` : `${zahlFr(z)} → **${z}**`));
    const pruefung: { art: 'term'; term: string; erg: number }[] = [];
    if (niveau !== 'G') {
      const a = rng.int(11, 50);
      const b = rng.int(10, 100 - a);
      items.push(`Rechne und schreibe das Ergebnis als Wort: ${zahlFr(a)} + ${zahlFr(b)} = ?`);
      loes.push(`${a} + ${b} = **${a + b} – ${zahlFr(a + b)}**`);
      pruefung.push({ art: 'term', term: `${a}+${b}`, erg: a + b });
    }
    return {
      aufgabe: {
        auftrag: 'Schreibe die Zahlen als Wort bzw. als Ziffer. Tipp: 70 = soixante-dix (60 + 10), 80 = quatre-vingts (4 × 20).',
        zusatz: 'Schnell fertig? Schreibe dein Alter und deine Hausnummer auf Französisch.',
        inhalt: [{ t: 'liste', items }],
      },
      loesung: [{ t: 'liste', items: loes }],
      pruefung,
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'franzoesisch.schreiben',
  fach: 'franzoesisch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'schreiben',
  titel: 'Schreiben',
  budget: 1,
  generate(_rng, niveau, ctx) {
    const [i] = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(IMPULSE, ctx.stufe), 1, 1);
    return {
      aufgabe: {
        auftrag: i!.auftrag + (niveau === 'E' ? ' Verbinde deine Sätze mit et, mais, parce que.' : ''),
        inhalt: [{ t: 'kasten', titel: 'Das hilft dir', inhalt: [{ t: 'liste', nummeriert: false, items: i!.hilfen }] }],
      },
      loesung: [{ t: 'text', text: 'Individuelle Lösungen. Achte auf Artikel, Verbformen und Satzzeichen.' }],
    };
  },
});
