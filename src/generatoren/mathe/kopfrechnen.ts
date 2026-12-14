import { registriere } from '../../kern/registry';
import { eindeutig, rechenliste } from './_hilfen';

registriere({
  id: 'mathe.kopf.plusminus',
  fach: 'mathe',
  stufen: [1, 4],
  niveaus: ['G', 'M', 'E'],
  dauerMin: 5,
  typ: 'einstieg',
  titel: 'Kopfrechnen: Plus und Minus',
  generate(rng, _niveau, ctx) {
    const grenze = [10, 20, 100, 1000][ctx.stufe - 1]!;
    const r = eindeutig(10, () => {
      if (rng.chance(0.5)) {
        const a = rng.int(1, grenze - 1);
        const b = rng.int(1, grenze - a);
        return { frage: `${a} + ${b} = ___`, antwort: `${a} + ${b} = **${a + b}**`, pruef: { art: 'term', term: `${a}+${b}`, erg: a + b } };
      }
      const a = rng.int(2, grenze);
      const b = rng.int(1, a - 1);
      return { frage: `${a} − ${b} = ___`, antwort: `${a} − ${b} = **${a - b}**`, pruef: { art: 'term', term: `${a}-${b}`, erg: a - b } };
    });
    return rechenliste('Rechne im Kopf. Schreibe nur die Ergebnisse in dein Heft.', r, 2);
  },
});
