// Actions de l'Année, point 19 « Paris plus rentable qu'en 2025 » : RE du cockpit Paris (reporting trimestriel), objectif RE ≥ -10 %.
// node worker/test-action-paris-re.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
globalThis.self = globalThis;
const require = createRequire(import.meta.url);
globalThis.Cockpit = require('../js/cockpit.js');
const A = require('../js/actions.js');
const ref = [1022, 1033, 1200].map(c => ({ code: String(c), actif: 'Oui', pays: 'FRANCE', type: 'Succursale', magasin: 'M' + c, devise: 'Euro' }));
assert.ok(A.perimetres(ref).some(p => p.id === 'paris'), 'périmètre Paris proposé aux actions');
const mag = (cp, cr) => ({ N: { CP: cp, CQ: cr / cp * 100, CR: cr }, N1: {} });
const photo = { annee: 2026, mois: 12, magasins: { 1022: mag(1000000, -300000), 1033: mag(1000000, -140000), 1200: mag(1000000, 500000) },
  sources: { rentabilites: { statut: 'recu', periode: { du: '2026-01-01', au: '2026-09-30' } } } };
const a = { num: 19, mode: 'auto', indicateur: { mesure: 're', perimetre: 'paris' }, objectif: { texte: 'RE ≥ -10%', valeur: -10, sens: '>=' } };
const r = A.calculer(a, photo, ref, {}, {});
// Paris = 1022 + 1033 seulement (1200 hors Paris) : (-300 - 140) / 2000 = -22 %
assert.equal(r.texte, '-22,0 %');
assert.match(r.extra, /fin septembre 2026/i);
console.log('Actions : point 19 = RE du cockpit Paris, période du reporting : OK');
