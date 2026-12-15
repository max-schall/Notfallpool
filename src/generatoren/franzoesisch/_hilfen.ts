/** Französisch: Zahlwörter und Konjugation (Präsens). */

const BIS16 = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const ZEHNER = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

/** Französisches Zahlwort für 0–100 (traditionelle Schreibung). */
export function zahlFr(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 100) throw new Error(`zahlFr: ${n}`);
  if (n <= 16) return BIS16[n]!;
  if (n < 20) return `dix-${BIS16[n - 10]}`;
  if (n < 70) {
    const z = ZEHNER[Math.floor(n / 10)]!;
    const e = n % 10;
    return e === 0 ? z : e === 1 ? `${z} et un` : `${z}-${BIS16[e]}`;
  }
  if (n < 80) return n === 71 ? 'soixante et onze' : `soixante-${zahlFr(n - 60)}`;
  if (n === 80) return 'quatre-vingts';
  if (n < 100) return `quatre-vingt-${zahlFr(n - 80)}`;
  return 'cent';
}

export const PRONOMEN = ['je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles'] as const;
export type Pronomen = (typeof PRONOMEN)[number];
const PERSON: Record<Pronomen, number> = { je: 0, tu: 1, il: 2, elle: 2, on: 2, nous: 3, vous: 4, ils: 5, elles: 5 };

export const UNREGELMAESSIG: Record<string, { de: string; formen: string[] }> = {
  être: { de: 'sein', formen: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'] },
  avoir: { de: 'haben', formen: ['ai', 'as', 'a', 'avons', 'avez', 'ont'] },
  aller: { de: 'gehen, fahren', formen: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'] },
  faire: { de: 'machen', formen: ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'] },
};

/** Regelmäßige Verben auf -er ohne Besonderheiten (kein -ger, -cer, -yer). */
export const ER_VERBEN: Record<string, string> = {
  parler: 'sprechen',
  jouer: 'spielen',
  regarder: 'anschauen',
  écouter: 'hören',
  aimer: 'mögen',
  habiter: 'wohnen',
  chanter: 'singen',
  danser: 'tanzen',
  travailler: 'arbeiten',
  chercher: 'suchen',
  trouver: 'finden',
  donner: 'geben',
  porter: 'tragen',
  rester: 'bleiben',
  arriver: 'ankommen',
  entrer: 'hineingehen',
  préparer: 'vorbereiten',
  visiter: 'besichtigen',
  détester: 'hassen',
  adorer: 'sehr mögen',
};

const ER_ENDUNG = ['e', 'es', 'e', 'ons', 'ez', 'ent'];

/** Verbform ohne Pronomen. */
export function verbform(verb: string, p: Pronomen): string {
  const i = PERSON[p];
  const u = UNREGELMAESSIG[verb];
  if (u) return u.formen[i]!;
  if (!verb.endsWith('er') || !(verb in ER_VERBEN)) throw new Error(`verbform: ${verb}`);
  return verb.slice(0, -2) + ER_ENDUNG[i];
}

/** Pronomen + Verbform, mit Elision (j'aime, j'ai). */
export function konjugiere(verb: string, p: Pronomen): string {
  const f = verbform(verb, p);
  if (p === 'je' && /^[aeiouhéèêâ]/i.test(f)) return `j'${f}`;
  return `${p} ${f}`;
}

/** Bestimmter Artikel mit Elision vor Vokal und stummem h. */
export function bestimmterArtikel(wort: string, genus: 'm' | 'f'): string {
  if (/^[aeiouhéèêâîôœ]/i.test(wort)) return `l'${wort}`;
  return `${genus === 'm' ? 'le' : 'la'} ${wort}`;
}

/** Regelmäßiger Plural (nur für Nomen, bei denen einfach -s angehängt wird). */
export function hatRegelPlural(wort: string): boolean {
  return !/(s|x|z|eau|au|eu|al)$/.test(wort) && !wort.includes(' ') && !wort.includes('-');
}

export type Verneinung = 'pas' | 'plus' | 'jamais';

/** Verneinte Form: je ne parle pas, elle n'aime plus. */
export function verneine(verb: string, p: Pronomen, art: Verneinung = 'pas'): string {
  const f = verbform(verb, p);
  return `${p} ${/^[aeiouhéèêâ]/i.test(f) ? "n'" : 'ne '}${f} ${art}`;
}

/** Uhrzeit in der Umgangssprache, 1–10 Uhr (ohne midi/minuit): 3:45 → „Il est quatre heures moins le quart.“ */
export function uhrzeitFr(h: number, m: number): string {
  if (!Number.isInteger(h) || h < 1 || h > 10 || !Number.isInteger(m) || m < 0 || m > 59) throw new Error(`uhrzeitFr: ${h}:${m}`);
  const stunde = (x: number) => (x === 1 ? 'une heure' : `${zahlFr(x)} heures`);
  // bei „minute(s)“ als gedachtem Bezugswort steht die weibliche Form: deux heures vingt et une
  const minute = (x: number) => (x % 10 === 1 && x !== 11 ? `${zahlFr(x)}e` : zahlFr(x));
  const rest = m === 0 ? '' : m === 15 ? ' et quart' : m === 30 ? ' et demie' : m === 45 ? ' moins le quart' : m < 30 ? ` ${minute(m)}` : ` moins ${minute(60 - m)}`;
  return `Il est ${stunde(m > 30 ? h + 1 : h)}${rest}.`;
}
