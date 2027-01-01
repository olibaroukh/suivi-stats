// T07-MARGES : lecture de « Total France Hors Internet » (69,9 % sur le fichier de novembre 2026) et période du fichier.
// node worker/test-marges-hors-internet.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const XLSX = require('../lib/xlsx.full.min.js');
const Sources = (() => { const root = {}; const f = new Function('self', require('node:fs').readFileSync(new URL('../js/engine/sources.js', import.meta.url), 'utf8') + '\nreturn self.Sources || (typeof module!=="undefined"&&module.exports);'); return f(root) || root.Sources; })();
const g = ['', '', '', '', '', '', 'VERRES', '', '', '', '', 'CONTACTO + BV', '', '', '', '', 'M+S+A', '', '', '', '', 'AUDIO', '', '', '', '', 'TOTAL', '', '', '', ''];
const h = ['', 'N°', '', '', 'MAGASINS', 'Ouverture', 'C', ...['CA HT', 'ACHATS', 'MARGE', 'Coef', '% Marge'], ...['CA HT', 'ACHATS', 'MARGE', 'Coef', '% Marge'], ...['CA HT', 'ACHATS', 'MARGE', 'Coef', '% Marge'], ...['CA HT', 'ACHATS', 'MARGE', 'Coef', '% Marge'], ...['CA HT', 'ACHATS', 'MARGE', 'Coef', '% Marge']];
const blocs = (ca, mg) => [ca, 0, mg, 1, .5];
const mag = (c, nom, ca, mg) => ['', 1, 'France', c, nom, '07/1991', 'EUR', ...blocs(ca, mg), ...blocs(0, 0), ...blocs(0, 0), ...blocs(0, 0), ...blocs(ca, mg)];
const aoa = [['TOTAL by Cat'], ['', 'PERIODE', 'de 12/2025 à 11/2026'], [], g, h,
  mag('001001', 'BOULOGNE', 1000, 700), mag('001802', 'SITE INTERNET', 100, 30),
  ['F', '', 'TOTAL France', '', '', '', 'EUR', ...Array(20).fill(0), 1100, 0, 730, 1, .66],
  ['FHI', '', 'Total France Hors Internet', '', '', '', 'EUR', ...Array(20).fill(0), 1000, 0, 699, 3.33, .699]];
const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'TOTAL by Cat');
const r = Sources.marges(XLSX, wb);
assert.equal(r.periode, 'de 12/2025 à 11/2026');
assert.ok(r.horsInternet, 'ligne hors internet lue');
assert.equal(r.horsInternet.ca, 1000); assert.equal(r.horsInternet.marge, 699);
console.log('T07-MARGES : total France hors internet lu : OK');
