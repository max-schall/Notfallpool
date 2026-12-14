import langBank from '../../../content/deutsch/langwoerter.json';
import reimBank from '../../../content/deutsch/reime.json';
import famBank from '../../../content/deutsch/wortfamilien.json';
import feldBank from '../../../content/deutsch/wortfelder.json';
import wortBank from '../../../content/deutsch/woerter.json';
import { fuerStufe, items, proStunde } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Baustein, Niveau } from '../../kern/typen';
import { GROSS } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

interface Wort {
  id: string;
  wort: string;
  wortart: string;
  artikel?: string;
  plural?: string;
  silben?: string;
  komparativ?: string;
  superlativ?: string;
  stufe: number;
}
const WOERTER = items<Wort>(wortBank);
const NOMEN = WOERTER.filter((w) => w.wortart === 'Nomen');

/** Wörter bis zur Stufe (Grundwortschatz wächst mit). */
const bisStufe = (liste: Wort[], stufe: number) => liste.filter((w) => w.stufe <= stufe);

// ---------------------------------------------------------------------------
registriere({
  id: 'deutsch.silben',
  fach: 'deutsch',
  stufen: [1, 3],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Silben schwingen',
  budget: 10,
  generate(_rng, _n, ctx) {
    const liste = bisStufe(WOERTER, ctx.stufe).filter((w) => w.silben && w.wortart !== 'Pronomen');
    const w = ctx.ziehe(`kl${ctx.stufe}`, liste, ctx.stufe === 1 ? 8 : 10, 10);
    return {
      aufgabe: {
        auftrag:
          ctx.stufe === 1
            ? 'Sprich die Wörter laut und klatsche die Silben. Schreibe die Wörter ab und male Silbenbögen darunter.'
            : 'Schreibe die Wörter ab und trenne sie in Silben. Wie viele Silben hat jedes Wort?',
        inhalt: [{ t: 'woerter', woerter: w.map((x) => x.wort) }],
      },
      loesung: [{ t: 'liste', spalten: 2, nummeriert: false, items: w.map((x) => `${x.silben!.replace(/-/g, ' – ')}  (**${x.silben!.split('-').length}**)`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'deutsch.artikel',
  fach: 'deutsch',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'der, die oder das?',
  budget: 12,
  generate(_rng, _n, ctx) {
    const n = ctx.stufe <= 2 ? 9 : 12;
    const w = ctx.ziehe(`kl${ctx.stufe}`, bisStufe(NOMEN, Math.max(2, ctx.stufe)), n, n);
    return {
      aufgabe: {
        auftrag: 'Schreibe die Nomen mit dem richtigen Begleiter (der, die, das) in dein Heft. Ordne sie in drei Spalten.',
        inhalt: [{ t: 'woerter', woerter: w.map((x) => x.wort) }],
      },
      loesung: [
        {
          t: 'tabelle',
          kopf: ['der', 'die', 'das'],
          zeilen: [
            [
              w.filter((x) => x.artikel === 'der').map((x) => x.wort).join(', '),
              w.filter((x) => x.artikel === 'die').map((x) => x.wort).join(', '),
              w.filter((x) => x.artikel === 'das').map((x) => x.wort).join(', '),
            ],
          ],
        },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'deutsch.mehrzahl',
  fach: 'deutsch',
  stufen: [2, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Einzahl und Mehrzahl',
  budget: 10,
  generate(_rng, _n, ctx) {
    const w = ctx.ziehe(`kl${ctx.stufe}`, bisStufe(NOMEN, ctx.stufe).filter((x) => x.plural), 10, 10);
    return {
      aufgabe: {
        auftrag: 'Schreibe zu jedem Nomen die Mehrzahl auf. Beispiel: der Hund – die Hunde',
        inhalt: [{ t: 'liste', spalten: 2, items: w.map((x) => `${x.artikel} ${x.wort} – die ___`) }],
      },
      loesung: [{ t: 'liste', spalten: 2, items: w.map((x) => `${x.artikel} ${x.wort} – die **${x.plural}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'deutsch.abc',
  fach: 'deutsch',
  stufen: [2, 5],
  niveaus: ALLE,
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Nach dem ABC ordnen',
  budget: 8,
  generate(rng, _n, ctx) {
    const liste = bisStufe(WOERTER, Math.max(ctx.stufe, 3)).filter((w) => w.wortart !== 'Pronomen');
    let w: Wort[];
    if (ctx.stufe >= 4) {
      // Ab Klasse 4: alle Wörter mit gleichem Anfangsbuchstaben → nach dem 2./3. Buchstaben ordnen
      const gruppen = new Map<string, Wort[]>();
      for (const x of liste) {
        const b = x.wort[0]!.toUpperCase();
        gruppen.set(b, [...(gruppen.get(b) ?? []), x]);
      }
      const buchstaben = [...gruppen.entries()].filter(([, l]) => l.length >= 8).map(([b]) => ({ id: b }));
      const [b] = ctx.ziehe(`kl${ctx.stufe}-buchstabe`, buchstaben, 1, 1);
      w = rng.stichprobe(gruppen.get(b!.id)!, 8);
    } else {
      w = ctx.ziehe(`kl${ctx.stufe}`, liste, 8, 8);
    }
    const sortiert = [...w].sort((a, b) => a.wort.localeCompare(b.wort, 'de'));
    return {
      aufgabe: {
        auftrag: 'Ordne die Wörter nach dem ABC. Schreibe sie untereinander in dein Heft.',
        inhalt: [
          { t: 'woerter', woerter: w.map((x) => x.wort) },
          ...(ctx.stufe >= 4 ? [{ t: 'text', text: 'Tipp: Wenn der erste Buchstabe gleich ist, schau auf den zweiten.' } as Baustein] : []),
        ],
      },
      loesung: [{ t: 'liste', spalten: 2, items: sortiert.map((x) => x.wort) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'deutsch.wortarten',
  fach: 'deutsch',
  stufen: [2, 8],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Wortarten sortieren',
  budget: 12,
  generate(rng, niveau, ctx) {
    const viele = ctx.stufe >= 5 && niveau !== 'G';
    const arten = viele ? ['Nomen', 'Verb', 'Adjektiv', 'Pronomen', 'Präposition', 'Konjunktion'] : ['Nomen', 'Verb', 'Adjektiv'];
    const liste = bisStufe(WOERTER, ctx.stufe + 1).filter((w) => arten.includes(w.wortart));
    const w = rng.mische(ctx.ziehe(`kl${ctx.stufe}-${niveau}`, liste, 12, 12));
    const gross = ctx.stufe >= 3;
    return {
      aufgabe: {
        auftrag: gross
          ? 'Ordne die Wörter nach Wortarten. Achtung: Sie stehen in Großbuchstaben. Schreibe sie richtig ab – Nomen groß, alles andere klein!'
          : 'Ordne die Wörter nach Wortarten: Nomen, Verben, Adjektive. Schreibe sie in drei Spalten.',
        inhalt: [
          { t: 'woerter', woerter: w.map((x) => (gross ? GROSS(x.wort) : x.wort)) },
          { t: 'text', text: `Wortarten: **${arten.join(' · ')}**` },
        ],
      },
      loesung: [
        {
          t: 'tabelle',
          zeilen: arten
            .map((a) => [a, w.filter((x) => x.wortart === a).map((x) => (a === 'Nomen' ? `${x.artikel} ${x.wort}` : x.wort)).join(', ')])
            .filter((z) => z[1]),
        },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
interface Reim {
  id: string;
  woerter: string[];
}
const REIME = items<Reim>(reimBank);

registriere({
  id: 'deutsch.reime',
  fach: 'deutsch',
  stufen: [1, 3],
  niveaus: ALLE,
  dauerMin: 5,
  typ: 'spiel',
  titel: 'Reimwörter finden',
  budget: 6,
  generate(rng, _n, ctx) {
    const gruppen = ctx.ziehe('alle', REIME, 6, 6);
    const paare = gruppen.map((g) => rng.stichprobe(g.woerter, 2) as [string, string]);
    const rechts = rng.mische(paare.map((p) => p[1]));
    return {
      aufgabe: {
        auftrag: 'Was reimt sich? Verbinde die Wörter und schreibe die Reimpaare auf. Fällt dir noch ein Reimwort ein?',
        inhalt: [{ t: 'zuordnen', links: paare.map((p) => p[0]), rechts }],
      },
      loesung: [{ t: 'liste', spalten: 2, items: paare.map((p) => `${p[0]} – **${p[1]}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface Feld {
  id: string;
  wort: string;
  synonyme: string[];
  gegenteil: string;
  stufen: number[];
}
const FELDER = items<Feld>(feldBank);

registriere({
  id: 'deutsch.wortfelder',
  fach: 'deutsch',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Ähnliche und gegenteilige Wörter',
  budget: 8,
  generate(_rng, niveau, ctx) {
    const pool = fuerStufe(FELDER, ctx.stufe);
    const n = proStunde(pool.length, 8);
    const w = ctx.ziehe(`kl${ctx.stufe}`, pool, n, n);
    const mitSynonym = ctx.stufe >= 4 && niveau !== 'G';
    return {
      aufgabe: {
        auftrag: mitSynonym
          ? 'Finde zu jedem Wort ein Wort mit ähnlicher Bedeutung und das Gegenteil. Lege eine Tabelle an.'
          : 'Finde zu jedem Wort das Gegenteil. Schreibe die Paare auf.',
        inhalt: [
          {
            t: 'tabelle',
            kopf: mitSynonym ? ['Wort', 'ähnlich', 'Gegenteil'] : ['Wort', 'Gegenteil'],
            zeilen: w.map((x) => (mitSynonym ? [x.wort, '', ''] : [x.wort, ''])),
          },
        ],
      },
      loesung: [
        {
          t: 'tabelle',
          kopf: mitSynonym ? ['Wort', 'ähnlich (Beispiele)', 'Gegenteil'] : ['Wort', 'Gegenteil'],
          zeilen: w.map((x) => (mitSynonym ? [x.wort, x.synonyme.join(', '), x.gegenteil] : [x.wort, x.gegenteil])),
        },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
interface Familie {
  id: string;
  stamm: string;
  woerter: string[];
  stufen: number[];
}
const FAMILIEN = items<Familie>(famBank);

registriere({
  id: 'deutsch.wortfamilien',
  fach: 'deutsch',
  stufen: [3, 8],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Wortfamilien',
  budget: 3,
  generate(rng, _n, ctx) {
    const fam = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(FAMILIEN, ctx.stufe), 3, 3);
    const alle = rng.mische(fam.flatMap((f) => f.woerter));
    return {
      aufgabe: {
        auftrag: 'Diese Wörter gehören zu drei Wortfamilien. Sortiere sie und unterstreiche den gemeinsamen Wortstamm. Findest du noch ein Wort für jede Familie?',
        inhalt: [{ t: 'woerter', woerter: alle }],
      },
      loesung: [{ t: 'liste', items: fam.map((f) => `**${f.stamm}-**: ${f.woerter.join(', ')}`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'deutsch.steigern',
  fach: 'deutsch',
  stufen: [3, 6],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Adjektive steigern',
  budget: 8,
  generate(_rng, _n, ctx) {
    const adj = bisStufe(WOERTER, ctx.stufe + 1).filter((w) => w.wortart === 'Adjektiv' && w.komparativ);
    const n = proStunde(adj.length, 8);
    const w = ctx.ziehe(`kl${ctx.stufe}`, adj, n, n);
    return {
      aufgabe: {
        auftrag: 'Steigere die Adjektive. Lege eine Tabelle an: Grundform – Vergleichsstufe – Höchststufe.',
        inhalt: [{ t: 'tabelle', kopf: ['Grundform', 'Vergleichsstufe', 'Höchststufe'], zeilen: w.map((x) => [x.wort, '', '']) }],
      },
      loesung: [{ t: 'tabelle', kopf: ['Grundform', 'Vergleichsstufe', 'Höchststufe'], zeilen: w.map((x) => [x.wort, x.komparativ!, x.superlativ!]) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface Lang {
  id: string;
  wort: string;
}
const LANG = items<Lang>(langBank);

registriere({
  id: 'deutsch.wortspiele',
  fach: 'deutsch',
  stufen: [2, 7],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'spiel',
  titel: 'Wortspiele',
  budget: 6,
  generate(rng, _n, ctx) {
    const art = rng.int(0, 1);
    if (art === 0) {
      const [w] = ctx.ziehe('lang', LANG, 1, 1);
      return {
        aufgabe: {
          auftrag: 'Wie viele Wörter findest du in diesem langen Wort? Du darfst die Buchstaben neu ordnen, aber jeden nur so oft benutzen, wie er vorkommt.',
          sicherung: 'Wer hat die meisten Wörter? Wir vergleichen am Ende.',
          inhalt: [
            { t: 'text', gross: true, text: GROSS(w!.wort) },
            { t: 'text', text: ctx.stufe <= 3 ? 'Ziel: mindestens 5 Wörter.' : 'Ziel: mindestens 10 Wörter. Lange Wörter zählen doppelt!' },
          ],
        },
        loesung: [{ t: 'text', text: 'Hier gibt es viele richtige Lösungen. Vergleicht eure Listen und prüft gemeinsam, ob es die Wörter wirklich gibt.' }],
      };
    }
    const nomen = bisStufe(NOMEN, ctx.stufe).filter((w) => w.wort.length >= 4 && w.wort.length <= 10);
    const w = ctx.ziehe(`salat-kl${ctx.stufe}`, nomen, 6, 6);
    const salat = w.map((x) => {
      let s = x.wort;
      for (let i = 0; i < 10 && s === x.wort; i++) s = rng.mische(x.wort.toLowerCase().split('')).join('');
      return s.toUpperCase();
    });
    return {
      aufgabe: {
        auftrag: 'Buchstabensalat! Die Buchstaben sind durcheinandergeraten. Welche Nomen sind es? Schreibe sie mit Begleiter auf.',
        inhalt: [{ t: 'liste', spalten: 2, items: salat }],
      },
      loesung: [{ t: 'liste', spalten: 2, items: w.map((x, i) => `${salat[i]} → **${x.artikel} ${x.wort}**`) }],
    };
  },
});
