/** Code einer Stunde: 4 Hex-Zeichen Seed + Stundennummer, z. B. „4F2A-3“. */
export interface Code {
  seed: number;
  nummer: number;
}

export function formatiereCode(c: Code): string {
  return `${c.seed.toString(16).toUpperCase().padStart(4, '0')}-${c.nummer}`;
}

export function parseCode(text: string): Code | null {
  const m = /^\s*([0-9a-fA-F]{1,4})(?:\s*[-–·.\s]\s*(\d{1,4}))?\s*$/.exec(text);
  if (!m) return null;
  return { seed: parseInt(m[1]!, 16), nummer: m[2] ? parseInt(m[2], 10) : 0 };
}

export function zufallsSeed(): number {
  try {
    const a = new Uint16Array(1);
    crypto.getRandomValues(a);
    return a[0]!;
  } catch {
    return Math.floor(Math.random() * 0x10000);
  }
}
