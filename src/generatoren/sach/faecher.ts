/**
 * Registriert die Wissens-Generatoren aller Sach- und Nebenfächer.
 * Neues Fach: Bank unter content/<fach>/wissen.json anlegen und hier eintragen.
 */
import aes from '../../../content/aes/wissen.json';
import bnt from '../../../content/bnt/wissen.json';
import biologie from '../../../content/biologie/wissen.json';
import chemie from '../../../content/chemie/wissen.json';
import gemeinschaftskunde from '../../../content/gemeinschaftskunde/wissen.json';
import geographie from '../../../content/geographie/wissen.json';
import geschichte from '../../../content/geschichte/wissen.json';
import informatik from '../../../content/informatik/wissen.json';
import physik from '../../../content/physik/wissen.json';
import sachunterricht from '../../../content/sachunterricht/wissen.json';
import technik from '../../../content/technik/wissen.json';
import wbs from '../../../content/wbs/wissen.json';
import musik from '../../../content/musik/wissen.json';
import religionEthik from '../../../content/religion_ethik/wissen.json';
import sport from '../../../content/sport/wissen.json';
import kunstWerken from '../../../content/kunst_werken/wissen.json';
import bildendeKunst from '../../../content/bildende_kunst/wissen.json';
import { registriereWissen } from './_wissen';

const FAECHER: [string, string, unknown, [number, number]][] = [
  ['sachunterricht', 'Sachunterricht', sachunterricht, [1, 4]],
  ['bnt', 'BNT', bnt, [5, 6]],
  ['biologie', 'Biologie', biologie, [7, 10]],
  ['chemie', 'Chemie', chemie, [7, 10]],
  ['physik', 'Physik', physik, [7, 10]],
  ['technik', 'Technik', technik, [7, 10]],
  ['geographie', 'Geographie', geographie, [5, 10]],
  ['geschichte', 'Geschichte', geschichte, [5, 10]],
  ['gemeinschaftskunde', 'Gemeinschaftskunde', gemeinschaftskunde, [7, 10]],
  ['wbs', 'WBS', wbs, [7, 10]],
  ['informatik', 'Informatik', informatik, [7, 10]],
  ['aes', 'AES', aes, [7, 10]],
  ['musik', 'Musik', musik, [1, 10]],
  ['religion_ethik', 'Religion/Ethik', religionEthik, [1, 10]],
  ['sport', 'Sport', sport, [1, 10]],
  ['kunst_werken', 'Kunst/Werken', kunstWerken, [1, 4]],
  ['bildende_kunst', 'Bildende Kunst', bildendeKunst, [5, 10]],
];

for (const [id, name, bank, stufen] of FAECHER) registriereWissen({ id, name }, bank, stufen);
