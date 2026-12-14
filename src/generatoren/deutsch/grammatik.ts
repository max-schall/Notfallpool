import apBank from '../../../content/deutsch/aktivpassiv.json';
import dassBank from '../../../content/deutsch/dass.json';
import irBank from '../../../content/deutsch/indirekte_rede.json';
import kommaBank from '../../../content/deutsch/kommasaetze.json';
import sgBank from '../../../content/deutsch/satzglieder.json';
import szBank from '../../../content/deutsch/satzzeichen.json';
import verbBank from '../../../content/deutsch/verben.json';
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Niveau } from '../../kern/typen';
import { mitNamen, zweiNamen } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

// ---------------------------------------------------------------------------
interface Verb {
  id: string;
  infinitiv: string;
  praesens: string;
  praeteritum: string;
  partizip: string;
  hilfsverb: 'hat' | 'ist';
  ergaenzung: string;
  stufen: number[];
}
const VERBEN = items<Verb>(verbBank);

registriere({
  id: 'deutsch.zeitformen',
  fach: 'deutsch',
  stufen: [3, 8],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Zeitformen',
  budget: 8,
  generate(_rng, niveau, ctx) {
    const v = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(VERBEN, ctx.stufe), 8, 8);
    const satz = (n: string, x: Verb, form: string, rest = '') => `${n} ${form}${x.ergaenzung ? ' ' + x.ergaenzung : ''}${rest}.`;
    const mitPerfekt = ctx.stufe >= 4 && !(ctx.stufe === 4 && niveau === 'G');
    const namen = v.map(() => ctx.name());
    const zeilen = v.map((x, i) => {
      const n = namen[i]!;
      const z = [satz(n, x, x.praesens), satz(n, x, x.praeteritum)];
      if (mitPerfekt) z.push(`${n} ${x.hilfsverb}${x.ergaenzung ? ' ' + x.ergaenzung : ''} ${x.partizip}.`);
      return z;
    });
    const kopf = mitPerfekt ? ['Gegenwart (Präsens)', 'Präteritum', 'Perfekt'] : ['Gegenwart (Präsens)', 'Vergangenheit (Präteritum)'];
    return {
      aufgabe: {
        auftrag: mitPerfekt
          ? 'Schreibe jeden Satz im Präteritum und im Perfekt auf.'
          : 'Schreibe jeden Satz in der Vergangenheit (Präteritum) auf. Beispiel: Ali spielt. → Ali spielte.',
        inhalt: [{ t: 'liste', nummeriert: true, spalten: 2, items: zeilen.map((z) => z[0]!) }],
      },
      loesung: [{ t: 'tabelle', kopf: kopf.slice(1), zeilen: zeilen.map((z) => z.slice(1)) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface Teil {
  text: string;
  rolle: string;
}
interface SgSatz {
  id: string;
  teile: Teil[];
  stufen: number[];
}
const SG = items<SgSatz>(sgBank);
const ROLLE: Record<string, string> = {
  S: 'Subjekt',
  P: 'Prädikat',
  AO: 'Akkusativobjekt',
  DO: 'Dativobjekt',
  Z: 'Adverbiale der Zeit',
  O: 'Adverbiale des Ortes',
  A: 'Adverbiale der Art und Weise',
  G: 'Adverbiale des Grundes',
};

registriere({
  id: 'deutsch.satzglieder',
  fach: 'deutsch',
  stufen: [5, 8],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Satzglieder bestimmen',
  budget: 5,
  generate(_rng, niveau, ctx) {
    const anzahl = niveau === 'G' ? 4 : 5;
    const s = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(SG, ctx.stufe), anzahl, 5);
    const saetze = s.map((x) => {
      const n = ctx.name();
      return x.teile.map((t) => ({ text: mitNamen(t.text, n, n), rolle: t.rolle }));
    });
    const alsSatz = (teile: Teil[]) => {
      const t = teile.map((x) => x.text).join(' ');
      return t.charAt(0).toUpperCase() + t.slice(1) + '.';
    };
    const getrennt = niveau === 'G';
    return {
      aufgabe: {
        auftrag: getrennt
          ? 'Die Satzglieder sind schon durch | getrennt. Schreibe die Sätze ab und bestimme jedes Satzglied.'
          : 'Bestimme die Satzglieder. Mache zuerst die Umstellprobe, dann frage: Wer? Was tut? Wen? Wem? Wann? Wo? Wie? Warum?',
        inhalt: [
          { t: 'liste', nummeriert: true, items: saetze.map((t) => (getrennt ? alsSatz(t.map((x, i) => ({ ...x, text: i < t.length - 1 ? x.text + ' |' : x.text }))) : alsSatz(t))) },
          { t: 'text', text: 'Subjekt · Prädikat · Akkusativobjekt · Dativobjekt · Adverbiale (Zeit, Ort, Art und Weise, Grund)' },
        ],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: saetze.map((t) => t.map((x) => `${x.text} (**${ROLLE[x.rolle]}**)`).join(' | ')) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface Komma {
  id: string;
  satz: string;
  regel: string;
  stufen: number[];
}
const KOMMA = items<Komma>(kommaBank);

registriere({
  id: 'deutsch.komma',
  fach: 'deutsch',
  stufen: [5, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Kommas setzen',
  budget: 7,
  generate(_rng, niveau, ctx) {
    const anzahl = niveau === 'G' ? 6 : 7;
    const s = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(KOMMA, ctx.stufe), anzahl, 7);
    const [n1, n2] = zweiNamen(ctx);
    const saetze = s.map((x) => mitNamen(x.satz, n1, n2));
    return {
      aufgabe: {
        auftrag: 'In diesen Sätzen fehlen alle Kommas. Schreibe die Sätze ab und setze die Kommas. Achtung: Nicht jeder Satz braucht eins!',
        inhalt: [{ t: 'liste', nummeriert: true, items: saetze.map((x) => x.replace(/,/g, '')) }],
      },
      loesung: [
        {
          t: 'liste',
          nummeriert: true,
          items: saetze.map((x, i) => `${x.replace(/,/g, '**,**')} – ${s[i]!.regel}`),
        },
      ],
    };
  },
});

// ---------------------------------------------------------------------------
interface Dass {
  id: string;
  satz: string;
  stufen: number[];
}
const DASS = items<Dass>(dassBank);

registriere({
  id: 'deutsch.dass',
  fach: 'deutsch',
  stufen: [6, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'das oder dass?',
  budget: 8,
  generate(_rng, _n, ctx) {
    const s = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(DASS, ctx.stufe), 8, 8);
    const [n1, n2] = zweiNamen(ctx);
    const saetze = s.map((x) => mitNamen(x.satz, n1, n2));
    return {
      aufgabe: {
        auftrag: '„das“ oder „dass“? Schreibe die Sätze richtig ab. Tipp: Kannst du „dieses“, „welches“ oder „jenes“ einsetzen, schreibst du „das“.',
        inhalt: [{ t: 'luecken', nummeriert: true, saetze: saetze.map((x) => x.replace(/\[(das|dass|Das|Dass)\]/g, '___')) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: saetze.map((x) => x.replace(/\[(das|dass|Das|Dass)\]/g, '**$1**')) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface AP {
  id: string;
  aktiv: string;
  passiv: string;
  stufen: number[];
}
const AKTPAS = items<AP>(apBank);

registriere({
  id: 'deutsch.aktivpassiv',
  fach: 'deutsch',
  stufen: [7, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Aktiv und Passiv',
  budget: 6,
  generate(rng, niveau, ctx) {
    const s = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(AKTPAS, ctx.stufe), 6, 6);
    const gemischt = niveau === 'E';
    const richtung = s.map(() => (gemischt ? rng.chance(0.5) : true));
    return {
      aufgabe: {
        auftrag: gemischt
          ? 'Forme um: Aktivsätze ins Passiv, Passivsätze ins Aktiv.'
          : 'Forme die Aktivsätze ins Passiv um. Tipp: Das Akkusativobjekt wird zum Subjekt, das Prädikat bildest du mit „werden“.',
        inhalt: [{ t: 'liste', nummeriert: true, items: s.map((x, i) => (richtung[i] ? x.aktiv : x.passiv)) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: s.map((x, i) => `**${richtung[i] ? x.passiv : x.aktiv}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface IR {
  id: string;
  direkt: string;
  indirekt: string;
  stufen: number[];
}
const IREDE = items<IR>(irBank);

registriere({
  id: 'deutsch.indirekte_rede',
  fach: 'deutsch',
  stufen: [8, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'uebung',
  titel: 'Indirekte Rede',
  budget: 6,
  generate(_rng, niveau, ctx) {
    const s = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(IREDE, ctx.stufe), niveau === 'G' ? 5 : 6, 6);
    return {
      aufgabe: {
        auftrag: 'Gib die Aussagen in der indirekten Rede wieder. Verwende den Konjunktiv I (z. B. er habe, sie sei, es komme).',
        inhalt: [{ t: 'liste', nummeriert: true, items: s.map((x) => x.direkt) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: s.map((x) => x.indirekt) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface SZ {
  id: string;
  satz: string;
  zeichen: string;
  stufen: number[];
}
const SZEICHEN = items<SZ>(szBank);

registriere({
  id: 'deutsch.satzzeichen',
  fach: 'deutsch',
  stufen: [2, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Punkt, Fragezeichen, Ausrufezeichen',
  budget: 8,
  generate(_rng, _n, ctx) {
    const s = ctx.ziehe('alle', fuerStufe(SZEICHEN, ctx.stufe), 8, 8);
    return {
      aufgabe: {
        auftrag: 'Welches Zeichen fehlt am Ende? Schreibe die Sätze ab und setze . ? oder !',
        inhalt: [{ t: 'liste', nummeriert: true, spalten: 2, items: s.map((x) => `${x.satz} ___`) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, spalten: 2, items: s.map((x) => `${x.satz}**${x.zeichen}**`) }],
    };
  },
});
