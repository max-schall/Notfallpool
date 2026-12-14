import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BankKopf, ITEM_SCHEMATA, NUR_THEORIE } from '../src/schema/banken';

const WURZEL = join(__dirname, '..', 'content');

function jsonDateien(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? jsonDateien(p) : f.endsWith('.json') ? [p] : [];
  });
}

describe('Inhaltsbanken', () => {
  const dateien = jsonDateien(WURZEL);
  it('es gibt Banken', () => expect(dateien.length).toBeGreaterThan(5));
  const ids = new Set<string>();

  for (const datei of dateien) {
    const name = relative(WURZEL, datei);
    it(`${name} entspricht dem Schema`, () => {
      const roh: unknown = JSON.parse(readFileSync(datei, 'utf8'));
      const kopf = BankKopf.parse(roh);
      expect(ids.has(kopf.id), `Bank-ID doppelt: ${kopf.id}`).toBe(false);
      ids.add(kopf.id);
      const ordner = name.split(/[\\/]/)[0]!;
      if (!ordner.startsWith('_') && ordner !== 'sport') expect(kopf.fach, 'fach passt nicht zum Ordner').toBe(ordner);
      const schema = ITEM_SCHEMATA[kopf.id];
      expect(schema, `kein Item-Schema für ${kopf.id} in src/schema/banken.ts`).toBeDefined();
      const itemIds = new Set<string>();
      kopf.items.forEach((it, i) => {
        const r = schema!.safeParse(it);
        expect(r.success, `${name} Item ${i} (${it.id}): ${r.error?.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join('; ')}`).toBe(true);
        expect(itemIds.has(it.id), `${name}: Item-ID doppelt ${it.id}`).toBe(false);
        itemIds.add(it.id);
        const st = (it as { stufen?: [number, number] }).stufen;
        if (st) {
          expect(st[0] >= kopf.stufen[0] && st[1] <= kopf.stufen[1], `${name} ${it.id}: Stufen außerhalb der Bank`).toBe(true);
        }
      });
    });
  }
});

describe('Englisch-Grammatik: Themen und Sätze passen zusammen', () => {
  it('jedes Thema hat mindestens 6 Sätze, jeder Satz ein bekanntes Thema', () => {
    const b = JSON.parse(readFileSync(join(WURZEL, 'englisch', 'grammatik.json'), 'utf8')) as {
      themen: { id: string; stufen: [number, number] }[];
      items: { thema: string; stufen: [number, number] }[];
    };
    for (const t of b.themen) {
      const s = b.items.filter((x) => x.thema === t.id);
      expect(s.length, t.id).toBeGreaterThanOrEqual(6);
      for (const x of s) expect(x.stufen, t.id).toEqual(t.stufen);
    }
    for (const x of b.items) expect(b.themen.some((t) => t.id === x.thema), x.thema).toBe(true);
  });
});

describe('Naturwissenschaften: nur Theorie', () => {
  /** Formulierungen, die auf praktische Versuche oder Gefahren hindeuten */
  const VERBOTEN = [
    /versuch(e|s)? (durch|auf)/i,
    /führ(e|t) (den|einen|das) .*durch/i,
    /\bexperimentier/i,
    /anzünden|zünde\b|zündet\b|streichh/i,
    /\berhitze\b|\berhitzt (ihr|es|das)\b/i,
    /bunsenbrenner|teelicht|kerze anz/i,
    /probier(e|t) (es )?(selbst )?aus/i,
    /\bmisch(e|t) (die|das|zwei)/i,
    /\bbaue? .*nach\b/i,
    /\bschneide\b|\bmesser\b/i,
  ];
  for (const fach of NUR_THEORIE) {
    const p = join(WURZEL, fach, 'wissen.json');
    it(`${fach}: "nurTheorie": true und keine Versuchsanleitungen`, () => {
      if (!existsSync(p)) return;
      const roh = readFileSync(p, 'utf8');
      const b = JSON.parse(roh) as { nurTheorie?: boolean };
      expect(b.nurTheorie, `${fach}: nurTheorie fehlt`).toBe(true);
      for (const v of VERBOTEN) {
        const m = roh.match(v);
        expect(m, `${fach}: verdächtige Formulierung „${m?.[0]}“`).toBeNull();
      }
    });
  }
});
