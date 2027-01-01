// Point 1 « CA OC groupe » : la ligne « Total des Sites » du mail ne doit pas être comptée en plus des sites.
// node worker/test-ca-groupe-site.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
globalThis.self = globalThis;
const require = createRequire(import.meta.url);
globalThis.Cockpit = require('../js/cockpit.js');
const A = require('../js/actions.js');
const ref = [{ code: '1', actif: 'Oui', pays: 'FRANCE', type: 'Succursale', magasin: 'M1', devise: 'Euro' }];
const photo = { annee: 2026, mois: 11, magasins: { 1: { N: { P: 1000e6 }, N1: {} } },
  groupe: { site: { sites: { France: { caN: 4e6 }, Israel: { caN: 1e6 }, Total: { caN: 5e6 } } } } };
const a = { num: 1, mode: 'auto', indicateur: { mesure: 'ca', perimetre: 'reseau', sites: 'tous' }, objectif: { texte: '1 150 M€', valeur: 1150, sens: '>=' } };
const r = A.calculer(a, photo, ref, { Euro: 1, Shekel: 1 }, {});
assert.equal(Math.round(r.valeur), 1005, 'magasins 1000 + sites 5 (et non 1010)');
console.log('Actions : point 1 sans double comptage du site internet : OK');
