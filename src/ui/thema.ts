import { lies, schreibe } from '../kern/speicher';

export type Thema = 'hell' | 'dunkel';

export function aktuellesThema(): Thema {
  return document.documentElement.dataset.thema === 'dunkel' ? 'dunkel' : 'hell';
}

export function setzeThema(t: Thema): void {
  document.documentElement.dataset.thema = t;
  schreibe('thema', t);
}

export function initThema(): void {
  const gespeichert = lies<Thema>('thema');
  let t: Thema = 'hell';
  if (gespeichert === 'hell' || gespeichert === 'dunkel') t = gespeichert;
  else {
    try {
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) t = 'dunkel';
    } catch {
      /* egal */
    }
  }
  document.documentElement.dataset.thema = t;
}

export function wechsleThema(): void {
  setzeThema(aktuellesThema() === 'hell' ? 'dunkel' : 'hell');
}
