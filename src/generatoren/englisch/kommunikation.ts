import ltBank from '../../../content/englisch/lesetexte.json';
import rpBank from '../../../content/englisch/rollenspiele.json';
import siBank from '../../../content/englisch/schreibimpulse.json';
import sqBank from '../../../content/englisch/sprechfragen.json';
import { fuerStufe, items, proStunde } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Baustein, Niveau } from '../../kern/typen';
import { aufSeiten } from '../deutsch/_hilfen';
import { mitNamen } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

// ---------------------------------------------------------------------------
interface Frage {
  id: string;
  frage: string;
  stufen: number[];
}
const FRAGEN = items<Frage>(sqBank);

registriere({
  id: 'englisch.sprechen',
  fach: 'englisch',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Talk to your partner',
  budget: 4,
  generate(_rng, _n, ctx) {
    const pool = fuerStufe(FRAGEN, ctx.stufe);
    const n = proStunde(pool.length, 4);
    const f = ctx.ziehe(`kl${ctx.stufe}`, pool, n, n);
    return {
      aufgabe: {
        auftrag:
          ctx.stufe <= 6
            ? 'Stellt euch zu zweit die Fragen auf Englisch und antwortet in ganzen Sätzen. Dann wechselt ihr.'
            : 'Ask your partner the questions. Answer in full sentences and ask one follow-up question each time.',
        sicherung: ctx.stufe <= 6 ? 'Einige erzählen: Was hat dein Partner geantwortet?' : 'Tell the class one interesting answer of your partner.',
        zusatz: '',
        inhalt: [{ t: 'liste', nummeriert: true, items: f.map((x) => x.frage) }],
      },
      loesung: [{ t: 'text', text: 'Individual answers. Tip: Answer with a full sentence, e.g. “My favourite colour is green.”' }],
    };
  },
});

// ---------------------------------------------------------------------------
interface Lesetext {
  id: string;
  titel: string;
  stufen: number[];
  text: string[];
  fragen: { frage: string; antwort: string }[];
  vokabeln: string[];
}
const TEXTE = items<Lesetext>(ltBank);

registriere({
  id: 'englisch.lesen',
  fach: 'englisch',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'lesen',
  titel: 'Reading',
  budget: 1,
  generate(_rng, niveau, ctx) {
    const [t] = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(TEXTE, ctx.stufe), 1, 1);
    const n1 = ctx.name();
    let n2 = ctx.name();
    if (n2 === n1) n2 = ctx.name();
    const absaetze = t!.text.map((a) => mitNamen(a, n1, n2));
    const fragen = t!.fragen.map((f) => ({ frage: mitNamen(f.frage, n1, n2), antwort: mitNamen(f.antwort, n1, n2) }));
    const auswahl = niveau === 'G' ? fragen.slice(0, -1) : fragen;
    const seiten = aufSeiten(absaetze, ctx.stufe <= 4 ? 45 : ctx.stufe <= 6 ? 70 : 85);
    const inhalt: Baustein[] = [];
    seiten.forEach((s, i) => {
      if (i > 0) inhalt.push({ t: 'seitenumbruch' });
      if (i === 0) inhalt.push({ t: 'text', text: `**${t!.titel}**` });
      for (const a of s) inhalt.push({ t: 'text', text: a });
    });
    inhalt.push({ t: 'seitenumbruch' });
    inhalt.push({ t: 'kasten', titel: 'Words', inhalt: [{ t: 'text', text: t!.vokabeln.join(' · ') }] });
    inhalt.push({ t: 'liste', nummeriert: true, items: auswahl.map((f) => f.frage) });
    return {
      aufgabe: {
        auftrag: ctx.stufe <= 6 ? 'Lies den Text. Beantworte dann die Fragen auf Englisch in deinem Heft.' : 'Read the text carefully. Then answer the questions in English in full sentences.',
        inhalt,
      },
      loesung: [{ t: 'liste', nummeriert: true, items: auswahl.map((f) => f.antwort) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface Impuls {
  id: string;
  auftrag: string;
  hilfen: string[];
  stufen: number[];
}
const IMPULSE = items<Impuls>(siBank);

registriere({
  id: 'englisch.schreiben',
  fach: 'englisch',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'schreiben',
  titel: 'Writing',
  budget: 1,
  generate(_rng, niveau, ctx) {
    const [imp] = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(IMPULSE, ctx.stufe), 1, 1);
    const umfang =
      ctx.stufe <= 4 ? '4 sentences' : ctx.stufe <= 6 ? (niveau === 'G' ? '5 sentences' : '8 sentences') : niveau === 'G' ? '8 sentences' : niveau === 'E' ? 'about 150 words' : 'about 100 words';
    return {
      aufgabe: {
        auftrag: `${imp!.auftrag} (${umfang})`,
        inhalt: [{ t: 'kasten', titel: 'Useful phrases', inhalt: [{ t: 'liste', nummeriert: false, items: imp!.hilfen }] }],
      },
      loesung: [{ t: 'text', text: 'Individual texts. Volunteers read their texts aloud; the others give feedback: What was good? What could be better?' }],
    };
  },
});

// ---------------------------------------------------------------------------
interface Rollenspiel {
  id: string;
  situation: string;
  rollen: string[];
  redemittel: string[];
  stufen: number[];
}
const ROLLEN = items<Rollenspiel>(rpBank);

registriere({
  id: 'englisch.rollenspiel',
  fach: 'englisch',
  stufen: [5, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'anwendung',
  titel: 'Role play',
  budget: 1,
  generate(_rng, _n, ctx) {
    const [r] = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(ROLLEN, ctx.stufe), 1, 1);
    return {
      aufgabe: {
        auftrag:
          ctx.stufe <= 6
            ? 'Arbeitet zu zweit. Schreibt einen kurzen Dialog (mindestens 8 Sätze) und übt ihn. Dann tauscht ihr die Rollen.'
            : 'Work with a partner. Write a dialogue (at least 10 lines), practise it and swap roles.',
        sicherung: ctx.stufe <= 6 ? 'Zwei Paare spielen ihren Dialog vor.' : 'Two pairs act out their dialogue in front of the class.',
        zusatz: ctx.stufe <= 6 ? 'Schnell fertig? Baut eine Überraschung in euren Dialog ein.' : 'Fast finishers: add a surprising twist to your dialogue.',
        inhalt: [
          { t: 'kasten', titel: 'Situation', inhalt: [{ t: 'text', text: r!.situation }, { t: 'text', text: `Roles: **${r!.rollen.join('** and **')}**` }] },
          { t: 'kasten', titel: 'Useful phrases', inhalt: [{ t: 'liste', nummeriert: false, items: r!.redemittel }] },
        ],
      },
      loesung: [{ t: 'text', text: 'Individual dialogues. Check: Did both partners use some of the useful phrases? Was the dialogue polite?' }],
    };
  },
});
