import fsBank from '../../../content/deutsch/fehlersaetze.json';
import fwBank from '../../../content/deutsch/fremdwoerter.json';
import rsBank from '../../../content/deutsch/rechtschreibung.json';
import spBank from '../../../content/deutsch/sprichwoerter.json';
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Niveau } from '../../kern/typen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

// ---------------------------------------------------------------------------
interface RS {
  id: string;
  luecke: string;
  loesung: string;
  wort: string;
  kategorie: string;
  stufen: number[];
}
const RS_ITEMS = items<RS>(rsBank);

registriere({
  id: 'deutsch.rechtschreibung',
  fach: 'deutsch',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Rechtschreibung: Lückenwörter',
  budget: 10,
  generate(_rng, _n, ctx) {
    const w = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(RS_ITEMS, ctx.stufe), 10, 10);
    return {
      aufgabe: {
        auftrag: 'Welche Buchstaben fehlen? Schreibe die Wörter vollständig ab. In Klammern steht, was zur Auswahl steht.',
        inhalt: [{ t: 'liste', nummeriert: true, spalten: 2, items: w.map((x) => `${x.luecke.replace('__', '___')}  (${x.kategorie})`) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, spalten: 2, items: w.map((x) => `**${x.wort}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface FS {
  id: string;
  satz: string;
  stufen: number[];
}
const FEHLER = items<FS>(fsBank);
const KLAMMER = /\[([^|\]]+)\|([^\]]+)\]/g;

registriere({
  id: 'deutsch.fehlertext',
  fach: 'deutsch',
  stufen: [4, 9],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Fehlerdetektiv',
  budget: 8,
  generate(_rng, niveau, ctx) {
    const s = ctx.ziehe('alle', fuerStufe(FEHLER, ctx.stufe), niveau === 'G' ? 6 : 8, 8);
    return {
      aufgabe: {
        auftrag: 'In jedem Satz steckt genau ein Fehler. Finde ihn und schreibe den Satz richtig ab.',
        inhalt: [{ t: 'liste', nummeriert: true, items: s.map((x) => x.satz.replace(KLAMMER, '$2')) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: s.map((x) => x.satz.replace(KLAMMER, '**$1**')) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface FW {
  id: string;
  wort: string;
  bedeutung: string;
  stufen: number[];
}
const FREMD = items<FW>(fwBank);

registriere({
  id: 'deutsch.fremdwoerter',
  fach: 'deutsch',
  stufen: [7, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'einstieg',
  titel: 'Fremdwörter',
  budget: 6,
  generate(rng, _n, ctx) {
    const w = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(FREMD, ctx.stufe), 6, 6);
    return {
      aufgabe: {
        auftrag: 'Was bedeuten die Fremdwörter? Ordne zu und schreibe zu jedem Wort einen eigenen Satz.',
        inhalt: [{ t: 'zuordnen', links: w.map((x) => x.wort), rechts: rng.mische(w.map((x) => x.bedeutung)) }],
      },
      loesung: [{ t: 'liste', items: w.map((x) => `**${x.wort}** – ${x.bedeutung}`) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface SP {
  id: string;
  sprichwort: string;
  bedeutung: string;
  stufen: number[];
}
const SPRICH = items<SP>(spBank);

registriere({
  id: 'deutsch.sprichwoerter',
  fach: 'deutsch',
  stufen: [5, 10],
  niveaus: ALLE,
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Sprichwörter',
  budget: 4,
  generate(rng, _n, ctx) {
    const w = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(SPRICH, ctx.stufe), 4, 4);
    return {
      aufgabe: {
        auftrag: 'Was bedeuten diese Sprichwörter? Ordne die Erklärungen zu. Kennst du eine Situation, in der das Sprichwort passt?',
        inhalt: [{ t: 'zuordnen', links: w.map((x) => x.sprichwort), rechts: rng.mische(w.map((x) => x.bedeutung)) }],
      },
      loesung: [{ t: 'liste', items: w.map((x) => `**${x.sprichwort}** – ${x.bedeutung}`) }],
    };
  },
});
