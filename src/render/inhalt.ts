import type { Baustein } from '../kern/typen';

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  klasse?: string,
  kinder: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  for (const k of kinder) e.append(typeof k === 'string' ? document.createTextNode(k) : k);
  return e;
}

/**
 * Mini-Auszeichnung ohne HTML: **fett**, ___ (Lücke), ^{hoch}, _{tief}, [[z/n]] (Bruch).
 * Alles andere wird als Text gesetzt (kein innerHTML für Inhalte).
 */
export function text(ziel: HTMLElement, s: string): HTMLElement {
  const re = /\*\*(.+?)\*\*|_{3,}|\^\{(.+?)\}|_\{(.+?)\}|\[\[([^\]/]+)\/([^\]]+)\]\]/g;
  let pos = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > pos) ziel.append(document.createTextNode(s.slice(pos, m.index)));
    if (m[1] !== undefined) ziel.append(el('strong', undefined, [m[1]]));
    else if (m[2] !== undefined) ziel.append(el('sup', undefined, [m[2]]));
    else if (m[3] !== undefined) ziel.append(el('sub', undefined, [m[3]]));
    else if (m[4] !== undefined) {
      const b = el('span', 'bruch');
      b.append(text(el('span', 'zaehler'), m[4]), text(el('span', 'nenner'), m[5]!));
      ziel.append(b);
    }
    else ziel.append(el('span', 'luecke'));
    pos = m.index + m[0].length;
  }
  if (pos < s.length) ziel.append(document.createTextNode(s.slice(pos)));
  return ziel;
}

const BUCHSTABEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function renderBausteine(liste: Baustein[]): HTMLElement[] {
  return liste.filter((b) => b.t !== 'seitenumbruch').map(renderBaustein);
}

export function renderBaustein(b: Baustein): HTMLElement {
  switch (b.t) {
    case 'text':
      return text(el('p', b.gross ? 'b-text gross' : 'b-text'), b.text);
    case 'liste': {
      const l = el(b.nummeriert === false ? 'ul' : 'ol', `b-liste spalten-${b.spalten ?? 1}`);
      for (const it of b.items) l.append(text(el('li'), it));
      return l;
    }
    case 'luecken': {
      const l = el(b.nummeriert === false ? 'ul' : 'ol', `b-liste b-luecken spalten-${b.spalten ?? 1}`);
      for (const it of b.saetze) l.append(text(el('li'), it));
      return l;
    }
    case 'tabelle': {
      const t = el('table', 'b-tabelle');
      if (b.kopf) {
        const tr = el('tr');
        for (const k of b.kopf) tr.append(text(el('th'), k));
        t.append(el('thead', undefined, [tr]));
      }
      const tb = el('tbody');
      for (const z of b.zeilen) {
        const tr = el('tr');
        for (const zelle of z) tr.append(text(el('td'), zelle));
        tb.append(tr);
      }
      t.append(tb);
      return t;
    }
    case 'zuordnen': {
      const g = el('div', 'b-zuordnen');
      const links = el('ol', 'zu-links');
      b.links.forEach((x) => links.append(text(el('li'), x)));
      const rechts = el('ul', 'zu-rechts');
      b.rechts.forEach((x, i) => {
        const li = el('li');
        li.append(el('span', 'zu-buchstabe', [BUCHSTABEN[i] ?? '?']));
        text(li, x);
        rechts.append(li);
      });
      g.append(links, rechts);
      return g;
    }
    case 'woerter': {
      const w = el('div', 'b-woerter');
      for (const x of b.woerter) w.append(text(el('span', 'wort'), x));
      return w;
    }
    case 'svg': {
      const f = el('figure', 'b-svg');
      const holder = el('div', 'svg-holder');
      // SVGs werden ausschließlich von eigenen Generatoren erzeugt (keine Fremdinhalte).
      holder.innerHTML = b.svg;
      // Breite in em, damit SVGs beim Einpassen mitskalieren (Bezug: 40 px Grundschrift)
      if (b.breite) holder.style.width = `calc(${b.breite / 40}em * var(--svg-skala, 1))`;
      f.append(holder);
      if (b.beschriftung) f.append(text(el('figcaption'), b.beschriftung));
      return f;
    }
    case 'kasten': {
      const k = el('div', 'b-kasten');
      if (b.titel) k.append(text(el('div', 'kasten-titel'), b.titel));
      k.append(...renderBausteine(b.inhalt));
      return k;
    }
    case 'spalten': {
      const s = el('div', 'b-spalten');
      s.append(el('div', 'spalte', renderBausteine(b.links)), el('div', 'spalte', renderBausteine(b.rechts)));
      return s;
    }
    case 'seitenumbruch':
      return el('div');
  }
}

/** Teilt Inhalte an Seitenumbrüchen. */
export function seiten(inhalt: Baustein[]): Baustein[][] {
  const out: Baustein[][] = [[]];
  for (const b of inhalt) {
    if (b.t === 'seitenumbruch') out.push([]);
    else out[out.length - 1]!.push(b);
  }
  return out.filter((s) => s.length > 0);
}

/** Buchstabe für Zuordnungen (A, B, C …). */
export function buchstabe(i: number): string {
  return BUCHSTABEN[i] ?? '?';
}
