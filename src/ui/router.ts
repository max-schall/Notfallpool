import type { Niveau } from '../kern/typen';

export type Route =
  | { seite: 'start' }
  | { seite: 'stufe'; stufe: number }
  | { seite: 'stunde'; stufe: number; fach: string; dauer: 45 | 90; niveau: Niveau; code?: string; generator?: string };

export function leseRoute(hash: string = location.hash): Route {
  const ohne = hash.replace(/^#\/?/, '');
  const [pfad = '', query = ''] = ohne.split('?');
  const teile = pfad.split('/').filter(Boolean);
  const stufe = Number(teile[0]);
  if (!teile.length || !Number.isInteger(stufe) || stufe < 1 || stufe > 10) return { seite: 'start' };
  if (teile.length === 1) return { seite: 'stufe', stufe };
  const p = new URLSearchParams(query);
  const n = (p.get('n') ?? 'M').toUpperCase();
  const route: Route = {
    seite: 'stunde',
    stufe,
    fach: decodeURIComponent(teile[1]!),
    dauer: p.get('d') === '90' ? 90 : 45,
    niveau: n === 'G' || n === 'E' ? n : 'M',
  };
  const c = p.get('c');
  if (c) route.code = c;
  const g = p.get('g');
  if (g) route.generator = g;
  return route;
}

export function routeZuHash(r: Route): string {
  if (r.seite === 'start') return '#/';
  if (r.seite === 'stufe') return `#/${r.stufe}`;
  const p = new URLSearchParams();
  p.set('d', String(r.dauer));
  if (r.stufe >= 5) p.set('n', r.niveau);
  if (r.code) p.set('c', r.code);
  if (r.generator) p.set('g', r.generator);
  return `#/${r.stufe}/${encodeURIComponent(r.fach)}?${p.toString()}`;
}

export function geheZu(r: Route, ersetzen = false): void {
  const h = routeZuHash(r);
  if (ersetzen) {
    history.replaceState(null, '', h);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = h;
  }
}
