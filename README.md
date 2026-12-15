# Notfallpool – Vertretungsstunden auf Knopfdruck

Sofort einsetzbare Beamer-Stunden für Vertretungen an einer Gemeinschaftsschule
(Klasse 1–10). Klasse wählen, Fach wählen, fertig – ohne Vorbereitung,
ohne Kopien, ohne Anmeldung.

> **Hinweis:** Die Fächerzuordnung in `config/faecher.json` ist ein **Entwurf**
> und muss mit dem Bildungsplan der Schule abgeglichen werden. Alle Inhaltsbanken
> sind als `"geprueft": false` markiert, bis eine Fachlehrkraft sie durchgesehen hat
> (`npm run review` zeigt den Stand).

---

## 1. Bedienung für Lehrkräfte

Klasse und Fach antippen – die Stunde (45 oder 90 Minuten) erscheint sofort mit
mehreren Blöcken (45 min: 3–5, 90 min: bis zu 8), jeder mit Arbeitsauftrag,
Zeit und Ergebnissicherung. Die Zeiten richten sich nach dem Umfang der
Aufgabe, meist 5–15 Minuten. Mit **→ / ←**
(oder Presenter-Fernbedienung) blättern Sie durch die Blöcke, **T** startet den
Timer, **L** blendet die Lösung ein und aus. Ist die Zeit um, steht die Lösung
30 Sekunden lang da, dann folgt automatisch der nächste Block mit laufendem
Timer; jede Taste (→, ←, L, T, Esc) oder „Hier bleiben“ unterbricht das. **N** erzeugt eine ganz neue
Stunde, **F** schaltet Vollbild ein; „Ablauf“ oben rechts erklärt
den Ablauf in drei Sätzen. Wer die Klasse (z. B. „7b“) einträgt, bekommt beim
nächsten Mal andere Aufgaben, und der Code unten rechts (z. B. `4F2A-3`) holt
genau diese Stunde jederzeit wieder.

| Taste | Funktion |
|---|---|
| → / Bild ↓ | nächster Block / nächste Seite |
| ← / Bild ↑ | zurück |
| L | Lösung ein/aus |
| T | Timer starten/anhalten; nach Ablauf: hier bleiben |
| N | neue Stunde |
| F | Vollbild |
| Esc | automatisches Weiterschalten abbrechen / Lösung schließen |

Für Klasse 5–10 gibt es oben die Niveaus **G / M / E** (Standard: M).

## 2. Einrichtung auf GitHub Pages

1. Im Repository auf GitHub: **Settings → Pages → Build and deployment →
   Source: „GitHub Actions“** auswählen.
2. Änderungen auf den Branch `main` pushen. Der Workflow „Deploy“ prüft
   zuerst alle Tests – **nur wenn alles grün ist**, wird veröffentlicht.
3. Die Adresse steht danach unter **Settings → Pages** und im Workflow-Lauf
   (Reiter **Actions → Deploy → deploy**), normalerweise
   `https://<benutzername>.github.io/Notfallpool/`.

Eine eigene Domain ist optional: Dafür eine Datei `public/CNAME` mit dem
Domainnamen anlegen (bisher bewusst nicht vorhanden).

## 3. Alternative: Schulserver oder offline

1. Auf GitHub unter **Releases** das neueste `notfallpool-vX.Y.Z.zip`
   herunterladen.
2. Entpacken und
   - den Inhalt in einen beliebigen Ordner des **Schulwebservers** hochladen
     (keine Server-Konfiguration nötig), **oder**
   - direkt **`index.html` doppelklicken** – die Seite läuft dann ganz ohne
     Internet und ohne Server vom USB-Stick oder Schulrechner.

Über http(s) aufgerufen, speichert sich die Seite beim ersten Besuch im Browser
(Service Worker) und funktioniert danach auch ohne Internet. Gibt es eine neue
Version, erscheint unten der Hinweis „Neue Version verfügbar – neu laden“.

Ein neues Release entsteht automatisch, wenn ein Tag `v*` gepusht wird
(z. B. `git tag v1.0.0 && git push --tags`).

## 4. Datenschutz

Die Seite ist rein statisch: kein Backend, kein Login, keine Formulare, keine
Cookies, kein Tracking, keine Analytics und **keine externen Ressourcen**
(Schriften, Icons und Bibliotheken sind mitgebündelt). Eingetragene
Klassenbezeichnungen und die Liste der zuletzt gezeigten Aufgaben bleiben
ausschließlich im Browser des jeweiligen Geräts (localStorage).

