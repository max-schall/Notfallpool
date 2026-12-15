import { parseCode, type Code } from '../kern/code';
import { fachInfo } from '../kern/config';
import { formatiereCode } from '../kern/code';
import { generator } from '../kern/registry';
import { baueStunde, fuehreAus, type StundenAnfrage } from '../kern/stundenbauer';
import type { Niveau, Stunde } from '../kern/typen';
import { letzteKlasse, merkeKlasse, naechsterCode } from '../kern/verlauf';
import { el, renderBausteine, seiten, text } from '../render/inhalt';
import { ICON } from './icons';
import { geheZu, type Route } from './router';
import { aktuellesThema, wechsleThema } from './thema';
import { BlockTimer, formatZeit } from './timer';

type StundenRoute = Extract<Route, { seite: 'stunde' }>;

/** Wird gesetzt, wenn nach einem Routenwechsel ausdrücklich eine neue Stunde kommen soll. */
let erzwingeNeu = false;

/** So lange bleibt die Lösung nach Ablauf des Timers stehen, bevor es weitergeht. */
const NACHLAUF_SEK = 30;
const BUEHNE_B = 1920;
const BUEHNE_H = 1080;
const ROLLEN_NAME: Record<string, string> = {
  einstieg: 'Einstieg',
  uebung: 'Übung',
  anwendung: 'Anwendung',
  knobel: 'Knobeln',
  lesen: 'Lesen',
  schreiben: 'Schreiben',
  bewegung: 'Bewegungspause',
  diskussion: 'Diskussion',
  spiel: 'Spiel',
};

export class StundenAnsicht {
  private stunde!: Stunde;
  private block = 0;
  private seite = 0;
  private loesungAn = false;
  private timer!: BlockTimer;
  /** läuft, während nach Ablauf eines Timers die Lösung gezeigt wird */
  private nachlauf: { ende: number; intervall: number } | undefined;
  private readonly wurzel: HTMLElement;
  private readonly buehne: HTMLElement;
  private readonly rahmen: HTMLElement;
  private readonly hinweisText: HTMLElement;
  private readonly klasseFeld: HTMLInputElement;
  private readonly codeFeld: HTMLInputElement;
  private readonly aufraeumen: (() => void)[] = [];

