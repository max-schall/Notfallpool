import gBank from '../../../content/englisch/grammatik.json';
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Niveau } from '../../kern/typen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

interface Satz {
  id: string;
  thema: string;
  satz: string;
  loesung: string;
  stufen: number[];
}
interface Thema {
  id: string;
  titel: string;
  regel: string;
  stufen: number[];
}
const SAETZE = items<Satz>(gBank);
const THEMEN = (gBank as unknown as { themen: Thema[] }).themen;

/** Setzt die Lösung in den Lückensatz ein (auch zweiteilige Lösungen „Did … enjoy“). */
export function fuelle(s: Satz): string {
  const teile = s.loesung.split(' … ');
  let i = 0;
  let out = s.satz.replace(/___/g, () => `**${teile[Math.min(i++, teile.length - 1)]}**`);
  out = out.replace(/\s*\((?:[a-z' /]+|✓|✗|darin|darauf|darunter|dahinter|daneben|Frage)\)/gi, '');
  return out;
}

registriere({
  id: 'englisch.grammatik',
  fach: 'englisch',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Grammar',
  budget: 6,
  generate(_rng, niveau, ctx) {
    const themen = fuerStufe(THEMEN, ctx.stufe);
    const [t] = ctx.ziehe(`themen-kl${ctx.stufe}`, themen, 1, 1);
    const anzahl = niveau === 'G' ? 5 : 6;
    const s = ctx.ziehe(t!.id, SAETZE.filter((x) => x.thema === t!.id), anzahl, 6);
    return {
      aufgabe: {
        auftrag:
          ctx.stufe <= 6 ? `**${t!.titel}:** Schreibe die Sätze vollständig in dein Heft.` : `**${t!.titel}:** Copy the sentences and fill in the gaps.`,
        inhalt: [
          { t: 'kasten', titel: 'Remember', inhalt: [{ t: 'text', text: t!.regel }] },
          { t: 'luecken', nummeriert: true, saetze: s.map((x) => x.satz) },
        ],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: s.map(fuelle) }],
    };
  },
});

// ---------------------------------------------------------------------------
/** Sätze, die sich gut zum Umstellen eignen (eine Lücke, keine Pfeile/Dialoge). */
const UMSTELLBAR = SAETZE.filter(
  (x) => !x.loesung.includes('…') && !/[→–]/.test(x.satz) && !['plural', 'a_an', 'reported', 'relative'].includes(x.thema) && !x.loesung.includes('/'),
);

registriere({
  id: 'englisch.satzbau',
  fach: 'englisch',
  stufen: [4, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'anwendung',
  titel: 'Word order',
  budget: 5,
  generate(rng, niveau, ctx) {
    const pool = fuerStufe(UMSTELLBAR, ctx.stufe);
    const anzahl = niveau === 'G' ? 4 : 5;
    const s = ctx.ziehe(`kl${ctx.stufe}`, pool, anzahl, 5);
    const saetze = s.map((x) => fuelle(x).replace(/\*\*/g, ''));
    const durcheinander = saetze.map((satz) => {
      const woerter = satz.replace(/[.!?]$/, '').split(' ');
      let m = woerter;
      for (let i = 0; i < 10 && m.join(' ') === woerter.join(' '); i++) m = rng.mische(woerter);
      return m.join(' / ');
    });
    return {
      aufgabe: {
        auftrag: ctx.stufe <= 6 ? 'Bringe die Wörter in die richtige Reihenfolge. Schreibe die Sätze in dein Heft.' : 'Put the words in the correct order and write the sentences down.',
        inhalt: [{ t: 'liste', nummeriert: true, items: durcheinander }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: saetze }],
    };
  },
});
