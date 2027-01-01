// Cockpit Siège : objectifs par pays saisis dans Réglages (succursales + franchises ensemble).
// node worker/test-objectifs-pays.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
globalThis.self = globalThis;
const require = createRequire(import.meta.url);
const C = require('../js/cockpit.js');
const r = (code, pays, type, devise = 'Euro') => ({ code: String(code), actif: 'Oui', pays, type, magasin: 'M' + code, devise, nature: 'Magasin' });
const ref = [r(1, 'FRANCE', 'Succursale'), r(2, 'FRANCE', 'Franchise'), r(3, 'ESPAGNE', 'Succursale'), r(4, 'ISRAEL', 'Succursale', 'Shekel')];
const mk = p => ({ N: { P: p, O: null }, N1: { P: p } });
const photo = { annee: 2026, mois: 12, magasins: { 1: mk(500e6), 2: mk(400e6), 3: mk(1e6), 4: mk(1e6) } };
const siege = o => C.construire(photo, ref, { id: 'siege', special: 'siege', lib: 'Siège' }, 'ca', { taux: { Euro: 1, Shekel: 0.25 }, siege: o, objectifs: {} });
let md = siege({});
const fr0 = md.pays.find(l => l.nom === 'FRANCE');
assert.equal(fr0.obj, 880e6, 'sans réglage : comportement d’avant');
md = siege({ succFrance: 200e6, paysESPAGNE: 2e6, paysISRAEL: 8e6 });
assert.equal(md.pays.find(l => l.nom === 'FRANCE').obj, 1080e6, 'France = succursales + franchises');
assert.equal(md.pays.find(l => l.nom === 'ESPAGNE').obj, 2e6);
assert.equal(md.total.obj, 1082e6 + (md.pays.find(l => l.nom === 'ISRAEL').obj || 0));
assert.equal(md.pays.find(l => l.nom === 'ISRAEL').obj, 2e6, 'Israël saisi en shekels, converti en €');
assert.equal(md.segments[0].obj, 200e6);
console.log('Cockpit Siège : objectifs par pays : OK');
md = siege({ succFrance: 200e6 });
assert.equal(md.pays.find(l => l.nom === 'ISRAEL').obj, null, 'pays sans saisie : « – », pas la somme des magasins');
assert.equal(md.total.obj, 1080e6);
console.log('Cockpit Siège : pays sans objectif saisi = « – » : OK');
