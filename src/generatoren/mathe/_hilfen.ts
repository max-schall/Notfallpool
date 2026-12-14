import type { Baustein, Niveau } from '../../kern/typen';
import type { Rng } from '../../kern/rng';

/** Prüfdaten für die Tests: Terme in ASCII-Schreibweise (Punkt als Dezimaltrenner). */
export type Pruef =
  | { art: 'term'; term: string; erg: string | number }
  | { art: 'gleichung'; links: string; rechts: string; loesungen: Record<string, string | number>[] }
  | { art: 'termgleich'; a: string; b: string }
  | { art: 'runden'; zahl: number; auf: number; erg: number }
  | { art: 'vergleich'; a: string; b: string; zeichen: '<' | '>' | '=' }
  | { art: 'wahr'; text: string; ok: boolean };

/** Deutsche Zahldarstellung: Komma, Tausendergruppen ab 10 000 mit schmalem Leerzeichen. */
export function zahl(n: number, nachkomma?: number): string {
  const neg = n < 0;
  let s = nachkomma === undefined ? String(runde(Math.abs(n), 6)) : Math.abs(n).toFixed(nachkomma);
  let [ganz, dez] = s.split('.');
  if (ganz!.length > 4) ganz = ganz!.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  s = dez ? `${ganz},${dez}` : ganz!;
  return (neg ? '−' : '') + s;
}

/** Zahl mit Klammern, wenn negativ (für Terme wie 5 · (−3)). */
export function zk(n: number): string {
  return n < 0 ? `(${zahl(n)})` : zahl(n);
}

export function runde(x: number, stellen = 2): number {
  const f = 10 ** stellen;
  return Math.round((x + Number.EPSILON * Math.sign(x)) * f) / f;
}

export function ggT(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}
export function kgV(a: number, b: number): number {
  return Math.abs(a * b) / ggT(a, b);
}

export interface Bruch {
  z: number;
  n: number;
}
export function kuerze(b: Bruch): Bruch {
  const g = ggT(b.z, b.n);
  const s = b.n < 0 ? -1 : 1;
  return { z: (s * b.z) / g, n: (s * b.n) / g };
}
/** Bruch als Markup ([[z/n]]), ganze Zahlen ohne Bruchstrich. */
export function bruch(b: Bruch, gemischt = false): string {
  const k = b;
  if (k.n === 1) return zahl(k.z);
  if (gemischt && Math.abs(k.z) > k.n) {
    const ganz = Math.trunc(k.z / k.n);
    const rest = Math.abs(k.z % k.n);
    return `${zahl(ganz)} [[${rest}/${k.n}]]`;
  }
  const vz = k.z < 0 ? '−' : '';
  return `${vz}[[${Math.abs(k.z)}/${k.n}]]`;
}
export function bruchAscii(b: Bruch): string {
  return `${b.z}/${b.n}`;
}

/** Stufe + Niveau zu einer Schwierigkeit 0 … 1 (Kl. 5 G ≈ 0, Kl. 10 E ≈ 1). */
export function schwierigkeit(stufe: number, niveau: Niveau, von = 5, bis = 10): number {
  const n = { G: -0.12, M: 0, E: 0.12 }[niveau];
  return Math.min(1, Math.max(0, (stufe - von) / Math.max(1, bis - von) + n));
}

export function nachNiveau<T>(niveau: Niveau, g: T, m: T, e: T): T {
  return niveau === 'G' ? g : niveau === 'E' ? e : m;
}

export interface Rechnung {
  frage: string;
  antwort: string;
  pruef: Pruef;
}

/** Standard-Aufbau: Liste von Aufgaben mit Lücke, Lösung mit fett gesetzten Ergebnissen. */
export function rechenliste(
  auftrag: string,
  r: Rechnung[],
  spalten: 1 | 2 | 3 = 2,
  extra: Baustein[] = [],
): { aufgabe: { auftrag: string; inhalt: Baustein[] }; loesung: Baustein[]; pruefung: Pruef[] } {
  return {
    aufgabe: { auftrag, inhalt: [...extra, { t: 'liste', spalten, items: r.map((x) => x.frage) }] },
    loesung: [{ t: 'liste', spalten, items: r.map((x) => x.antwort) }],
    pruefung: r.map((x) => x.pruef),
  };
}

/** Erzeugt n Aufgaben ohne doppelte Fragen. */
export function eindeutig(n: number, f: (i: number) => Rechnung, maxVersuche = 400): Rechnung[] {
  const out: Rechnung[] = [];
  const gesehen = new Set<string>();
  for (let v = 0; out.length < n && v < maxVersuche; v++) {
    const r = f(out.length);
    if (gesehen.has(r.frage)) continue;
    gesehen.add(r.frage);
    out.push(r);
  }
  return out;
}

export function teiler(n: number): number[] {
  const t: number[] = [];
  for (let i = 1; i <= n; i++) if (n % i === 0) t.push(i);
  return t;
}

export function istPrim(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

/** Häufige, kindgerechte Einheiten. */
export const EURO = (cent: number) => `${zahl(cent / 100, 2)} €`;

export function zufallsZiffern(rng: Rng, stellen: number): number {
  return rng.int(10 ** (stellen - 1), 10 ** stellen - 1);
}

/** SVG-Grundgerüst; Farben über currentColor, damit Hell/Dunkel funktioniert. */
export function svg(b: number, h: number, inhalt: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" font-family="inherit" fill="none" stroke="currentColor">${inhalt}</svg>`;
}

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Kleiner Formel-Auswerter für Sachaufgaben-Vorlagen (nur Zahlen, Variablen, + − * / ^ und Klammern). */
export function rechne(formel: string, vars: Record<string, number>): number {
  const t = formel.match(/\d+(?:\.\d+)?|[A-Za-z_][A-Za-z_0-9]*|[-+*/^()]/g) ?? [];
  let i = 0;
  const ausdruck = (): number => {
    let x = produkt();
    while (t[i] === '+' || t[i] === '-') x = t[i++] === '+' ? x + produkt() : x - produkt();
    return x;
  };
  const produkt = (): number => {
    let x = potenz();
    while (t[i] === '*' || t[i] === '/') x = t[i++] === '*' ? x * potenz() : x / potenz();
    return x;
  };
  const potenz = (): number => {
    const b = atom();
    if (t[i] === '^') {
      i++;
      return b ** potenz();
    }
    return b;
  };
  const atom = (): number => {
    const k = t[i++];
    if (k === undefined) throw new Error(`Formel unvollständig: ${formel}`);
    if (k === '(') {
      const x = ausdruck();
      i++;
      return x;
    }
    if (k === '-') return -atom();
    if (/^\d/.test(k)) return Number(k);
    const v = vars[k];
    if (v === undefined) throw new Error(`Variable ${k} fehlt in ${formel}`);
    return v;
  };
  const erg = ausdruck();
  if (i !== t.length) throw new Error(`Formel fehlerhaft: ${formel}`);
  return erg;
}

/** Setzt Variablenwerte in eine Formel ein (für die Prüf-Terme). */
export function setzeEin(formel: string, vars: Record<string, number>): string {
  return formel.replace(/[A-Za-z_][A-Za-z_0-9]*/g, (v) => (v in vars ? `(${vars[v]})` : v));
}
