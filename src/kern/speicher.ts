/**
 * Alle Zugriffe auf localStorage/sessionStorage laufen hier durch.
 * Unter file:// oder bei gesperrtem Speicher werfen Browser Fehler – dann gibt es
 * einfach keinen Verlauf, aber nichts stürzt ab.
 */
const PREFIX = 'notfallpool:';

function speicher(art: 'local' | 'session'): Storage | null {
  try {
    const s = art === 'local' ? window.localStorage : window.sessionStorage;
    return s ?? null;
  } catch {
    return null;
  }
}

export function lies<T>(schluessel: string, art: 'local' | 'session' = 'local'): T | null {
  try {
    const s = speicher(art);
    if (!s) return null;
    const roh = s.getItem(PREFIX + schluessel);
    return roh === null ? null : (JSON.parse(roh) as T);
  } catch {
    return null;
  }
}

export function schreibe(schluessel: string, wert: unknown, art: 'local' | 'session' = 'local'): void {
  try {
    speicher(art)?.setItem(PREFIX + schluessel, JSON.stringify(wert));
  } catch {
    /* Speicher voll oder gesperrt: ignorieren */
  }
}

export function entferne(schluessel: string, art: 'local' | 'session' = 'local'): void {
  try {
    speicher(art)?.removeItem(PREFIX + schluessel);
  } catch {
    /* ignorieren */
  }
}