**Wichtig:** GitHub protokolliert beim Aufruf einer GitHub-Pages-Seite die
**IP-Adressen der Besucherinnen und Besucher**. Vor dem offiziellen Einsatz an der
Schule sollte das mit der/dem **Datenschutzbeauftragten der Schule** geklärt
werden. Die gleichwertige Alternative ohne GitHub ist das ZIP aus Abschnitt 3
(Schulserver oder lokal per Doppelklick).

## 5. Für Maintainer: Inhalte und Generatoren ergänzen

```bash
npm ci            # einmalig
npm run dev       # Entwicklungsserver
npm test          # alle Unit-Tests (Generatoren, Mathe-Nachrechnung, Wiederholung, Abdeckung, Schemata)
npm run build     # Typprüfung, Build nach dist/, Prüfung auf externe Ressourcen
npm run test:e2e  # Build + Browser-Test (Überlauf aller Folien, file://, Unterpfad)
npm run review    # ungeprüfte Inhaltsbanken auflisten
npm run screenshots  # Beispielstunden als 1920×1080-Bilder nach screenshots/
```

**Eine Item-Bank erweitern:** Einfach Einträge in der JSON-Datei unter
`content/<fach>/` ergänzen – jede Zeile braucht eine neue, eindeutige `id`.
Danach `npm test`: Das Schema in `src/schema/banken.ts` prüft die Felder,
der Wiederholungstest prüft, ob die Bank für fünf Stunden ohne Wiederholung reicht.

```json
{ "id": "fw-061", "wort": "Kompetenz", "bedeutung": "Fähigkeit, Können", "stufen": [8, 10] }
```

**Einen Generator ergänzen:** Eine neue Datei unter `src/generatoren/<fach>/`
anlegen – sie registriert sich beim Import selbst, Menü und Stundenplanung
finden sie automatisch. Dateien mit `_` am Anfang sind Hilfsdateien.

```ts
import bank from '../../../content/deutsch/fremdwoerter.json';
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';

interface Fremdwort { id: string; wort: string; bedeutung: string; stufen: number[] }
const WOERTER = items<Fremdwort>(bank);

registriere({
  id: 'deutsch.fremdwort-raten',
  fach: 'deutsch',
  stufen: [7, 10],          // Klassenstufen von–bis
  niveaus: ['G', 'M', 'E'],
  dauerMin: 10,             // Richtdauer in Minuten
  typ: 'einstieg',          // Rolle in der Stunde: einstieg, uebung, anwendung, lesen, schreiben, spiel …
  titel: 'Fremdwörter raten',
  budget: 4,                // höchstens so viele Items pro Stunde aus einem Pool
  generate(rng, niveau, ctx) {
    // ctx.ziehe sorgt für den Wiederholungsschutz über mehrere Stunden
    const w = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(WOERTER, ctx.stufe), 4, 4);
    return {
      aufgabe: {
        auftrag: 'Erkläre die Wörter mit eigenen Worten.',
        inhalt: [{ t: 'woerter', woerter: w.map((x) => x.wort) }],
      },
      loesung: [{ t: 'liste', items: w.map((x) => `**${x.wort}** – ${x.bedeutung}`) }],
    };
  },
});
```

Zufall immer über `rng` (nie `Math.random`), damit der Code unten rechts die
Stunde exakt wiederherstellt. Mathe-Generatoren (und einige Sach-Generatoren wie
Klimadiagramm, Binärzahlen oder Notenwerte) geben zusätzlich `pruefung` zurück; der Test
rechnet jede Lösung unabhängig nach.

**Ein Sach- oder Nebenfach ergänzen:** Für Fächer ohne eigene Rechen-Generatoren
genügt eine Wissensbank `content/<fach>/wissen.json` mit Einträgen der Typen
`begriff`, `quiz`, `rf` (richtig/falsch), `luecke`, `ordnen`, `sortieren`,
`thema` und `diskussion`. Eingetragen wird sie in
`src/generatoren/sach/faecher.ts`; daraus entstehen automatisch die passenden
Aufgabenformate. Ein Format erscheint nur für Klassenstufen, in denen die Bank
für fünf Stunden ohne Wiederholung reicht. Naturwissenschaftliche Banken tragen
`"nurTheorie": true`; ein Test lehnt dort Versuchs- und Experimentieranleitungen ab.

```json
{ "id": "bio-101", "typ": "rf", "aussage": "Pilze gehören zu den Pflanzen.", "wahr": false,
  "begruendung": "Falsch: Pilze bilden ein eigenes Reich.", "stufen": [7, 10] }
```

---

**Lizenz:** Code unter MIT (`LICENSE`), Inhalte in `content/` unter
CC BY-SA 4.0 (`content/LICENSE`), Schriften unter SIL Open Font License
(`public/fonts/`).
