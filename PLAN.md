# Notfallpool – Plan (Schritt 1, zur Freigabe)

Stand: 14.12.2026 · Status: **Entwurf, wartet auf OK** · Noch nichts gebaut.

---

## 1. Architektur auf einen Blick

```
Hash-Route ──► Router ──► Ansicht (Start | Fächer | Stunde)
                              │
                     Stundenbauer (Stundenvorlage je Fach × Dauer)
                              │  wählt Generatoren aus der Registry
                              ▼
   Registry ◄── registrieren sich selbst ── Generator-Module (src/generatoren/**)
                              │                     │ lesen
                              ▼                     ▼
                       seeded RNG (mulberry32)   Banken (content/<fach>/*.json, beim Build eingebunden)
                              │
                       Folien-Renderer (1920×1080-Bühne, skaliert) + Timer + Tastatur
```

- **Vite + TypeScript, kein UI-Framework** (Vanilla-TS, kleine DOM-Helfer). Weniger Abhängigkeiten, kleiner Bundle, nichts, das veraltet.
- **Alle Inhalte im Bundle**, kein `fetch` zur Laufzeit. JSON-Banken werden per `import` eingebunden und beim Build mit zod geprüft.
- **Feste 1920×1080-Bühne**, die per CSS `transform: scale()` in jedes Fenster eingepasst wird (mit schwarzen Rändern). Dadurch gilt „32 px bei 1080p“ exakt auf jedem Beamer, und Layouts sind testbar.

