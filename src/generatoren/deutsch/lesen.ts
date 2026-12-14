import lmBank from '../../../content/deutsch/liesundmale.json';
import ltBank from '../../../content/deutsch/lesetexte.json';
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Baustein, Niveau } from '../../kern/typen';
import { aufSeiten, mitNamen, zweiNamen } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

interface Lesetext {
  id: string;
  titel: string;
  art: string;
  stufen: number[];
  text: string[];
  fragen: { frage: string; antwort: string }[];
}
const TEXTE = items<Lesetext>(ltBank);

/** Wörter pro Folie, damit der Text ohne Scrollen und in großer Schrift passt. */
const woerterProSeite = (stufe: number) => (stufe <= 2 ? 45 : stufe <= 4 ? 70 : stufe <= 6 ? 85 : 100);

registriere({
  id: 'deutsch.lesen',
  fach: 'deutsch',
  stufen: [1, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'lesen',
  titel: 'Lesen und verstehen',
  budget: 1,
  gewicht: 2,
  generate(_rng, niveau, ctx) {
    const [t] = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(TEXTE, ctx.stufe), 1, 1);
    const [n1, n2] = zweiNamen(ctx);
    const absaetze = t!.text.map((a) => mitNamen(a, n1, n2));
    const fragen = t!.fragen.map((f) => ({ frage: mitNamen(f.frage, n1, n2), antwort: mitNamen(f.antwort, n1, n2) }));
    // Basisniveau: die letzte (meist offene) Frage entfällt ab Klasse 5
    const auswahl = niveau === 'G' && ctx.stufe >= 5 && fragen.length > 3 ? fragen.slice(0, -1) : fragen;
    const seiten = aufSeiten(absaetze, woerterProSeite(ctx.stufe));
    const inhalt: Baustein[] = [];
    seiten.forEach((s, i) => {
      if (i > 0) inhalt.push({ t: 'seitenumbruch' });
      if (i === 0) inhalt.push({ t: 'text', text: `**${t!.titel}**` });
      for (const a of s) inhalt.push({ t: 'text', text: a });
    });
    inhalt.push({ t: 'seitenumbruch' });
    inhalt.push({ t: 'text', text: `**Fragen zu „${t!.titel}“**` });
    inhalt.push({ t: 'liste', nummeriert: true, items: auswahl.map((f) => f.frage) });
    const klein = ctx.stufe <= 2;
    return {
      aufgabe: {
        auftrag: klein
          ? 'Lies den Text leise. Dann lies ihn der Person neben dir vor. Beantworte die Fragen.'
          : `Lies den ${t!.art === 'Sachtext' ? 'Sachtext' : 'Text'} aufmerksam. Beantworte dann die Fragen in ganzen Sätzen in deinem Heft.`,
        inhalt,
      },
      loesung: [{ t: 'liste', nummeriert: true, items: auswahl.map((f) => f.antwort) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface LM {
  id: string;
  satz: string;
  stufen: number[];
}
const LIESMAL = items<LM>(lmBank);

registriere({
  id: 'deutsch.liesundmale',
  fach: 'deutsch',
  stufen: [1, 2],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'lesen',
  titel: 'Lies und male',
  budget: 4,
  generate(_rng, _n, ctx) {
    const anzahl = ctx.stufe === 1 ? 3 : 4;
    const s = ctx.ziehe('alle', LIESMAL, anzahl, 4);
    return {
      aufgabe: {
        auftrag: 'Lies jeden Satz genau. Male zu jedem Satz ein Bild in dein Heft.',
        sicherung: 'Zeige der Person neben dir deine Bilder. Passt alles zum Satz?',
        zusatz: 'Fertig? Schreibe einen eigenen Satz und male ihn auch.',
        inhalt: [{ t: 'liste', nummeriert: true, items: s.map((x) => x.satz) }],
      },
      loesung: [{ t: 'text', text: 'Die Bilder sind richtig, wenn alles aus dem Satz zu sehen ist (Farben, Anzahl, wo etwas ist).' }],
    };
  },
});
