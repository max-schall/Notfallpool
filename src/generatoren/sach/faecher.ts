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
];

for (const [id, name, bank, stufen] of FAECHER) registriereWissen({ id, name }, bank, stufen);
