/**
 * Schemata aller Inhaltsbanken (content/<fach>/*.json).
 * Jede Bank braucht hier einen Eintrag in ITEM_SCHEMATA, sonst schlägt der Test fehl.
 */
import { z } from 'zod';

const Stufe = z.number().int().min(1).max(10);
const Stufen = z.tuple([Stufe, Stufe]).refine(([a, b]) => a <= b, 'stufen: von ≤ bis');
const Text = z.string().trim().min(1);

export const BankKopf = z.strictObject({
  id: z.string().regex(/^[a-z_]+\.[a-z_]+$/),
  titel: Text,
  fach: z.string().regex(/^[a-z_]+$/),
  stufen: Stufen,
  geprueft: z.boolean(),
  quelle: Text.optional(),
  hinweis: Text.optional(),
  items: z.array(z.looseObject({ id: z.string().min(1) })).min(1),
  /** Naturwissenschaften: nur Theorie, keine Experimente (Pflicht für diese Fächer, s. Test) */
  nurTheorie: z.literal(true).optional(),
  /** optionale Zusatzliste, z. B. Grammatik-Themen mit Regelkasten */
  themen: z.array(z.strictObject({ id: z.string().min(1), titel: Text, regel: Text, stufen: Stufen })).optional(),
});

const item = <T extends z.ZodRawShape>(shape: T) => z.strictObject({ id: z.string().min(1), ...shape });
const mitStufen = <T extends z.ZodRawShape>(shape: T) => item({ ...shape, stufen: Stufen });

const WissensItem = z.discriminatedUnion('typ', [
  mitStufen({ typ: z.literal('begriff'), begriff: Text, erklaerung: Text }),
  mitStufen({ typ: z.literal('quiz'), frage: Text, antwort: Text, falsch: z.array(Text).min(1).max(3).optional() }),
  mitStufen({ typ: z.literal('rf'), aussage: Text, wahr: z.boolean(), begruendung: Text.regex(/^(Richtig|Falsch)\b/) }),
  mitStufen({ typ: z.literal('luecke'), titel: Text, text: Text.regex(/\[[^\]]+\]/) }),
  mitStufen({ typ: z.literal('ordnen'), titel: Text, auftrag: Text.optional(), schritte: z.array(Text).min(3).max(8) }),
  mitStufen({
    typ: z.literal('sortieren'),
    titel: Text,
    gruppen: z.array(z.strictObject({ name: Text, items: z.array(Text).min(2) })).min(2).max(4),
  }),
  mitStufen({ typ: z.literal('thema'), titel: Text, stichworte: z.array(Text).min(3) }),
  mitStufen({ typ: z.literal('diskussion'), frage: Text, impulse: z.array(Text).min(2) }),
]);

/** Fächer mit gemeinsamer Wissensbank (content/<fach>/wissen.json) */
export const WISSENS_FAECHER = [
  'sachunterricht',
  'bnt',
  'biologie',
  'chemie',
  'physik',
  'technik',
  'geographie',
  'geschichte',
  'gemeinschaftskunde',
  'wbs',
  'informatik',
  'aes',
  'musik',
  'kunst_werken',
  'bildende_kunst',
  'religion_ethik',
  'sport',
  'franzoesisch',
];
/** Diese Fächer dürfen nur Theorie enthalten (keine Versuche, keine Praxisanleitungen). */
export const NUR_THEORIE = ['sachunterricht', 'bnt', 'biologie', 'chemie', 'physik', 'technik', 'aes'];

