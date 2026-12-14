import kBank from '../../../content/englisch/kommandos.json';
import vBank from '../../../content/englisch/vokabeln.json';
import { fuerStufe, items, proStunde } from '../../kern/bank';
import { registriere } from '../../kern/registry';
import type { Niveau } from '../../kern/typen';
import { uhrzeitWort, zahlwort } from './_hilfen';

const ALLE: Niveau[] = ['G', 'M', 'E'];

interface Vokabel {
  id: string;
  en: string;
  de: string;
  thema: string;
  stufen: number[];
}
const VOK = items<Vokabel>(vBank);

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.vokabeln',
  fach: 'englisch',
  stufen: [1, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'uebung',
  titel: 'Vocabulary',
  budget: 10,
  generate(rng, niveau, ctx) {
    const pool = fuerStufe(VOK, ctx.stufe);
    const max = ctx.stufe <= 2 ? 6 : ctx.stufe <= 4 ? 8 : 10;
    const n = proStunde(pool.length, max);
    const w = ctx.ziehe(`kl${ctx.stufe}`, pool, n, n);
    if (ctx.stufe <= 2) {
      return {
        aufgabe: {
          auftrag: 'Wie heißt das auf Englisch? Sagt es laut. Wer es weiß, zeigt auf.',
          sicherung: 'Alle sprechen die englischen Wörter zusammen nach.',
          inhalt: [{ t: 'woerter', woerter: w.map((x) => x.de.replace(/^(der|die|das) /, '')) }],
        },
        loesung: [{ t: 'liste', spalten: 2, items: w.map((x) => `${x.de.replace(/^(der|die|das) /, '')} – **${x.en}**`) }],
      };
    }
    if (ctx.stufe <= 4) {
      return {
        aufgabe: {
          auftrag: 'Was gehört zusammen? Schreibe die Paare in dein Heft: englisch – deutsch.',
          inhalt: [{ t: 'zuordnen', links: w.map((x) => x.en), rechts: rng.mische(w.map((x) => x.de)) }],
        },
        loesung: [{ t: 'liste', spalten: 2, items: w.map((x) => `**${x.en}** – ${x.de}`) }],
      };
    }
    const richtungEn = niveau === 'E' ? w.map(() => rng.chance(0.5)) : w.map(() => false);
    return {
      aufgabe: {
        auftrag:
          niveau === 'E'
            ? 'Übersetze die Wörter. Wähle dann drei Wörter und schreibe mit jedem einen englischen Satz.'
            : niveau === 'G'
              ? 'Schreibe die englischen Wörter in dein Heft. Tipp: Der erste Buchstabe ist vorgegeben.'
              : 'Schreibe die englischen Wörter in dein Heft.',
        inhalt: [
          {
            t: 'liste',
            spalten: 2,
            nummeriert: true,
            items: w.map((x, i) => (richtungEn[i] ? `${x.en} = ___` : niveau === 'G' ? `${x.de} = ${x.en[0]}___` : `${x.de} = ___`)),
          },
        ],
      },
      loesung: [{ t: 'liste', spalten: 2, nummeriert: true, items: w.map((x) => `${x.de} = **${x.en}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.oddoneout',
  fach: 'englisch',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Odd one out',
  budget: 5,
  generate(rng, _n, ctx) {
    const pool = fuerStufe(VOK, ctx.stufe);
    const themen = [...new Set(pool.map((v) => v.thema))].filter((t) => pool.filter((v) => v.thema === t).length >= 3);
    const n = proStunde(themen.length, 5);
    const gewaehlt = ctx.ziehe(`kl${ctx.stufe}`, themen.map((t) => ({ id: t })), n, n);
    const reihen = gewaehlt.map(({ id: t }) => {
      const drei = rng.stichprobe(pool.filter((v) => v.thema === t), 3);
      const fremd = rng.waehle(pool.filter((v) => v.thema !== t));
      return { woerter: rng.mische([...drei.map((x) => x.en), fremd.en]), fremd: fremd.en, thema: t };
    });
    return {
      aufgabe: {
        auftrag: ctx.stufe <= 6 ? 'Welches Wort passt nicht dazu? Schreibe es auf und erkläre, warum.' : 'Find the odd one out. Explain why it doesn’t belong.',
        inhalt: [{ t: 'liste', nummeriert: true, items: reihen.map((r) => r.woerter.join(' · ')) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: reihen.map((r) => `**${r.fremd}** – the others are: ${r.thema}`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.wortsalat',
  fach: 'englisch',
  stufen: [3, 10],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'spiel',
  titel: 'Word jumble',
  budget: 8,
  generate(rng, _n, ctx) {
    const pool = fuerStufe(VOK, ctx.stufe).filter((v) => /^[a-z]{4,11}$/i.test(v.en.replace(/^to /, '')));
    const n = proStunde(pool.length, 8);
    const w = ctx.ziehe(`kl${ctx.stufe}`, pool, n, n);
    const salat = w.map((x) => {
      const wort = x.en.replace(/^to /, '').toLowerCase();
      let s = wort;
      for (let i = 0; i < 10 && s === wort; i++) s = rng.mische(wort.split('')).join('');
      return s.toUpperCase();
    });
    return {
      aufgabe: {
        auftrag: 'Die Buchstaben sind durcheinander. Welches englische Wort ist es? Die deutsche Bedeutung hilft dir.',
        inhalt: [{ t: 'liste', nummeriert: true, spalten: 2, items: w.map((x, i) => `${salat[i]}  (${x.de})`) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, spalten: 2, items: w.map((x, i) => `${salat[i]} → **${x.en.replace(/^to /, '')}**`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.zahlen',
  fach: 'englisch',
  stufen: [1, 7],
  niveaus: ALLE,
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Numbers and time',
  generate(rng, _n, ctx) {
    if (ctx.stufe <= 2) {
      const max = ctx.stufe === 1 ? 10 : 20;
      const z = rng.stichprobe(Array.from({ length: max }, (_, i) => i + 1), 8);
      return {
        aufgabe: {
          auftrag: `Zählt zusammen auf Englisch bis ${max}. Dann: Die Lehrkraft zeigt auf eine Zahl – wer sagt sie auf Englisch?`,
          sicherung: 'Zum Schluss zählen alle noch einmal laut rückwärts.',
          inhalt: [{ t: 'text', gross: true, text: z.join('   ') }],
        },
        loesung: [{ t: 'liste', spalten: 2, items: z.map((x) => `${x} – **${zahlwort(x)}**`) }],
      };
    }
    if (ctx.stufe <= 4) {
      const z = rng.stichprobe(Array.from({ length: 89 }, (_, i) => i + 11), 8);
      const halb = z.slice(0, 4);
      return {
        aufgabe: {
          auftrag: 'Schreibe die Zahlen als Ziffern oder als englisches Wort.',
          inhalt: [{ t: 'liste', nummeriert: true, spalten: 2, items: z.map((x) => (halb.includes(x) ? `${zahlwort(x)} = ___` : `${x} = ___`)) }],
        },
        loesung: [{ t: 'liste', nummeriert: true, spalten: 2, items: z.map((x) => `${x} = **${zahlwort(x)}**`) }],
      };
    }
    // Klasse 5–7: Uhrzeiten
    const minuten = ctx.stufe === 5 ? [0, 15, 30, 45] : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
    const zeiten = Array.from({ length: 6 }, () => [rng.int(1, 12), rng.waehle(minuten)] as const);
    const fmt = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
    return {
      aufgabe: {
        auftrag: 'What time is it? Write the times in words. Example: 3:15 = It’s quarter past three.',
        inhalt: [{ t: 'liste', nummeriert: true, spalten: 2, items: zeiten.map(([h, m]) => `${fmt(h, m)} = ___`) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: zeiten.map(([h, m]) => `${fmt(h, m)} = It’s **${uhrzeitWort(h, m)}**.`) }],
    };
  },
});

// ---------------------------------------------------------------------------
interface Kommando {
  id: string;
  en: string;
  de: string;
}
const KOMMANDOS = items<Kommando>(kBank);

registriere({
  id: 'englisch.simonsays',
  fach: 'englisch',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 5,
  typ: 'spiel',
  titel: 'Simon says',
  budget: 6,
  generate(_rng, _n, ctx) {
    const k = ctx.ziehe('alle', KOMMANDOS, 6, 6);
    return {
      aufgabe: {
        auftrag: 'Alle stehen auf. Macht nur mit, wenn die Lehrkraft vorher „Simon says“ sagt!',
        sicherung: 'Danach setzen sich alle leise hin.',
        zusatz: '',
        inhalt: [{ t: 'liste', spalten: 2, nummeriert: false, items: k.map((x) => x.en) }],
      },
      loesung: [{ t: 'liste', spalten: 2, items: k.map((x) => `${x.en} – ${x.de}`) }],
    };
  },
});

// ---------------------------------------------------------------------------
registriere({
  id: 'englisch.bingo',
  fach: 'englisch',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'spiel',
  titel: 'Bingo',
  budget: 12,
  generate(rng, _n, ctx) {
    const regeln = 'Die Lehrkraft ruft auf Englisch – streiche durch, was du hörst. Drei in einer Reihe: „Bingo!“';
    if (ctx.stufe === 1) {
      const zahlen = rng.stichprobe(Array.from({ length: 20 }, (_, i) => i + 1), 12).sort((a, b) => a - b);
      return {
        aufgabe: {
          auftrag: `Male ein Feld mit 3 × 3 Kästchen. Schreibe 9 von diesen Zahlen hinein. ${regeln}`,
          sicherung: 'Wer „Bingo!“ ruft, sagt die Zahlen auf Englisch.',
          zusatz: '',
          inhalt: [{ t: 'text', gross: true, text: zahlen.join('   ') }],
        },
        loesung: [{ t: 'text', text: `**Zum Vorlesen:** ${rng.mische(zahlen).map((x) => `${zahlwort(x)} (${x})`).join(' · ')}` }],
      };
    }
    const pool = fuerStufe(VOK, ctx.stufe).filter((v) => !v.en.includes(' '));
    const w = ctx.ziehe(`kl${ctx.stufe}`, pool, 12, 12);
    return {
      aufgabe: {
        auftrag: `Male ein Feld mit 3 × 3 Kästchen. Schreibe 9 von diesen Wörtern hinein. ${regeln}`,
        sicherung: 'Wer „Bingo!“ ruft, liest seine Wörter auf Englisch vor.',
        zusatz: '',
        inhalt: [{ t: 'woerter', woerter: w.map((x) => x.en) }],
      },
      loesung: [{ t: 'text', text: `**Zum Vorlesen:** ${rng.mische(w).map((x) => `${x.en} (${x.de})`).join(' · ')}` }],
    };
  },
});

// ---------------------------------------------------------------------------
const FARBEN = ['red', 'blue', 'green', 'yellow', 'orange', 'pink', 'purple', 'brown', 'black'];
const FARBE_DE: Record<string, string> = {
  red: 'rot',
  blue: 'blau',
  green: 'grün',
  yellow: 'gelb',
  orange: 'orange',
  pink: 'rosa',
  purple: 'lila',
  brown: 'braun',
  black: 'schwarz',
};
const DINGE: [string, string, string][] = [
  ['cat', 'cats', 'Katze'],
  ['dog', 'dogs', 'Hund'],
  ['ball', 'balls', 'Ball'],
  ['car', 'cars', 'Auto'],
  ['fish', 'fish', 'Fisch'],
  ['house', 'houses', 'Haus'],
  ['tree', 'trees', 'Baum'],
  ['flower', 'flowers', 'Blume'],
  ['bird', 'birds', 'Vogel'],
  ['apple', 'apples', 'Apfel'],
  ['kite', 'kites', 'Drachen'],
  ['star', 'stars', 'Stern'],
];

registriere({
  id: 'englisch.maldiktat',
  fach: 'englisch',
  stufen: [1, 4],
  niveaus: ALLE,
  dauerMin: 10,
  typ: 'anwendung',
  titel: 'Listen and draw',
  generate(rng, _n, ctx) {
    const anzahl = ctx.stufe <= 2 ? 4 : 5;
    const maxZahl = ctx.stufe <= 2 ? 3 : 5;
    const dinge = rng.stichprobe(DINGE, anzahl);
    const saetze = dinge.map(([sg, pl, de]) => {
      const n = rng.int(1, maxZahl);
      const f = rng.waehle(FARBEN);
      return {
        en: `Draw ${n === 1 ? (/^[aeiou]/.test(f) ? 'an' : 'a') : zahlwort(n)} ${f} ${n === 1 ? sg : pl}.`,
        de: `${n} × ${de} (${FARBE_DE[f]})`,
      };
    });
    return {
      aufgabe: {
        auftrag: 'Die Lehrkraft liest jeden Satz zweimal vor. Hör gut zu und male, was du hörst!',
        sicherung: 'Zeigt euch gegenseitig eure Bilder. Stimmen Farbe und Anzahl?',
        zusatz: 'Fertig? Male noch etwas dazu und sage es auf Englisch.',
        inhalt: [{ t: 'liste', nummeriert: true, items: saetze.map((s) => s.en) }],
      },
      loesung: [{ t: 'liste', nummeriert: true, items: saetze.map((s) => `${s.en} – ${s.de}`) }],
    };
  },
});
