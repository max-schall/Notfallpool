/** 32-Bit-Hash (FNV-1a mit Avalanche) über beliebige Teile. */
export function hash(...teile: (string | number)[]): number {
  let h = 0x811c9dc5;
  const s = teile.join('␟');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** mulberry32: kleiner, schneller, reproduzierbarer PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  private readonly f: () => number;
  constructor(seed: number) {
    this.f = mulberry32(seed);
  }
  static aus(...teile: (string | number)[]): Rng {
    return new Rng(hash(...teile));
  }
  /** Zahl in [0, 1). */
  zahl(): number {
    return this.f();
  }
  /** Ganzzahl in [von, bis] (beide inklusive). */
  int(von: number, bis: number): number {
    if (bis < von) [von, bis] = [bis, von];
    return von + Math.floor(this.f() * (bis - von + 1));
  }
  /** Ganzzahl in [von, bis] ohne die Werte in `ausser`. */
  intOhne(von: number, bis: number, ausser: number[]): number {
    for (let i = 0; i < 200; i++) {
      const z = this.int(von, bis);
      if (!ausser.includes(z)) return z;
    }
    for (let z = von; z <= bis; z++) if (!ausser.includes(z)) return z;
    throw new Error(`intOhne: kein Wert in [${von}, ${bis}] frei`);
  }
  chance(p: number): boolean {
    return this.f() < p;
  }
  waehle<T>(arr: readonly T[]): T {
    if (arr.length === 0) throw new Error('waehle: leere Liste');
    return arr[Math.floor(this.f() * arr.length)]!;
  }
  gewichtet<T>(arr: readonly T[], gewicht: (x: T) => number): T {
    const summe = arr.reduce((s, x) => s + gewicht(x), 0);
    let r = this.f() * summe;
    for (const x of arr) {
      r -= gewicht(x);
      if (r < 0) return x;
    }
    return arr[arr.length - 1]!;
  }
  mische<T>(arr: readonly T[]): T[] {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.f() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }
  /** k verschiedene Elemente. */
  stichprobe<T>(arr: readonly T[], k: number): T[] {
    return this.mische(arr).slice(0, Math.min(k, arr.length));
  }
  vorzeichen(): 1 | -1 {
    return this.f() < 0.5 ? 1 : -1;
  }
}
