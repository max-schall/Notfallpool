/**
 * npm run screenshots – nimmt Beispielstunden in 1920×1080 auf (Ordner screenshots/).
 * Jeder Block wird einmal mit Aufgabe und einmal mit eingeblendeter Lösung fotografiert.
 *
 * Eigene Stunden: npm run screenshots -- "#/7/deutsch?d=45&n=M&c=4F2A-3" …
 * Voraussetzung: npm run build (es wird dist/ über file:// geöffnet).
 */
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const STANDARD = ['#/2/mathe?d=45&c=1A2B-0', '#/6/deutsch?d=45&n=M&c=3C4D-1', '#/9/englisch?d=45&n=E&c=5E6F-2'];
const DIST = resolve(import.meta.dirname, '..', 'dist', 'index.html');
const ZIEL = resolve(import.meta.dirname, '..', 'screenshots');

const chrome = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium'].find((p) => p && existsSync(p));

async function main(): Promise<void> {
  if (!existsSync(DIST)) throw new Error('dist/ fehlt – zuerst npm run build');
  mkdirSync(ZIEL, { recursive: true });
  const hashes = process.argv.slice(2).filter((a) => a.startsWith('#'));
  const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [i, hash] of (hashes.length ? hashes : STANDARD).entries()) {
    await page.goto(pathToFileURL(DIST).href + hash);
    await page.waitForSelector('.folie-inhalt');
    const name = hash.replace(/^#\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/-+$/, '');
    const bloecke = await page.locator('.fortschritt > *').count();
    for (let b = 0; b < Math.max(1, bloecke); b++) {
      const datei = `${ZIEL}/${i + 1}-${name}-block${b + 1}`;
      await page.screenshot({ path: `${datei}.png` });
      await page.keyboard.press('l');
      await page.screenshot({ path: `${datei}-loesung.png` });
      await page.keyboard.press('l');
      // zum nächsten Block (Seiten innerhalb des Blocks überspringen)
      for (let s = 0; s < 10; s++) {
        const vorher = await page.locator('.block-meta').textContent();
        await page.keyboard.press('ArrowRight');
        if ((await page.locator('.block-meta').textContent()) !== vorher) break;
      }
    }
    console.log(`✓ ${hash} (${bloecke} Blöcke)`);
  }
  await browser.close();
  console.log(`Screenshots in ${ZIEL}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