### Wichtiger Technik-Punkt: file:// (Doppelklick)
Vite erzeugt standardmäßig `<script type="module" crossorigin>` und teilt den Code in mehrere Dateien auf. **Chrome und Edge blockieren ES-Module unter file://.** Deshalb:
- Build als **ein einziges klassisches Script (IIFE)**, ohne Code-Splitting, `type="module"` und `crossorigin` werden per kleinem Vite-Plugin entfernt. Script-Tag mit `defer`.
- **Schriften als base64 im CSS** (Firefox lädt Schriften unter file:// sonst unter Umständen nicht).
- Service Worker wird nur registriert, wenn `location.protocol` `http:` oder `https:` ist **und** `serviceWorker` im `navigator` vorhanden ist.
- Geschätzte Bundle-Größe nach Phase 3: ca. 1–2 MB unkomprimiert (Text-Banken). Für einen Lehrer-PC unproblematisch, und nach dem ersten Aufruf liegt alles im Cache.

---

## 2. Ordnerstruktur

```
Notfallpool/
├─ .github/workflows/
│  ├─ deploy.yml            # push main: npm ci → test → build → Pages
│  └─ release.yml           # Tag v*: npm ci → test → build → ZIP → Release-Asset (über gh CLI, ohne Fremd-Actions)
├─ config/
│  └─ faecher.json          # Stufe → Fächer ("entwurf": true)
├─ content/                 # NUR Daten, von mir prüfbar
│  ├─ _gemeinsam/namen.json         # diverse Vornamen
│  ├─ deutsch/   wortarten.json, kommasaetze.json, lesetexte-5-6.json, reizwoerter.json, …
│  ├─ englisch/  vokabeln-*.json, verben.json, schreibimpulse.json, …
│  ├─ mathe/     sachkontexte.json  (nur Kontexte/Satzbausteine, Zahlen sind generiert)
│  └─ <fach>/    …                  (Phase 2/3)
├─ public/
│  ├─ fonts/ (Lizenztexte)   icons/ (PWA-Icons, selbst erstellt)
├─ src/
│  ├─ main.ts
│  ├─ kern/       rng.ts, seed.ts, verlauf.ts (localStorage), router.ts, registry.ts, stundenbauer.ts, typen.ts
│  ├─ ui/         buehne.ts, folie.ts, timer.ts, tastatur.ts, kacheln.ts, thema.ts, pwa-hinweis.ts
│  ├─ render/     inhalt.ts (Bausteine → DOM), notensatz.ts (Noten-SVG), uhr.ts, diagramm.ts, geometrie.ts
│  ├─ schema/     banken.ts (zod-Schemas)
│  ├─ generatoren/
│  │  ├─ mathe/ *.ts   ├─ deutsch/ *.ts   ├─ englisch/ *.ts   ├─ … (je Fach ein Ordner)
│  │  └─ index.ts      # import.meta.glob(..., { eager: true }) → Selbstregistrierung
│  ├─ stundenvorlagen/ *.ts   # Blockfolge je Fachgruppe
│  └─ styles/  basis.css, thema-hell.css, thema-dunkel.css, schriften.css
├─ scripts/
│  ├─ review.ts            # npm run review: ungeprüfte Banken + Anzahl Items
│  ├─ screenshots.ts       # Beispielstunden in 1920×1080
│  └─ check-dist.ts        # prüft dist/: keine externen URLs, kein type="module"
├─ tests/
│  ├─ generatoren.test.ts       # 1000 Seeds je Generator × Stufe × Niveau
│  ├─ mathe-loesungen.test.ts   # Lösungen nachrechnen
│  ├─ wiederholung.test.ts      # 5 Stunden ohne Wiederholung
│  ├─ abdeckung.test.ts         # jede Stufe × Fach aus faecher.json hat eine 45-min-Stunde
│  ├─ banken.test.ts            # alle JSON gegen zod-Schema
│  └─ e2e/ueberlauf.spec.ts     # Playwright: kein Überlauf auf der 1920×1080-Bühne
├─ index.html  vite.config.ts  tsconfig.json  package.json  README.md  LICENSE
```

---

## 3. Generator-Interface

```ts
type Niveau = 'G' | 'M' | 'E';            // Kl. 1–4: intern immer 'M'
type Rolle  = 'einstieg' | 'uebung' | 'anwendung' | 'knobel' | 'schreiben' | 'bewegung' | 'diskussion';

interface GeneratorMeta {
  id: string;                 // 'mathe.brueche.kuerzen', global eindeutig, stabil
  fach: FachId;               // 'mathe'
  stufen: [von: number, bis: number];
  niveaus: Niveau[];
  dauerMin: number;           // Richtwert für einen Block, z. B. 10
  typ: Rolle;                 // wofür der Block taugt
  titel: string;              // Schülersprache, z. B. 'Brüche kürzen'
}

interface Kontext {           // optional, damit generate(rng, niveau) einfach bleibt
  stufe: number;
  bank: BankZugriff;          // liefert Items aus dem Stunden-Fenster (s. Abschnitt 5)
  namen: () => string;        // zufälliger Name aus content/_gemeinsam/namen.json
}

interface Aufgabe {
  auftrag: string;            // 'Schreibe in dein Heft: …'  (oben auf der Folie)
  sicherung?: string;         // überschreibt die Standard-Ergebnissicherung
  inhalt: Baustein[];         // was auf der Folie steht
  ids: string[];              // verwendete Item-/Vorlagen-IDs (für Tests und den Verlauf)
}
interface Ergebnis { aufgabe: Aufgabe; loesung: Baustein[]; pruefung?: unknown }

interface Generator extends GeneratorMeta {
  generate(rng: Rng, niveau: Niveau, ctx: Kontext): Ergebnis;
}

// Baustein = kleine, beamerfeste Darstellungstypen statt HTML-Strings:
type Baustein =
  | { t: 'text'; text: string }
  | { t: 'liste'; items: string[]; nummeriert?: boolean; spalten?: 1 | 2 | 3 }
  | { t: 'tabelle'; kopf?: string[]; zeilen: string[][] }
  | { t: 'luecken'; saetze: string[] }               // ___ als Lücke
  | { t: 'zuordnen'; links: string[]; rechts: string[] }
  | { t: 'svg'; art: 'uhr' | 'noten' | 'diagramm' | 'figur' | 'zahlenmauer'; daten: unknown }
  | { t: 'kasten'; titel: string; inhalt: Baustein[] };

// Selbstregistrierung in jeder Datei:
registriere({ id: 'mathe.kopf.plusminus', fach: 'mathe', stufen: [1, 4], …, generate(rng, niveau, ctx) { … } });
```

- `pruefung` enthält maschinenlesbare Werte (z. B. `{ a: 3, b: 4, ergebnis: 7 }`), damit die Tests Mathe-Lösungen unabhängig nachrechnen können.
- Generatoren geben höchstens so viele Teilaufgaben aus, wie auf eine Folie passen (Konstante je Bausteintyp). Zusätzlich verkleinert die Folie die Schrift automatisch, aber **nie unter 32 px** (Kl. 1–2: nie unter 44 px). Ein Playwright-Test prüft über viele Seeds, dass nichts überläuft.

---

## 4. Datenformat der Banken

Eine Datei pro Bank, flache Item-Listen mit stabilen IDs:

```json
{
  "$schema": "../../schema/bank.schema.json",
  "id": "deutsch.wortarten",
  "titel": "Wörter nach Wortart",
  "fach": "deutsch",
  "stufen": [2, 6],
  "geprueft": false,
  "quelle": "eigene Zusammenstellung",
  "items": [
    { "id": "wa-0001", "wort": "Fahrrad", "wortart": "Nomen", "stufe": 2 },
    { "id": "wa-0002", "wort": "rennen",  "wortart": "Verb",  "stufe": 2 }
  ]
}
```

Weitere Itemformen (jeweils eigenes zod-Schema):
- **Quiz:** `{ id, frage, antwort, optionen?: string[], stufe, niveau?: 'G'|'M'|'E' }`
- **Zuordnung/Begriff:** `{ id, begriff, erklaerung, stufe }`
- **Lesetext:** `{ id, titel, text, fragen: [{ frage, antwort }], stufe, woerter }`
- **Satzschablone (Sprachen):** `{ id, schablone: "{name} {verb:3sg} every {zeit}.", slots }`
- **Diskussion/Dilemma:** `{ id, impuls, pro?: string[], contra?: string[], stufe }`

Regeln: IDs ändern sich nie (auch nicht beim Umformulieren). `geprueft` setze ich nur selbst. `npm run review` gibt aus:

```
UNGEPRÜFT  deutsch.wortarten        412 Items   content/deutsch/wortarten.json
UNGEPRÜFT  englisch.vokabeln-5-6    380 Items   …
3 von 41 Banken geprüft.
```

---

## 5. Seed, Code und Wiederholungsschutz

**Vorschlag (leicht abweichend von deinem Text, weil sonst der Code nicht immer dieselbe Stunde liefert):**

- Code = **4 Hex-Zeichen Seed + Stundennummer**, z. B. `4F2A-3`. Er steht klein unten rechts und in der URL: `#/7/mathe?d=45&n=M&c=4F2A-3`.
- Jede Bank wird für einen Seed **stabil gemischt**: Ordnung nach `hash(seed, item.id)`. Neue Items verändern die Reihenfolge der alten nicht.
- Jede Bank hat ein festes **Budget B** = höchstens so viele Items, wie eine Stunde (90 min, beliebiges Niveau) daraus verbrauchen kann. Stunde *n* nutzt nur das Fenster `[n·B, (n+1)·B)`. **Damit sind Wiederholungen bis Stunde ⌊N/B⌋ mathematisch ausgeschlossen**, und der Test prüft einfach `N ≥ 5·B` sowie zusätzlich die tatsächliche Simulation über 5 Stunden.
- **Mit Klassenfeld** („7b“): Pro Klasse × Fach speichert localStorage `{ seed, naechsteStunde, zuletztIds[] }`. Jeder Aufruf mit „Neue Stunde“ geht eine Stundennummer weiter. Ein anderer Lehrer-PC sieht zwar den Verlauf nicht, aber mit dem Code kann man exakt fortsetzen.
- **Ohne Klassenfeld:** zufälliger Seed, Stunde 0. Alles funktioniert.
- **Code eingeben** → identische Stunde, auf jedem Gerät, egal welcher Verlauf.
- Für reine Generatoren (Mathe) gilt dasselbe für die *Vorlagen* (Sachaufgaben-Kontexte, Knobeltypen); Zahlen kommen aus `mulberry32(hash(seed, stunde, stufe, fach, niveau, dauer, block))`. Der Test prüft, dass in 5 Folgestunden kein Aufgabentext doppelt vorkommt.
- `zuletztIds` wird zusätzlich gespeichert (so wie von dir verlangt). Bei einer Kollision, z. B. nach einem Inhalts-Update, wird nur dann gemieden, wenn **kein** Code eingegeben wurde.
- Alle localStorage-Zugriffe laufen über `speicher.ts` mit try/catch. Ohne Speicher gibt es einfach keinen Verlauf.

---

## 6. Aufbau einer Stunde (Stundenvorlagen)

Stundenvorlage je Fachgruppe = Folge von Rollen mit Minuten, getrennt für 45 und 90 min:

| Fachgruppe | 45 min | 90 min |
|---|---|---|
| Mathe | Einstieg 5 · Übung 15 · Anwendung 15 · Knobel 10 | Einstieg 10 · Übung 20 · Übung 20 · Anwendung 25 · Knobel 15 |
| Deutsch | Einstieg 5 · Übung 15 · Lesen *oder* Übung 15 · Schreiben 10 | Einstieg 10 · Übung 20 · Lesen 25 · Schreiben 25 · Spiel 10 |
| Fremdsprachen | Wortschatz 10 · Grammatik 15 · Anwendung 10 · Schreiben 10 | 5 Blöcke analog |
| Sachfächer | Quiz 10 · Begriffe/Zuordnen 15 · Diagramm/Methode 15 · Diskussion/Knobel 5 | 5 Blöcke |
| Musik / Kunst / Sport / Ethik | jeweils eigene 3–4-Block-Folge | 4–5 Blöcke |

- Kl. 1–2: kürzere Blöcke, plus Bewegungspause (aus der Sport-Bank, ohne Material) als eigener Block.
- Jeder Block = eine Folie: **Arbeitsauftrag oben** (Schülersprache), Inhalt, unten die Ergebnissicherung, Block-Timer groß rechts oben.
- Lehrkraft-Hinweis „So läuft die Stunde“ (einklappbar, max. 3 Sätze) wird aus der Vorlage erzeugt.
- Lösung: verborgen, **L** oder Button blendet sie für den aktuellen Block ein bzw. aus.
- Stundenbauer garantiert: kein Generator zweimal in derselben Stunde (außer bewusst „Übung 2“ mit anderem Generator-Parameter).

### Bedienung
- Startseite: 10 große Kacheln. Danach Fachkacheln. Danach die Stunde.
- Leiste (ausblendbar im Vollbild): Klasse-Feld · 45/90 · G/M/E (ab Kl. 5) · Hell/Dunkel · Code eingeben.
- Tasten: ←/→ Block · **N** neue Stunde · **L** Lösung · **F** Vollbild · **T** Timer Start/Pause · (Esc beendet Vollbild wie üblich).
- Schriften: Andika (SIL OFL) für Kl. 1–2. Für alle anderen schlage ich **Atkinson Hyperlegible** (OFL, sehr gut lesbar auf Beamern) vor. Beide werden einmalig von der offiziellen Quelle geladen, auf Latin + deutsche Zeichen reduziert und ins Repo gelegt.

---

## 7. Tests & Qualitätssicherung

| Test | Inhalt |
|---|---|
| `generatoren.test.ts` | jeder Generator × jede Stufe × jedes Niveau × 1000 Seeds: keine Exception, nichtleerer Auftrag und Lösung, kein `NaN`/`undefined`/`{slot}` im Text, Teilaufgaben-Limit eingehalten |
| `mathe-loesungen.test.ts` | Nachrechnen aus `pruefung` mit unabhängiger Implementierung (Brüche exakt über BigInt-Rational, Gleichungen durch Einsetzen) |
| `wiederholung.test.ts` | je Stufe × Fach × Niveau × Dauer: 5 Folgestunden, keine Item-ID und kein Aufgabentext doppelt, plus `N ≥ 5·B` je Bank |
| `abdeckung.test.ts` | jede Kombination aus `faecher.json` erzeugt eine 45-min-Stunde mit 3–5 Blöcken |
| `banken.test.ts` | alle JSON gegen zod, IDs eindeutig, `geprueft` vorhanden |
| `e2e/ueberlauf.spec.ts` | Playwright (mit vorhandenem Chrome, kein Browser-Download nötig): Stichprobe von Stunden, kein Element läuft aus der Bühne, Schrift ≥ 32 px |
| `check-dist.ts` | `dist/` enthält keine `http(s)://`-Verweise auf fremde Hosts, kein `type="module"`, nur relative Pfade |

CI: Tests (inkl. e2e) rot ⇒ kein Deploy, kein Release.

---

## 8. Deployment

- **deploy.yml:** `on: push: branches [main]`. Job `build`: checkout → setup-node 22 → `npm ci` → `npm test` → `npm run build` → `check-dist` → `actions/upload-pages-artifact`. Job `deploy` (`needs: build`) → `actions/deploy-pages`. Permissions: `pages: write`, `id-token: write`.
- **release.yml:** `on: push: tags ['v*']`. Gleiche Prüfungen, dann `cd dist && zip -r ../notfallpool-<tag>.zip .` und `gh release create`/`upload` mit `GITHUB_TOKEN`.
- **PWA:** `vite-plugin-pwa` (generateSW, `registerType: 'prompt'`, Workbox wird mitgebündelt, keine CDN-Workbox). Precache aller Dateien, `start_url: './'`, `scope: './'`. Bei neuer Version: kleiner Hinweis unten links „Neue Version verfügbar – neu laden“.
- **CNAME:** nicht angelegt.
- URL nach dem Deploy: `https://max-schall.github.io/Notfallpool/`. Unterpfad-Test lokal mit `npx vite preview --base /notfallpool/`, file://-Test mit Chromium und Firefox per Skript.

---

## 9. Fächerzuordnung (config/faecher.json, Entwurf)

Genau dein Vorschlag, mit `"entwurf": true`. **Punkte, die ich beim Schreiben bemerkt habe und die du bitte prüfst** (ich ändere nichts eigenmächtig):
- Englisch in der Grundschule BW beginnt seit der Umstellung 2018/19 meines Wissens erst ab Klasse 3. Im Entwurf steht trotzdem 1–4 (Kl. 1–2 dann sehr spielerisch, mündlich).
- Chemie beginnt in der Sek I meist erst ab Klasse 8, Geschichte, Gemeinschaftskunde und Ethik je nach Schulart und Jahrgang später als Klasse 7. Für einen Notfallpool schadet ein „zu früh“ gelistetes Fach kaum, ist aber eine Auswahl mehr.
- Technik, AES und Informatik sind Wahlpflicht- bzw. Profilfächer und nicht in jeder Klasse vorhanden.

---

## 10. Geplante Generatoren je Stufe × Fach

Legende: **[G]** = vollständig generativ, **[B]** = Bank mit zufälliger Auswahl und Reihenfolge, **[S]** = Schablone × Wortbank (kombinatorisch). Niveau G/M/E steuert Zahlenraum, Anzahl der Schritte, Hilfen.

### Phase 1 – Mathematik [G]

| Generator | Stufen | Rolle |
|---|---|---|
| Kopfrechnen Plus/Minus (ZR 10 → 20 → 100 → 1000) | 1–4 | Einstieg |
| Zahlenmauern, Rechendreiecke (mit Lücken, auch rückwärts) | 1–4 | Übung/Knobel |
| Zahlenfolgen fortsetzen | 1–7 | Einstieg/Knobel |
| Einmaleins, Division mit Rest | 2–5 | Einstieg/Übung |
| Stellenwerte, Runden, Zahlen ordnen | 2–6 | Übung |
| Uhrzeit lesen (SVG-Uhr), Zeitspannen | 2–5 | Übung |
| Größen umrechnen (Geld, Länge, Gewicht, Zeit, Fläche, Volumen) | 2–8 | Übung |
| Schriftlich addieren/subtrahieren | 3–6 | Übung |
| Schriftlich multiplizieren/dividieren | 4–7 | Übung |
| Überschlagen und Schätzen | 4–8 | Einstieg |
| Umfang/Fläche Rechteck & zusammengesetzte Figuren (SVG) | 3–7 | Anwendung |
| Brüche: kürzen, erweitern, vergleichen, rechnen | 5–8 | Übung |
| Dezimalzahlen: rechnen, umwandeln | 5–7 | Übung |
| Negative Zahlen | 6–8 | Übung |
| Dreisatz (proportional/antiproportional) | 6–9 | Anwendung |
| Winkel, Dreiecke (Winkelsumme) | 5–8 | Übung |
| Volumen/Oberfläche Quader, Prisma, Zylinder | 6–10 | Anwendung |
| Prozent: Grundwert, Prozentwert, Prozentsatz; Zinsen | 7–10 | Übung/Anwendung |
| Terme vereinfachen, ausmultiplizieren, binomische Formeln | 7–10 | Übung |
| Lineare Gleichungen | 7–10 | Übung |
| Lineare Funktionen (Wertetabelle, Steigung, Gerade aus 2 Punkten) | 8–10 | Übung |
| Potenzen, Wurzeln, Zehnerpotenzen | 8–10 | Übung |
| Pythagoras, Kreis (Umfang/Fläche) | 8–10 | Anwendung |
| Lineare Gleichungssysteme | 9–10 | Übung (M/E) |
| Quadratische Gleichungen | 9–10 | Übung (E) |
| Statistik: Mittelwert, Median, Diagramm lesen (SVG) | 4–10 | Anwendung |
| Wahrscheinlichkeit (Würfel, Urnen, Glücksräder) | 6–10 | Anwendung |
| Sachaufgaben (Kontext-Schablonen × Zahlen × Namen, nach Stufe) | 2–10 | Anwendung |
| Knobel: Zahlenrätsel „Ich denke mir eine Zahl“, Mini-Sudoku 4×4/6×6, magische Quadrate, Rechenpyramiden rückwärts, Ziffernrätsel | 1–10 | Knobel |

### Phase 1 – Deutsch

| Generator | Stufen | Art |
|---|---|---|
| Silben zählen, Reimwörter, Anlaute | 1–3 | [B] |
| Artikel der/die/das, Einzahl/Mehrzahl | 1–4 | [B] |
| Wörter nach dem ABC ordnen | 2–5 | [B] |
| Wortarten sortieren (Nomen/Verb/Adjektiv → später alle) | 2–8 | [B] |
| Groß- und Kleinschreibung (Text in Großbuchstaben korrigieren) | 2–7 | [S] |
| s/ss/ß, ie/i, Dehnung/Schärfung (Lückenwörter) | 3–7 | [B] |
| Wortfamilien, Wortfelder, Synonyme/Gegenteile | 3–8 | [B] |
| Verben in Zeitformen setzen | 3–8 | [S] |
| Satzglieder bestimmen (Umstellprobe) | 5–8 | [S] |
| Kommasetzung | 5–10 | [B] |
| das/dass | 6–9 | [B] |
| Aktiv/Passiv, indirekte Rede (Konjunktiv I) | 7–10 | [S] |
| Fehlertext korrigieren (Fehler werden in korrekte Sätze eingebaut) | 4–9 | [S] |
| Fremdwörter, Sprichwörter erklären | 6–10 | [B] |
| Lesetexte mit Fragen (selbst geschrieben, nach Stufenband) | 1–10 | [B] |
| Reizwortgeschichte (3 Reizwörter aus Wortbank) | 2–8 | [S] |
| Perspektivwechsel (Situation × Figur) | 5–10 | [S] |
| Geschichten-Starter, Elfchen, Brief/Mail, Argumentieren (These × Textsorte) | 2–10 | [S] |
| Wortspiele: Wörterkette, Buchstabensalat, Wörter aus einem Wort | 1–7 | [S] |

### Phase 1 – Englisch

| Generator | Stufen | Art |
|---|---|---|
| Vocabulary nach Themenfeldern (DE↔EN, odd one out, Buchstabensalat, Kategorien) – Themen je Stufenband: colours, numbers, animals, family, food, school, clothes, body, weather, hobbies, house, town, travel, jobs, media, environment | 1–10 | [B] |
| Numbers & time (Zahlen ausschreiben, Uhrzeit) | 2–6 | [G] |
| Simple present (he/she/it-s, Fragen mit do/does, Verneinung) | 5–7 | [S] |
| Present progressive | 5–7 | [S] |
| Simple past (regelmäßig/unregelmäßig) | 6–8 | [S] |
| Going-to-future / will | 6–8 | [S] |
| Present perfect vs. simple past | 7–9 | [S] |
| Comparison of adjectives, plural, some/any, much/many | 5–8 | [S] |
| Passive, if-clauses (I/II), reported speech | 8–10 | [S] |
| Fragen bilden (question words) | 4–8 | [S] |
| Writing prompts (Thema × Textsorte × Pflichtwörter) | 3–10 | [S] |
| Dialogue / role-play cards | 4–10 | [S] |
| Reading texts mit Fragen | 5–10 | [B] |
| Kl. 1–2: Wort-Bild-Spiele ohne Schreiben, „Simon says“ als Bewegungsblock | 1–2 | [B] |

### Phase 2 – Sachfächer & Naturwissenschaften (Kurzliste)

Gemeinsame Generator-Typen, gefüttert von je einer Bank pro Fach × Stufenband: **Quiz-Runde** (Teamwertung), **Begriff ↔ Erklärung zuordnen**, **Lückentext**, **Richtig/Falsch mit Begründung**, **Diagramm/Tabelle lesen** (generierte, als fiktiv gekennzeichnete Daten, als SVG), **Methodenkarte** (Mindmap, Steckbrief, Zeitstrahl, Karteikarten), **Ordnen/Sortieren** (z. B. Zeitstrahl).
- Sachunterricht 1–4, BNT 5–6, Biologie, Chemie, Physik, Technik 7–10: **nur Theorie**, keine Experimente, keine Anleitungen zum praktischen Arbeiten. Diese Banken bekommen im Schema ein Pflichtfeld `"nurTheorie": true`, und ein Test durchsucht sie nach Wörtern wie „Versuch durchführen“, „anzünden“, „erhitzen“.
- Geographie, Geschichte, Gemeinschaftskunde, WBS: nur stabiles Wissen (Kontinente, Klimazonen, Epochen, Grundbegriffe der Demokratie), keine Personen des Tagesgeschehens, keine aktuellen Zahlen.
- Informatik: Binärzahlen [G], Algorithmen in Alltagssprache, Begriffe-Quiz.
- AES: Ernährung und Haushalt theoretisch (Nährstoffe, Lebensmittelpyramide), keine Küchenpraxis.

### Phase 3 – Musik, Kunst, Religion/Ethik, Sport, Französisch

- **Musik:** Notenlesen (Violinschlüssel, Notennamen) und Rhythmus (Notenwerte, Takt ergänzen) als SVG [G], Musikbegriffe [B], Instrumentenquiz [B], Rhythmus-Klatschen als Bewegungsblock.
- **Kunst (Kunst/Werken, Bildende Kunst):** Zeichenauftrag = Motiv × Technik × Regel [S], z. B. „Zeichne *einen Baum* nur mit *Linien* und *ohne den Stift abzusetzen*“, Farbenlehre-Quiz, Bildbeschreibung zu einem Muster.
- **Religion/Ethik:** Diskussionsfragen, Dilemmata, Positionslinie, Pro/Contra-Aufträge [B], konfessionsneutral formuliert.
- **Sport (Klassenzimmer):** Regelkunde-Quiz [B], Bewegungspausen ohne Material [B], Fair-Play-Fragen.
- **Französisch (ab 6):** analog Englisch, aber kleiner: Vokabeln nach Themen, avoir/être/-er-Verben, Artikel, Zahlen, Schreibimpulse.
- Gemeinschaftskunde-Dilemmata werden mit der Ethik-Bank kombiniert.

---

## 11. Offene Fragen an dich

1. **Seed/Code-Verfahren** (Abschnitt 5, Fenster statt Meideliste, Code `4F2A-3`): einverstanden?
2. **Taste N:** ganze Stunde neu (mein Vorschlag) oder nur der aktuelle Block?
3. **Schrift für Kl. 3–10:** Atkinson Hyperlegible ok, oder lieber nur Andika für alle bzw. Systemschrift?
4. **Playwright im CI** für den Überlauf-Test: ok? Es kommt kein Browser-Download hinzu, weil der vorinstallierte Chrome auf dem Runner genutzt wird. Es läuft dann aber etwas länger, ca. 1–2 Minuten.
5. Lizenz für das Repo: MIT für den Code, **CC BY-SA 4.0** für `content/`?

Nach deinem OK starte ich mit Phase 1.
