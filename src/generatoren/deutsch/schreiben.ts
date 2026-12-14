import pwBank from '../../../content/deutsch/perspektiven.json';
import rwBank from '../../../content/deutsch/reizwoerter.json';
import siBank from '../../../content/deutsch/schreibimpulse.json';
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Baustein, Niveau } from '../../kern/typen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

// ---------------------------------------------------------------------------
/** Klasse 1–2: Wörter mit einem Anlaut sammeln bzw. Sätze bilden. */
const ANLAUTE = ['M', 'L', 'S', 'R', 'B', 'T', 'H', 'K', 'F', 'N', 'A', 'E', 'O', 'P', 'W', 'D', 'G', 'Z'].map((b) => ({ id: b, b }));

registriere({
  id: 'deutsch.anlaute',
  fach: 'deutsch',
  stufen: [1, 2],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'schreiben',
  titel: 'Wörter sammeln',
  budget: 2,
  generate(_rng, _n, ctx) {
    const [a, b] = ctx.ziehe('alle', ANLAUTE, 2, 2);
    const klein = ctx.stufe === 1;
    return {
      aufgabe: {
        auftrag: klein
          ? `Schreibe Wörter, die mit **${a!.b}** anfangen. Male zu einem Wort ein Bild.`
          : `Schreibe Wörter, die mit **${a!.b}** oder **${b!.b}** anfangen. Wähle zwei Wörter und schreibe mit jedem einen Satz.`,
        inhalt: [{ t: 'text', gross: true, text: klein ? `${a!.b} ${a!.b.toLowerCase()}` : `${a!.b} ${a!.b.toLowerCase()}   ·   ${b!.b} ${b!.b.toLowerCase()}` }],
      },
      loesung: [{ t: 'text', text: 'Viele Lösungen sind richtig. Prüft gemeinsam: Hört man den Laut wirklich am Anfang?' }],
    };
  },
});

// ---------------------------------------------------------------------------
interface RW {
  id: string;
  wort: string;
  stufen: number[];
}
const REIZ = items<RW>(rwBank);

const schreibTipps = (stufe: number): Baustein =>
  stufe <= 4
    ? { t: 'text', text: 'Denke an: Wer? Wo? Was passiert? Wie geht es aus? Finde eine Überschrift.' }
    : { t: 'text', text: 'Achte auf: spannende Einleitung · Höhepunkt · Schluss · treffende Verben · wörtliche Rede · Überschrift' };

registriere({
  id: 'deutsch.reizwort',
  fach: 'deutsch',
  stufen: [2, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'schreiben',
  titel: 'Reizwortgeschichte',
  budget: 3,
  generate(_rng, niveau, ctx) {
    const w = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(REIZ, ctx.stufe), 3, 3);
    const saetze = ctx.stufe <= 2 ? 'mindestens 4 Sätze' : ctx.stufe <= 4 ? 'mindestens 8 Sätze' : niveau === 'G' ? 'mindestens 10 Sätze' : 'etwa eine Seite';
    return {
      aufgabe: {
        auftrag: `Schreibe eine Geschichte, in der alle drei Wörter vorkommen (${saetze}).`,
        inhalt: [{ t: 'woerter', woerter: w.map((x) => x.wort) }, schreibTipps(ctx.stufe)],
      },
      loesung: [{ t: 'text', text: 'Hier gibt es keine feste Lösung. Freiwillige lesen ihre Geschichte vor; die anderen sagen, was ihnen gefallen hat.' }],
    };
  },
});

// ---------------------------------------------------------------------------
interface PW {
  id: string;
  situation: string;
  figuren: string[];
  stufen: number[];
}
const PERSP = items<PW>(pwBank);

registriere({
  id: 'deutsch.perspektive',
  fach: 'deutsch',
  stufen: [5, 10],
  niveaus: ALLE,
  dauerMin: 15,
  typ: 'schreiben',
  titel: 'Perspektivwechsel',
  budget: 1,
  generate(_rng, niveau, ctx) {
    const [p] = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(PERSP, ctx.stufe), 1, 1);
    return {
      aufgabe: {
        auftrag:
          niveau === 'E'
            ? 'Erzähle die Situation zweimal in der Ich-Form – aus zwei verschiedenen Sichtweisen. Was denkt und fühlt die Figur jeweils?'
            : 'Wähle eine Figur. Erzähle die Situation in der Ich-Form aus ihrer Sicht. Was denkt und fühlt sie?',
        inhalt: [
          { t: 'kasten', titel: 'Situation', inhalt: [{ t: 'text', text: p!.situation }] },
          { t: 'text', text: '**Figuren zur Auswahl:**' },
          { t: 'liste', nummeriert: false, items: p!.figuren },
        ],
      },
      loesung: [{ t: 'text', text: 'Keine feste Lösung. Vergleicht: Wie unterscheiden sich die Gedanken und Gefühle der Figuren?' }],
    };
  },
});