  constructor(
    container: HTMLElement,
    private route: StundenRoute,
  ) {
    const fach = fachInfo(route.fach) ?? { id: route.fach, name: 'Vorschau', farbe: '#555f6e', kurz: '' };
    this.wurzel = el('div', 'ansicht-stunde');
    this.wurzel.style.setProperty('--fachfarbe', fach.farbe);

    // ---------- Leiste für die Lehrkraft ----------
    const leiste = el('header', 'leiste');
    const zurueck = el('a', 'knopf zurueck');
    zurueck.href = `#/${route.stufe}`;
    zurueck.innerHTML = ICON.zurueck;
    zurueck.append(`Klasse ${route.stufe}`);
    const titel = el('h1', 'leiste-titel', [fach.name]);
    titel.title = fach.name;
    leiste.append(zurueck, titel);

    leiste.append(
      this.segment(
        'Dauer',
        [
          ['45', '45 min'],
          ['90', '90 min'],
        ],
        String(route.dauer),
        (v) => this.aendereRoute({ dauer: v === '90' ? 90 : 45 }),
      ),
    );
    if (route.stufe >= 5) {
      leiste.append(
        this.segment(
          'Niveau',
          [
            ['G', 'G'],
            ['M', 'M'],
            ['E', 'E'],
          ],
          route.niveau,
          (v) => this.aendereRoute({ niveau: v as Niveau }),
        ),
      );
    }

    this.klasseFeld = el('input', 'feld feld-klasse');
    this.klasseFeld.placeholder = 'z. B. 7b';
    this.klasseFeld.maxLength = 8;
    this.klasseFeld.value = letzteKlasse();
    this.klasseFeld.title = 'Optional: Klasse eintragen, damit bei der nächsten Vertretung andere Aufgaben kommen.';
    this.klasseFeld.addEventListener('change', () => {
      merkeKlasse(this.klasseFeld.value);
      this.neueStunde(false);
    });
    leiste.append(el('label', 'feldgruppe', [el('span', 'feld-label', ['Klasse']), this.klasseFeld]));

    const neu = this.knopf(ICON.neu, 'Neue Aufgaben', 'Neue Aufgaben (N)', () => this.neueStunde(true));
    leiste.append(neu);

    this.codeFeld = el('input', 'feld feld-code');
    this.codeFeld.placeholder = 'Code';
    this.codeFeld.maxLength = 9;
    this.codeFeld.title = 'Code einer früheren Stunde eingeben (steht unten rechts auf jeder Folie).';
    this.codeFeld.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.ladeCode();
    });
    const codeLaden = el('button', 'knopf', ['Laden']);
    codeLaden.type = 'button';
    codeLaden.addEventListener('click', () => this.ladeCode());
    leiste.append(el('div', 'feldgruppe', [this.codeFeld, codeLaden]));

    const hinweis = el('details', 'hinweis');
    const sum = el('summary', 'knopf');
    sum.innerHTML = ICON.info;
    sum.append('Ablauf');
    this.hinweisText = el('div', 'hinweis-text');
    hinweis.append(sum, this.hinweisText);
    leiste.append(el('div', 'abstand'), hinweis);

    const thema = this.knopf(aktuellesThema() === 'hell' ? ICON.mond : ICON.sonne, '', 'Hell/Dunkel', () => {
      wechsleThema();
      thema.innerHTML = aktuellesThema() === 'hell' ? ICON.mond : ICON.sonne;
    });
    leiste.append(thema, this.knopf(ICON.vollbild, '', 'Vollbild (F)', () => vollbild()));

    // ---------- Bühne ----------
    this.rahmen = el('div', 'buehne-rahmen');
    this.buehne = el('div', 'buehne');
    this.rahmen.append(this.buehne);
    this.wurzel.append(leiste, this.rahmen);
    container.append(this.wurzel);

    const onResize = () => this.skaliere();
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onResize);
    const onKey = (e: KeyboardEvent) => this.taste(e);
    document.addEventListener('keydown', onKey);
    this.aufraeumen.push(() => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onResize);
      document.removeEventListener('keydown', onKey);
    });

    this.ladeStunde(erzwingeNeu);
    erzwingeNeu = false;
    this.skaliere();
  }

  zerstoere(): void {
    this.stoppeNachlauf();
    this.timer?.stopp();
    for (const f of this.aufraeumen) f();
  }

  // ---------- Stunde laden ----------

  private anfrage(c: Code): StundenAnfrage {
    return {
      stufe: this.route.stufe,
      fach: this.route.fach,
      dauer: this.route.dauer,
      niveau: this.route.niveau,
      seed: c.seed,
      nummer: c.nummer,
    };
  }

  private ladeStunde(neu: boolean): void {
    let c: Code | null = this.route.code ? parseCode(this.route.code) : null;
    if (!c) {
      c = naechsterCode(this.route.stufe, this.route.fach, this.klasseFeld.value, neu, (k) =>
        baueStunde(this.anfrage(k)).bloecke.flatMap((b) => b.ids),
      );
    }
    try {
      const g = this.route.generator ? generator(this.route.generator) : undefined;
      if (g) {
        // Vorschau eines einzelnen Generators (für die Pflege und die Überlauf-Tests)
        const block = fuehreAus(g, this.anfrage(c), g.dauerMin);
        this.stunde = {
          ...this.anfrage(c),
          code: formatiereCode(c),
          bloecke: [block],
          hinweis: `Vorschau: ${g.id}`,
        };
      } else {
        this.stunde = baueStunde(this.anfrage(c));
      }
    } catch (err) {
      console.error(err);
      this.zeigeFehler();
      return;
    }
    this.stoppeNachlauf();
    this.timer?.stopp();
    this.timer = new BlockTimer(
      this.stunde.bloecke.map((b) => b.minuten),
      () => this.zeichneTimer(),
      (i) => this.zeitUm(i),
    );
    this.block = 0;
    this.seite = 0;
    this.loesungAn = false;
    this.hinweisText.replaceChildren(
      el('p', undefined, [this.stunde.hinweis]),
      el('p', 'hinweis-tasten', ['Tasten: ← → Block · L Lösung · T Timer · F Vollbild · N neue Aufgaben']),
    );
    this.zeichne();
  }

  private neueStunde(neu: boolean): void {
    if (this.route.code) {
      // Ein eingegebener Code wird verlassen
      this.route = { ...this.route };
      delete this.route.code;
      erzwingeNeu = neu;
      geheZu(this.route, true);
      return;
    }
    this.ladeStunde(neu);
  }

  private ladeCode(): void {
    const c = parseCode(this.codeFeld.value);
    if (!c) {
      this.codeFeld.classList.add('fehler');
      return;
    }
    this.codeFeld.classList.remove('fehler');
    this.codeFeld.value = '';
    geheZu({ ...this.route, code: `${c.seed.toString(16).toUpperCase()}-${c.nummer}` }, true);
  }

  private aendereRoute(teil: Partial<StundenRoute>): void {
    geheZu({ ...this.route, ...teil }, true);
  }

  // ---------- Darstellung ----------

  private skaliere(): void {
    const r = this.rahmen.getBoundingClientRect();
    const s = Math.min(r.width / BUEHNE_B, r.height / BUEHNE_H);
    this.buehne.style.transform = `translate(-50%, -50%) scale(${s > 0 ? s : 1})`;
  }

  private zeigeFehler(): void {
    this.buehne.replaceChildren(
      el('div', 'folie folie-fehler', [
        el('p', 'b-text gross', ['Hier ist leider etwas schiefgelaufen.']),
        el('p', 'b-text', ['Klicken Sie oben auf „Neue Aufgaben“ oder drücken Sie N.']),
      ]),
    );
  }

  private zeichne(): void {
    const st = this.stunde;
    const b = st.bloecke[this.block]!;
    const seitenListe = seiten(b.aufgabe.inhalt);
    const anzahlSeiten = Math.max(1, seitenListe.length);
    this.seite = Math.min(this.seite, anzahlSeiten - 1);
    const letzteSeite = this.seite === anzahlSeiten - 1;

    const folie = el('section', `folie rolle-${b.rolle}`);
    folie.dataset.generator = b.generatorId;

    // Kopf
    const punkte = el('div', 'fortschritt');
    st.bloecke.forEach((_, i) => {
      const p = el('button', `punkt${i === this.block ? ' aktiv' : ''}${i < this.block ? ' fertig' : ''}`);
      p.type = 'button';
      p.title = `Block ${i + 1}`;
      p.addEventListener('click', () => this.zuBlock(i));
      punkte.append(p);
    });
    const kopfLinks = el('div', 'kopf-links', [
      el('div', 'block-meta', [
        `Block ${this.block + 1} von ${st.bloecke.length} · ${ROLLEN_NAME[b.rolle] ?? ''} · ${b.minuten} min`,
      ]),
      el('div', 'block-titel', [b.titel]),
    ]);
    const timerKnopf = el('button', 'timer');
    timerKnopf.type = 'button';
    timerKnopf.title = 'Timer starten/anhalten (T)';
    timerKnopf.addEventListener('click', () => this.timerTaste());
    folie.append(el('div', 'folie-kopf', [kopfLinks, punkte, timerKnopf]));

    // Arbeitsauftrag
    const auftrag = el('div', 'auftrag');
    auftrag.innerHTML = ICON.stift;
    auftrag.append(text(el('span', 'auftrag-text'), b.aufgabe.auftrag));
    folie.append(auftrag);

    // Inhalt
    const inhalt = el('div', 'folie-inhalt');
    inhalt.append(...renderBausteine(seitenListe[this.seite] ?? []));
    folie.append(inhalt);

    if (letzteSeite && b.zusatz) {
      const z = el('div', 'zusatz');
      z.innerHTML = ICON.stern;
      z.append(text(el('span'), b.zusatz));
      folie.append(z);
    } else if (!letzteSeite) {
      folie.append(el('div', 'zusatz weiterblaettern', [`Seite ${this.seite + 1} von ${anzahlSeiten} – weiter mit →`]));
    }

    // Lösung (verdeckt)
    const loesung = el('div', 'loesung');
    loesung.hidden = !this.loesungAn;
    const lInhalt = el('div', 'loesung-inhalt');
    lInhalt.append(el('div', 'loesung-titel', ['Lösung']), ...renderBausteine(b.loesung));
    loesung.append(lInhalt);
    if (this.nachlauf) {
      const bleiben = this.knopf(ICON.uhr, 'Hier bleiben', 'Automatisches Weiterschalten abbrechen (Esc)', () => {
        this.stoppeNachlauf();
        this.zeichne();
      });
      loesung.append(el('div', 'nachlauf', [el('span', 'nachlauf-text'), bleiben]));
    }
    folie.append(loesung);

    // Fuß
    const sicherung = el('div', 'sicherung');
    sicherung.innerHTML = ICON.haken;
    sicherung.append(text(el('span'), b.sicherung));
    const zurueck = this.knopf(ICON.zurueck, '', 'Zurück (←)', () => this.zurueck(), 'knopf-folie');
    const weiter = this.knopf(ICON.weiter, '', 'Weiter (→)', () => this.weiter(), 'knopf-folie');
    const lKnopf = this.knopf(
      ICON.auge,
      this.loesungAn ? 'Lösung aus' : 'Lösung',
      'Lösung zeigen (L)',
      () => this.loesungUmschalten(),
      'knopf-folie knopf-loesung',
    );
    zurueck.disabled = this.block === 0 && this.seite === 0;
    weiter.disabled = this.block === st.bloecke.length - 1 && letzteSeite;
    const code = el('div', 'code', [`Code ${st.code}`]);
    code.title = 'Mit diesem Code lässt sich genau diese Stunde wieder aufrufen.';
    folie.append(el('div', 'folie-fuss', [sicherung, el('div', 'fuss-rechts', [zurueck, lKnopf, weiter, code])]));

    this.buehne.replaceChildren(folie);
    this.zeichneTimer();
    this.zeichneNachlauf();
    this.einpassen();
  }

  private einpassen(): void {
    const klein = this.route.stufe <= 2;
    const basis = klein ? 56 : 42;
    const min = klein ? 44 : 32;
    const passe = (c: HTMLElement | null) => {
      if (!c) return;
      let g = basis;
      c.style.fontSize = `${g}px`;
      const zuViel = () => c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1;
      c.style.removeProperty('--svg-skala');
      while (zuViel() && g > min) {
        g -= 2;
        c.style.fontSize = `${g}px`;
      }
      // Grafiken dürfen weiter schrumpfen als die Schrift
      for (let s = 0.95; zuViel() && s >= 0.55 && c.querySelector('.svg-holder'); s -= 0.05) {
        c.style.setProperty('--svg-skala', s.toFixed(2));
      }
      c.classList.toggle('ueberlauf', zuViel());
    };
    passe(this.buehne.querySelector<HTMLElement>('.folie-inhalt'));
    const l = this.buehne.querySelector<HTMLElement>('.loesung');
    if (l && !l.hidden) passe(l.querySelector<HTMLElement>('.loesung-inhalt'));
  }

  private zeichneTimer(): void {
    const t = this.buehne.querySelector<HTMLButtonElement>('.timer');
    if (!t) return;
    const z = this.timer.zustand(this.block);
    t.innerHTML = ICON.uhr;
    t.append(z.rest <= 0 ? 'Zeit um!' : formatZeit(z.rest));
    t.classList.toggle('laeuft', z.laeuft);
    t.classList.toggle('abgelaufen', z.rest <= 0);
    t.classList.toggle('bereit', !z.laeuft && z.rest > 0);
  }

  private zeichneNachlauf(): void {
    const t = this.buehne.querySelector<HTMLElement>('.nachlauf-text');
    if (!t || !this.nachlauf) return;
    const rest = Math.max(0, (this.nachlauf.ende - Date.now()) / 1000);
    t.textContent = `Weiter zu Block ${this.block + 2} in ${formatZeit(rest)}`;
  }

  // ---------- Automatik nach Ablauf des Timers ----------

  /** Timer ist abgelaufen: Lösung zeigen und nach NACHLAUF_SEK zum nächsten Block. */
  private zeitUm(i: number): void {
    if (i !== this.block) return;
    this.stoppeNachlauf();
    this.loesungAn = true;
    if (this.block < this.stunde.bloecke.length - 1) {
      const ende = Date.now() + NACHLAUF_SEK * 1000;
      const intervall = window.setInterval(() => {
        if (Date.now() >= ende) {
          this.stoppeNachlauf();
          this.zuBlock(this.block + 1);
          this.timer.starte(this.block);
        } else this.zeichneNachlauf();
      }, 250);
      this.nachlauf = { ende, intervall };
    }
    this.zeichne();
  }

  private stoppeNachlauf(): void {
    if (this.nachlauf) window.clearInterval(this.nachlauf.intervall);
    this.nachlauf = undefined;
  }

  /** T oder Klick auf den Timer; im Nachlauf heißt das: hier bleiben. */
  private timerTaste(): void {
    if (this.nachlauf) {
      this.stoppeNachlauf();
      this.zeichne();
    } else this.timer.umschalten(this.block);
  }

  // ---------- Steuerung ----------

  private zuBlock(i: number, seite = 0): void {
    if (i < 0 || i >= this.stunde.bloecke.length) return;
    this.stoppeNachlauf();
    this.block = i;
    this.seite = seite;
    this.loesungAn = false;
    this.zeichne();
  }

  private weiter(): void {
    this.stoppeNachlauf();
    const n = seiten(this.stunde.bloecke[this.block]!.aufgabe.inhalt).length;
    if (this.seite < n - 1) {
      this.seite++;
      this.zeichne();
    } else this.zuBlock(this.block + 1);
  }

  private zurueck(): void {
    this.stoppeNachlauf();
    if (this.seite > 0) {
      this.seite--;
      this.zeichne();
    } else if (this.block > 0) {
      const n = seiten(this.stunde.bloecke[this.block - 1]!.aufgabe.inhalt).length;
      this.zuBlock(this.block - 1, Math.max(0, n - 1));
    }
  }

  private loesungUmschalten(): void {
    this.stoppeNachlauf();
    this.loesungAn = !this.loesungAn;
    this.zeichne();
  }

  private taste(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const ziel = e.target as HTMLElement | null;
    if (ziel && (ziel.tagName === 'INPUT' || ziel.tagName === 'TEXTAREA' || ziel.isContentEditable)) return;
    if (!this.stunde) return;
    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
        this.weiter();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        this.zurueck();
        break;
      case 'l':
      case 'L':
        this.loesungUmschalten();
        break;
      case 'n':
      case 'N':
        this.neueStunde(true);
        break;
      case 'f':
      case 'F':
        vollbild();
        break;
      case 't':
      case 'T':
        this.timerTaste();
        break;
      case 'Escape':
        if (this.nachlauf) {
          this.stoppeNachlauf();
          this.zeichne();
        } else if (this.loesungAn) this.loesungUmschalten();
        return;
      default:
        return;
    }
    e.preventDefault();
  }

  // ---------- Helfer ----------

  private knopf(icon: string, beschriftung: string, titel: string, f: () => void, klasse = ''): HTMLButtonElement {
    const b = el('button', `knopf ${klasse}`.trim());
    b.type = 'button';
    b.innerHTML = icon;
    if (beschriftung) b.append(el('span', undefined, [beschriftung]));
    b.title = titel;
    b.setAttribute('aria-label', titel);
    b.addEventListener('click', () => {
      f();
      b.blur();
    });
    return b;
  }

  private segment(
    label: string,
    optionen: [string, string][],
    aktiv: string,
    f: (v: string) => void,
  ): HTMLElement {
    const g = el('div', 'segment');
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', label);
    g.append(el('span', 'feld-label', [label]));
    for (const [wert, text_] of optionen) {
      const b = el('button', `seg${wert === aktiv ? ' aktiv' : ''}`, [text_]);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(wert === aktiv));
      b.addEventListener('click', () => {
        if (wert !== aktiv) f(wert);
      });
      g.append(b);
    }
    return g;
  }
}

function vollbild(): void {
  try {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  } catch {
    /* Vollbild nicht erlaubt: ignorieren */
  }
}
