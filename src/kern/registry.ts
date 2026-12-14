import type { Generator, Niveau, Rolle } from './typen';

const generatoren = new Map<string, Generator>();

/** Jeder Generator ruft das beim Import selbst auf. */
export function registriere(g: Generator): Generator {
  if (generatoren.has(g.id)) throw new Error(`Generator-ID doppelt: ${g.id}`);
  if (g.stufen[0] > g.stufen[1]) throw new Error(`Stufen falsch bei ${g.id}`);
  generatoren.set(g.id, g);
  return g;
}

export function alleGeneratoren(): Generator[] {
  return [...generatoren.values()];
}

export function generator(id: string): Generator | undefined {
  return generatoren.get(id);
}

export function passendeGeneratoren(fach: string, stufe: number, niveau: Niveau, rollen?: Rolle[]): Generator[] {
  return alleGeneratoren().filter(
    (g) =>
      g.fach === fach &&
      stufe >= g.stufen[0] &&
      stufe <= g.stufen[1] &&
      (stufe <= 4 || g.niveaus.includes(niveau)) &&
      (!rollen || rollen.includes(g.typ)),
  );
}

export function hatInhalte(fach: string, stufe: number): boolean {
  return alleGeneratoren().some((g) => g.fach === fach && stufe >= g.stufen[0] && stufe <= g.stufen[1]);
}
