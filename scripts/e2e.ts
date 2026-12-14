/**
 * End-to-End-Prüfung des fertigen Builds (dist/) in einem echten Chromium:
 *  1. file:// – Startseite und eine Stunde laden ohne JS-Fehler, kein Service Worker
 *  2. Überlauf – jeder Generator × Stufe × Niveau × mehrere Seeds, jede Seite und die Lösung
 *     müssen ohne Scrollen auf die 1920×1080-Bühne passen
 *  3. vite preview unter /notfallpool/ – Seite lädt, Service Worker registriert sich
 *
 * Aufruf: npm run test:e2e   (baut vorher)
 * Optionen: --schnell (weniger Seeds), CHROME_PATH=/pfad/zu/chrome
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Page } from 'playwright-core';
import { createServer } from 'vite';
import type * as CodeModul from '../src/kern/code';
import type * as RegistryModul from '../src/kern/registry';

/** Lädt die Generatoren über Vite (wegen import.meta.glob und JSON-Importen). */
async function ladeGeneratoren() {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  try {
    await vite.ssrLoadModule('/src/generatoren/index.ts');
    const reg = (await vite.ssrLoadModule('/src/kern/registry.ts')) as typeof RegistryModul;
    const code = (await vite.ssrLoadModule('/src/kern/code.ts')) as typeof CodeModul;
    return { generatoren: reg.alleGeneratoren().map((g) => ({ id: g.id, fach: g.fach, stufen: g.stufen, niveaus: g.niveaus })), formatiereCode: code.formatiereCode };
  } finally {
    await vite.close();
  }
}

const SCHNELL = process.argv.includes('--schnell');
const SEEDS = SCHNELL ? [0x1a2b] : [0x1a2b, 0x7f00, 0xbeef, 0x0042];
const DIST = resolve(import.meta.dirname, '..', 'dist', 'index.html');

function chromePfad(): string | undefined {
  const kandidaten = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  return kandidaten.find((p) => p && existsSync(p));
}

const fehler: string[] = [];
const melde = (s: string) => {
  fehler.push(s);
  console.log('  ✗ ' + s);
};

async function warteAufFolie(page: Page): Promise<void> {
  await page.waitForFunction(() => document.querySelector('.folie .folie-inhalt, .folie-fehler') !== null, null, { timeout: 5000 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function pruefeFolie(page: Page, wo: string): Promise<void> {
  const r = await page.evaluate(() => {
    const ue = document.querySelectorAll('.ueberlauf').length;
    const err = document.querySelector('.folie-fehler')?.textContent ?? '';
    const f = document.querySelector<HTMLElement>('.folie-inhalt');
    const fs = f ? parseFloat(getComputedStyle(f).fontSize) : 0;
    return { ue, err, fs };
  });
  if (r.err) melde(`${wo}: Fehlerfolie: ${r.err}`);
  if (r.ue) melde(`${wo}: Inhalt passt nicht auf die Folie`);
  if (r.fs && r.fs < 32) melde(`${wo}: Schrift ${r.fs}px < 32px`);
}

async function pruefeLoesung(page: Page, wo: string): Promise<void> {
  await page.keyboard.press('l');
  const zuViel = await page.evaluate(() => {
    const l = document.querySelector<HTMLElement>('.loesung-inhalt');
    if (!l) return 'keine Lösung';
    return l.scrollHeight > l.clientHeight + 2 || l.scrollWidth > l.clientWidth + 2 ? 'Lösung passt nicht' : '';
  });
  if (zuViel) melde(`${wo}: ${zuViel}`);
  await page.keyboard.press('l');
}

async function main(): Promise<void> {
  if (!existsSync(DIST)) throw new Error('dist/ fehlt – zuerst npm run build');
  const pfad = chromePfad();
  console.log('Chrome:', pfad ?? '(Playwright-Standard)');
  const browser = await chromium.launch(pfad ? { executablePath: pfad } : {});
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => melde(`JS-Fehler: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') melde(`Konsole: ${m.text()}`);
  });
  const basis = pathToFileURL(DIST).href;
  const { generatoren, formatiereCode } = await ladeGeneratoren();

  // 1. file://
  console.log('1) file://');
  await page.goto(basis);
  await page.waitForSelector('.kachel');
  const swDatei = await page.evaluate(() => navigator.serviceWorker?.controller ?? null);
  if (swDatei) melde('Service Worker unter file:// aktiv');
  await page.goto(basis + '#/3/mathe?d=45');
  await warteAufFolie(page);
  await pruefeFolie(page, 'file:// Kl.3 Mathe');

  // 2. Überlauf aller Generatoren
  console.log('2) Überlauf aller Generatoren');
  let n = 0;
  for (const g of generatoren) {
    const fehlerVorher = fehler.length;
    for (let stufe = g.stufen[0]; stufe <= g.stufen[1]; stufe++) {
      const niveaus = stufe <= 4 ? ['M'] : g.niveaus;
      for (const niveau of niveaus) {
        for (const [i, seed] of SEEDS.entries()) {
          const code = formatiereCode({ seed, nummer: i });
          const hash = `#/${stufe}/${g.fach}?d=45&n=${niveau}&c=${code}&g=${encodeURIComponent(g.id)}`;
          await page.evaluate((h) => {
            location.hash = h;
          }, hash);
          await warteAufFolie(page);
          const wo = `${g.id} Kl.${stufe} ${niveau} ${code}`;
          // alle Seiten des Blocks
          for (let s = 0; s < 8; s++) {
            await pruefeFolie(page, `${wo} S.${s + 1}`);
            const weiter = await page.evaluate(() => document.querySelector('.weiterblaettern') !== null);
            if (!weiter) break;
            await page.keyboard.press('ArrowRight');
            await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
          }
          await pruefeLoesung(page, wo);
          n++;
          // neue Seite erzwingen, damit der Zustand (Seite, Lösung) zurückgesetzt ist
          await page.evaluate(() => {
            location.hash = '#/';
          });
        }
      }
    }
    console.log(`  ${fehler.length === fehlerVorher ? '✓' : '✗'} ${g.id}`);
  }
  console.log(`  ${n} Folien geprüft`);

  // 3. vite preview unter /notfallpool/
  console.log('3) vite preview --base /notfallpool/');
  const port = 4179;
  const server = spawn('npx', ['vite', 'preview', '--base', '/notfallpool/', '--port', String(port), '--strictPort'], {
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });
  try {
    const url = `http://localhost:${port}/notfallpool/`;
    for (let i = 0; i < 50; i++) {
      try {
        if ((await fetch(url)).ok) break;
      } catch {
        /* Server startet noch */
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    const p2 = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    p2.on('pageerror', (e) => melde(`preview JS-Fehler: ${e.message}`));
    await p2.goto(url);
    await p2.waitForSelector('.kachel');
    const sw = await p2.evaluate(async () => {
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 8000))]);
      return !!reg;
    });
    if (!sw) melde('preview: Service Worker nicht registriert');
    const manifest = await p2.evaluate(() => document.querySelector('link[rel=manifest]')?.getAttribute('href'));
    if (!manifest) melde('preview: Manifest-Link fehlt');
    await p2.goto(url + '#/7/deutsch?d=90&n=E');
    await warteAufFolie(p2);
    await pruefeFolie(p2, 'preview Kl.7 Deutsch');
  } finally {
    server.kill();
  }

  await browser.close();
  if (fehler.length) {
    console.log(`\n${fehler.length} Fehler.`);
    process.exit(1);
  }
  console.log('\ne2e: alles ok');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
