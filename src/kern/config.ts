import faecherConfig from '../../config/faecher.json';

export interface FachInfo {
  id: string;
  name: string;
  farbe: string;
  kurz: string;
}

export const ENTWURF: boolean = faecherConfig.entwurf;

const faecher = faecherConfig.faecher as Record<string, Omit<FachInfo, 'id'>>;
const stufen = faecherConfig.stufen as Record<string, string[]>;

export function fachInfo(id: string): FachInfo | undefined {
  const f = faecher[id];
  return f ? { id, ...f } : undefined;
}

export function faecherDerStufe(stufe: number): FachInfo[] {
  return (stufen[String(stufe)] ?? []).map((id) => fachInfo(id)).filter((f): f is FachInfo => !!f);
}

export function alleKombinationen(): { stufe: number; fach: string }[] {
  const out: { stufe: number; fach: string }[] = [];
  for (const [s, liste] of Object.entries(stufen)) for (const f of liste) out.push({ stufe: Number(s), fach: f });
  return out;
}

export const STUFEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