export const ITEM_SCHEMATA: Record<string, z.ZodType> = {
  'gemeinsam.namen': item({ name: Text }),
  'allgemein.bewegungspausen': mitStufen({ titel: Text, schritte: z.array(Text).min(2) }),
  'mathe.sachkontexte': mitStufen({
    text: Text,
    vars: z.record(z.string(), z.tuple([z.number(), z.number()])),
    abgeleitet: z.record(z.string(), Text).optional(),
    formel: Text,
    antwort: Text,
    format: z.enum(['zahl', 'euro', 'euro2', 'bruch', 'prozent', 'stundenminuten', 'aufrunden']),
    ganzzahlig: z.boolean().optional(),
    ergMin: z.number().optional(),
  }),
  // ------------------------------------------------------------------ Deutsch
  'deutsch.woerter': item({
    wort: Text,
    wortart: z.enum(['Nomen', 'Verb', 'Adjektiv', 'Pronomen', 'Präposition', 'Konjunktion']),
    artikel: z.enum(['der', 'die', 'das']).optional(),
    plural: Text.optional(),
    silben: Text.optional(),
    komparativ: Text.optional(),
    superlativ: Text.optional(),
    stufe: Stufe,
  }),
  'deutsch.reime': mitStufen({ woerter: z.array(Text).min(2) }),
  'deutsch.rechtschreibung': mitStufen({
    luecke: Text.refine((s) => s.split('__').length === 2, 'genau eine Lücke __'),
    loesung: Text,
    wort: Text,
    kategorie: Text,
  }).refine((x) => x.luecke.replace('__', x.loesung) === x.wort, 'Lücke + Lösung ergibt nicht das Wort'),
  'deutsch.wortfelder': mitStufen({ wort: Text, synonyme: z.array(Text).min(1), gegenteil: Text }),
  'deutsch.wortfamilien': mitStufen({ stamm: Text, woerter: z.array(Text).min(4) }),
  'deutsch.verben': mitStufen({
    infinitiv: Text,
    praesens: Text,
    praeteritum: Text,
    partizip: Text,
    hilfsverb: z.enum(['hat', 'ist']),
    ergaenzung: z.string(),
  }),
  'deutsch.satzglieder': mitStufen({
    teile: z.array(z.strictObject({ text: Text, rolle: z.enum(['S', 'P', 'AO', 'DO', 'Z', 'O', 'A', 'G']) })).min(3),
  }),
  'deutsch.kommasaetze': mitStufen({ satz: Text, regel: Text }),
  'deutsch.dass': mitStufen({ satz: Text.regex(/\[(das|dass|Das|Dass)\]/) }),
  'deutsch.aktivpassiv': mitStufen({ aktiv: Text, passiv: Text }),
  'deutsch.indirekte_rede': mitStufen({ direkt: Text.regex(/„.+“/), indirekt: Text }),
  'deutsch.fehlersaetze': mitStufen({
    satz: Text.refine((s) => (s.match(/\[[^|\]]+\|[^\]]+\]/g) ?? []).length === 1, 'genau eine [richtig|falsch]-Stelle'),
  }),
  'deutsch.fremdwoerter': mitStufen({ wort: Text, bedeutung: Text }),
  'deutsch.sprichwoerter': mitStufen({ sprichwort: Text, bedeutung: Text }),
  'deutsch.satzzeichen': mitStufen({ satz: Text.refine((s) => !/[.?!]$/.test(s), 'ohne Endzeichen'), zeichen: z.enum(['.', '?', '!']) }),
  'deutsch.liesundmale': mitStufen({ satz: Text }),
  'deutsch.lesetexte': mitStufen({
    titel: Text,
    art: z.enum(['Geschichte', 'Sachtext']),
    text: z.array(Text).min(1),
    fragen: z.array(z.strictObject({ frage: Text, antwort: Text })).min(3).max(6),
  }),
  'deutsch.reizwoerter': mitStufen({ wort: Text }),
  'deutsch.perspektiven': mitStufen({ situation: Text, figuren: z.array(Text).min(2) }),
  'deutsch.schreibimpulse': mitStufen({ typ: z.enum(['anfang', 'brief', 'argument', 'beschreiben', 'elfchen']), text: Text }),
  'deutsch.langwoerter': mitStufen({ wort: Text.min(10) }),
  // ------------------------------------------------------------------ Englisch
  'englisch.vokabeln': mitStufen({ en: Text, de: Text, thema: Text }),
  'englisch.grammatik': mitStufen({ thema: Text, satz: Text.regex(/___/), loesung: Text }),
  'englisch.lesetexte': mitStufen({
    titel: Text,
    text: z.array(Text).min(1),
    fragen: z.array(z.strictObject({ frage: Text, antwort: Text })).min(3).max(6),
    vokabeln: z.array(Text.regex(/ = /)).min(1),
  }),
  'englisch.schreibimpulse': mitStufen({ auftrag: Text, hilfen: z.array(Text).min(2) }),
  'englisch.sprechfragen': mitStufen({ frage: Text.regex(/\?$/) }),
  'englisch.rollenspiele': mitStufen({ situation: Text, rollen: z.array(Text).length(2), redemittel: z.array(Text).min(3) }),
  'englisch.kommandos': mitStufen({ en: Text, de: Text }),
  'englisch.raetsel': mitStufen({ saetze: z.array(Text.regex(/[.!?]$/)).length(3), en: Text, de: Text }),
  'englisch.wahrfalsch': mitStufen({ satz: Text.regex(/\.$/), wahr: z.boolean(), de: Text }),
  'englisch.aktionen': mitStufen({ en: Text, de: Text }),
  'englisch.dialoge': mitStufen({ titel: Text, zeilen: z.array(Text).min(2).max(6), de: Text }),
  // ------------------------------------------------------------------ Französisch
  'franzoesisch.vokabeln': mitStufen({ fr: Text, de: Text, thema: Text, genus: z.enum(['m', 'f']).optional() }),
  'franzoesisch.schreibimpulse': mitStufen({ auftrag: Text, hilfen: z.array(Text).min(2) }),
  'franzoesisch.lesetexte': mitStufen({
    titel: Text,
    // Elision: vor einem zufälligen Namen nie de/que/ne/je (d'Emma, aber de Paul)
    text: z.array(Text.regex(/^(?!.*\b(de|que|ne|je|le|la) \{name)/i)).min(1),
    fragen: z.array(z.strictObject({ frage: Text, antwort: Text })).min(4).max(6),
    vokabeln: z.array(Text.regex(/ = /)).min(1),
  }),
  'franzoesisch.satzbau': mitStufen({ fr: Text.regex(/[.?!]$/), de: Text }),
  'franzoesisch.sprechfragen': mitStufen({ frage: Text.regex(/ \?$/), de: Text.regex(/\?$/) }),
  'franzoesisch.rollenspiele': mitStufen({ situation: Text, rollen: z.array(Text).length(2), redemittel: z.array(Text).min(3) }),
  ...Object.fromEntries(WISSENS_FAECHER.map((f) => [`${f}.wissen`, WissensItem])),
};
