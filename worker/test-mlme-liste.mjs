// Cockpit MLME : page 1 = tous les qualifiés (7/10+) listés, au moins 10 lignes ; pages de détail = note orange à 6/10.
// node worker/test-mlme-liste.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { rendre, rendreDetail } = createRequire(import.meta.url)('../js/mlme-cockpit.js');
const crit = () => Array.from({ length: 10 }, (_, i) => ['C' + i, '', { s: 'ko' }]);
const magasins = (notes) => notes.map((n, k) => ({ r: { magasin: 'M' + k, code: String(k), ar: 'AR', manager: 'X' }, ch: { me: crit(), ml: crit(), sme: { ok: n }, sml: { ok: n }, details: {} } }));
const lignes = h => [...h.matchAll(/<tr class="(q?)">/g)].map(x => x[1]);
// 1) 25 qualifiés : tous listés (25 lignes par colonne, pas de plafond)
let h = rendre(magasins([...Array(25).fill(8), ...Array(30).fill(3)]));
assert.equal(lignes(h).filter(x => x === 'q').length, 50);
assert.equal(lignes(h).length, 50);
// 2) 3 qualifiés : complété avec les plus proches jusqu'à 10 lignes par colonne
h = rendre(magasins([9, 8, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 1]));
assert.equal(lignes(h).length, 20);
assert.equal(lignes(h).filter(x => x === 'q').length, 6);
// 3) pages de détail : 7+ = q (vert), 6 = o (orange), le reste sans classe
const d = rendreDetail(magasins([7, 6, 5, 10, 6])).join('');
assert.equal((d.match(/td class="sc q"/g) || []).length, 4);
assert.equal((d.match(/td class="sc o"/g) || []).length, 4);
assert.equal((d.match(/td class="sc "/g) || []).length, 2);
console.log('cockpit MLME : liste complète des qualifiés et 6/10 en orange : OK');