// ---------------------------------------------------------------------------
interface SI {
  id: string;
  typ: 'anfang' | 'brief' | 'argument' | 'beschreiben' | 'elfchen';
  text: string;
  stufen: number[];
}
const IMPULSE = items<SI>(siBank);

const TYPEN: Record<Exclude<SI['typ'], 'elfchen'>, { auftrag: (stufe: number, n: Niveau) => string; tipp: (stufe: number) => Baustein }> = {
  anfang: {
    auftrag: (st) => `Schreibe die Geschichte weiter${st <= 4 ? '' : ' und finde einen überraschenden Schluss'}.`,
    tipp: (st) => schreibTipps(st),
  },
  brief: {
    auftrag: () => 'Schreibe den Text. Denke an Anrede, Datum und Gruß.',
    tipp: () => ({ t: 'text', text: 'Aufbau: Ort, Datum · Anrede · Text in Absätzen · Grußformel · Unterschrift' }),
  },
  argument: {
    auftrag: (_st, n) =>
      n === 'G'
        ? 'Was meinst du? Schreibe deine Meinung auf und nenne zwei Gründe.'
        : n === 'E'
          ? 'Schreibe eine kurze Erörterung: Argumente dafür, Argumente dagegen, deine begründete Meinung.'
          : 'Schreibe deine Meinung auf. Nenne drei Argumente mit Beispielen.',
    tipp: () => ({ t: 'text', text: 'Satzanfänge: Ich bin der Meinung, dass … · Ein wichtiger Grund ist … · Zum Beispiel … · Deshalb …' }),
  },
  beschreiben: {
    auftrag: () => 'Schreibe einen genauen, sachlichen Text dazu.',
    tipp: (st) => ({ t: 'text', text: st <= 4 ? 'Benutze passende Adjektive.' : 'Schreibe im Präsens, genau und geordnet. Benutze treffende Adjektive.' }),
  },
};

registriere({
  id: 'deutsch.schreibimpuls',
  fach: 'deutsch',
  stufen: [2, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'schreiben',
  titel: 'Schreibwerkstatt',
  budget: 1,
  gewicht: 2,
  generate(rng, niveau, ctx) {
    const passend = fuerStufe(IMPULSE, ctx.stufe).filter((x) => x.typ !== 'elfchen');
    // nur Textsorten, die genug Impulse für mehrere Stunden haben
    const typen = (['anfang', 'brief', 'argument', 'beschreiben'] as const).filter((t) => passend.filter((x) => x.typ === t).length >= 5);
    const typ = rng.waehle(typen);
    const [imp] = ctx.ziehe(`${typ}-kl${ctx.stufe}`, passend.filter((x) => x.typ === typ), 1, 1);
    const def = TYPEN[typ];
    const inhalt: Baustein[] =
      typ === 'anfang'
        ? [{ t: 'kasten', titel: 'So fängt es an', inhalt: [{ t: 'text', text: imp!.text }] }, def.tipp(ctx.stufe)]
        : typ === 'argument'
          ? [{ t: 'kasten', titel: 'Die Frage', inhalt: [{ t: 'text', text: imp!.text }] }, def.tipp(ctx.stufe)]
          : [{ t: 'kasten', inhalt: [{ t: 'text', text: imp!.text }] }, def.tipp(ctx.stufe)];
    return {
      aufgabe: { auftrag: def.auftrag(ctx.stufe, niveau), inhalt },
      loesung: [{ t: 'text', text: 'Keine feste Lösung. Freiwillige lesen vor; die anderen geben eine Rückmeldung: Was war gelungen? Was könnte man verbessern?' }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'deutsch.elfchen',
  fach: 'deutsch',
  stufen: [3, 7],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'schreiben',
  titel: 'Elfchen',
  budget: 2,
  generate(_rng, _n, ctx) {
    const themen = fuerStufe(IMPULSE, ctx.stufe).filter((x) => x.typ === 'elfchen');
    const [a, b] = ctx.ziehe('alle', themen, 2, 2);
    return {
      aufgabe: {
        auftrag: `Schreibe ein Elfchen – ein Gedicht aus elf Wörtern. Thema: **${a!.text}** oder **${b!.text}**.`,
        sicherung: 'Freiwillige lesen ihr Elfchen vor.',
        inhalt: [
          {
            t: 'tabelle',
            kopf: ['Zeile', 'Wörter', 'Was?'],
            zeilen: [
              ['1', '1', 'eine Farbe oder Eigenschaft'],
              ['2', '2', 'ein Ding mit dieser Eigenschaft'],
              ['3', '3', 'Wo ist es? Was tut es?'],
              ['4', '4', 'ein Satz über dich (Ich …)'],
              ['5', '1', 'ein Schlusswort'],
            ],
          },
        ],
      },
      loesung: [{ t: 'text', text: 'Beispiel: Weiß · Der Schnee · liegt im Garten · Ich baue einen Schneemann · Winter' }],
    };
  },
});
