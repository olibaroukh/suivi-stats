// Cockpit « Franchisé – nom » (plusieurs groupes) : node worker/test-cockpit-franchises.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../js/cockpit.js');
const ref = [
  { code: '1', actif: 'Oui', pays: 'FRANCE', type: 'Franchise', groupe: 'OLIVIER ET AMELIE CRIMETZ', magasin: 'A1' },
  { code: '2', actif: 'Oui', pays: 'FRANCE', type: 'Franchise', groupe: 'OLIVIER ET AMELIE CRIMETZ', magasin: 'A2' },
  { code: '3', actif: 'Oui', pays: 'FRANCE', type: 'Franchise', groupe: 'OLIVIER ET DAVID CRIMETZ', magasin: 'Marmande' },
  { code: '4', actif: 'Oui', pays: 'FRANCE', type: 'Franchise', groupe: 'DAVID CRIMETZ', magasin: 'D1' },
  { code: '5', actif: 'Oui', pays: 'FRANCE', type: 'Franchise', groupe: 'AUTRE', magasin: 'X' },
];
const codes = id => ref.filter(C.perimetres(ref).find(p => p.id === id).filtre).map(r => r.code);
assert.deepEqual(codes('franchise:Olivier Crimetz'), ['1', '2', '3']);
assert.deepEqual(codes('franchise:David Crimetz'), ['3', '4']);
assert.ok(!C.perimetres(ref).some(p => p.id === 'groupe:OLIVIER ET DAVID CRIMETZ'), 'groupe à 1 magasin : pas de cockpit de groupe (d\'où le besoin)');
C.definirFranchises([{ nom: 'Test', groupes: ['autre'] }]);
assert.deepEqual(codes('franchise:Test'), ['5'], 'noms de groupe insensibles à la casse');
assert.ok(!C.perimetres(ref).some(p => p.id === 'franchise:Olivier Crimetz'));
C.definirFranchises([{ nom: 'Vide', groupes: ['INCONNU'] }]);
assert.ok(!C.perimetres(ref).some(p => p.id === 'franchise:Vide'), 'groupe absent du référentiel : pas de cockpit vide');
console.log('cockpit franchisés multi-groupes : OK');
