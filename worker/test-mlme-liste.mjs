//  ; pages de détail = note orange à 6/10.
// node worker/test-mlme-liste.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { rendre, rendreDetail } = createRequire(import.meta.url)('../js/mlme-cockpit.js');
const crit = () => Array.from({ length: 10 }, (_, i) => ['C' + i, '', { s: 'ko' }]);
const magasins = (notes) => notes.map((n, k) => ({ r: { magasin: 'M' + k, code: String(k), ar: 'AR', manager: 'X' }, ch: { me: crit(), ml: crit(), sme: { ok: n }, sml: { ok: n }, details: {} } }));
const lignes = h => [...h.matchAll(/<tr class="(q|o)?">/g)].map(x => x[1] || '');
// 1) 25 qualifiés : tous listés, puis complétés par les plus proches (non qualifiés), au plus 60 lignes par colonne
let h = rendre(magasins([...Array(25).fill(8), ...Array(30).fill(3)]));
assert.equal(lignes(h).filter(x => x === 'q').length, 50);
assert.equal(lignes(h).length, 110); // 55 magasins x 2 colonnes
// 2) 3 qualifiés + deux à 6/10 : le complément suit l'ordre des notes, les 6/10 sont marqués « o » (orange), les autres sans classe
h = rendre(magasins([9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 1]));
assert.equal(lignes(h).length, 26);
assert.equal(lignes(h).filter(x => x === 'q').length, 6);
assert.equal(lignes(h).filter(x => x === 'o').length, 4);
// 3) pages de détail : 7+ = q (vert), 6 = o (orange), le reste sans classe
const d = rendreDetail(magasins([7, 6, 5, 10, 6])).join('');
assert.equal((d.match(/td class="sc q"/g) || []).length, 4);
assert.equal((d.match(/td class="sc o"/g) || []).length, 4);
assert.equal((d.match(/td class="sc "/g) || []).length, 2);
console.log('cockpit MLME : liste complète des qualifiés et 6/10 en orange : OK');
