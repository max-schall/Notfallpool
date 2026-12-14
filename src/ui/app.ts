import { ENTWURF, STUFEN, fachInfo, faecherDerStufe } from '../kern/config';
import { hatInhalte } from '../kern/registry';
import { el } from '../render/inhalt';
import { ICON } from './icons';
import { geheZu, leseRoute, type Route } from './router';
import { StundenAnsicht } from './stunde';
import { aktuellesThema, wechsleThema } from './thema';

let aktiveStunde: StundenAnsicht | null = null;

export function starteApp(wurzel: HTMLElement): void {
  const zeichne = () => {
    aktiveStunde?.zerstoere();
    aktiveStunde = null;
    const r = leseRoute();
    wurzel.replaceChildren();
    document.body.classList.toggle('klein', r.seite !== 'start' && r.stufe <= 2);
    if (r.seite === 'start') wurzel.append(startSeite());
    else if (r.seite === 'stufe') wurzel.append(stufenSeite(r.stufe));
    else {
      if (!r.generator && (!fachInfo(r.fach) || !faecherDerStufe(r.stufe).some((f) => f.id === r.fach))) {
        geheZu({ seite: 'stufe', stufe: r.stufe }, true);
        return;
      }
      aktiveStunde = new StundenAnsicht(wurzel, r as Extract<Route, { seite: 'stunde' }>);
    }
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', zeichne);
  zeichne();
}

function themaKnopf(): HTMLButtonElement {
  const b = el('button', 'knopf knopf-icon');
  b.type = 'button';
  const setze = () => {
    const hell = aktuellesThema() === 'hell';
    b.innerHTML = hell ? ICON.mond : ICON.sonne;
    b.title = hell ? 'Dunkles Design' : 'Helles Design';
    b.setAttribute('aria-label', b.title);
  };
  setze();
  b.addEventListener('click', () => {
    wechsleThema();
    setze();
  });
  return b;
}

function kopf(titel: string, zurueck?: { text: string; ziel: Route }): HTMLElement {
  const k = el('header', 'seitenkopf');
  if (zurueck) {
    const a = el('a', 'knopf zurueck');
    a.href = zurueck.ziel.seite === 'start' ? '#/' : `#/${(zurueck.ziel as { stufe: number }).stufe}`;
    a.innerHTML = ICON.zurueck;
    a.append(zurueck.text);
    k.append(a);
  }
  k.append(el('h1', undefined, [titel]), el('div', 'abstand'), themaKnopf());
  return k;
}

function startSeite(): HTMLElement {
  const s = el('main', 'seite seite-start');
  s.append(kopf('Notfallpool · Vertretungsstunde'));
  s.append(el('p', 'seiten-hinweis', ['Welche Klasse vertreten Sie?']));
  const gitter = el('nav', 'kachel-gitter stufen');
  for (const st of STUFEN) {
    const a = el('a', 'kachel kachel-stufe');
    a.href = `#/${st}`;
    a.append(el('span', 'kachel-zahl', [String(st)]), el('span', 'kachel-text', ['Klasse']));
    gitter.append(a);
  }
  s.append(gitter);
  s.append(
    el('footer', 'seiten-fuss', [
      'Alle Aufgaben entstehen im Browser. Es werden keine Daten gesendet. ',
      'Tasten in der Stunde: ← → Block · L Lösung · T Timer · F Vollbild · N neue Aufgaben.',
    ]),
  );
  return s;
}

function stufenSeite(stufe: number): HTMLElement {
  const s = el('main', 'seite seite-stufe');
  s.append(kopf(`Klasse ${stufe}`, { text: 'Klassen', ziel: { seite: 'start' } }));
  s.append(el('p', 'seiten-hinweis', ['Welches Fach?']));
  const gitter = el('nav', 'kachel-gitter faecher');
  for (const f of faecherDerStufe(stufe)) {
    const da = hatInhalte(f.id, stufe);
    const a = el(da ? 'a' : 'div', `kachel kachel-fach${da ? '' : ' leer'}`);
    if (a instanceof HTMLAnchorElement) a.href = `#/${stufe}/${f.id}?d=45${stufe >= 5 ? '&n=M' : ''}`;
    a.style.setProperty('--fachfarbe', f.farbe);
    a.append(el('span', 'kachel-kurz', [f.kurz]), el('span', 'kachel-text', [f.name]));
    if (!da) a.append(el('span', 'kachel-bald', ['folgt bald']));
    gitter.append(a);
  }
  s.append(gitter);
  if (ENTWURF) s.append(el('footer', 'seiten-fuss', ['Fächerliste: Entwurf.']));
  return s;
}
