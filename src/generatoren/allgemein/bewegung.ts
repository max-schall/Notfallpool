import bank from '../../../content/sport/bewegungspausen.json';
import { fuerStufe, items } from '../../kern/bank';
import { registriere } from '../../kern/registry';

interface Pause {
  id: string;
  titel: string;
  schritte: string[];
  stufen: number[];
}
const PAUSEN = items<Pause>(bank);

registriere({
  id: 'allgemein.bewegungspause',
  fach: 'allgemein',
  stufen: [1, 10],
  niveaus: ['G', 'M', 'E'],
  dauerMin: 5,
  typ: 'bewegung',
  titel: 'Bewegungspause',
  budget: 1,
  generate(_rng, _n, ctx) {
    const [p] = ctx.ziehe(`kl${ctx.stufe}`, fuerStufe(PAUSEN, ctx.stufe), 1, 1);
    return {
      aufgabe: {
        auftrag: `Bewegungspause: ${p!.titel}`,
        zusatz: '',
        inhalt: [{ t: 'liste', items: p!.schritte }],
      },
      loesung: [{ t: 'text', text: 'Hier gibt es keine Lösung – Hauptsache, alle haben sich bewegt!' }],
    };
  },
});
