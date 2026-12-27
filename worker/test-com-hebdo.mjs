// Destinataires de la com hebdo : node --import ./test-stub-cloudflare.mjs test-com-hebdo.mjs
import assert from 'node:assert/strict';
import w from './src/index.js';
const { SuiviStatsInterne } = await import('./src/index.js');

const ref = [
  { code: '1001', actif: 'Oui', pays: 'FRANCE', type: 'Succursale', magasin: 'Boulogne', groupe: '', ar: 'Leslie', animateur: 'Leslie', email: 'a@x' },
  { code: '1002', actif: 'Oui', pays: 'FRANCE', type: 'Succursale', magasin: 'Fresnes', groupe: '', ar: 'Leslie', animateur: 'Leslie' },
  { code: '247001', actif: 'Oui', pays: 'FRANCE', type: 'Franchise', magasin: 'Franch V1', groupe: 'VANESSA', animateur: 'Vanessa Baroukh', appliTerrain: 'Oui' },
  { code: '7001', actif: 'Oui', pays: 'ESPAGNE', type: 'Succursale', magasin: 'Valence 1', groupe: '', appliTerrain: 'Oui', directeurPaysEmail: 'cecilia@oc.fr' },
];
const users = [
  { email: 'olivier@oc.fr', nom: 'Olivier', role: 'admin', perimetre: '{"tous":true}', actif: 1 },
  { email: 'leslie@oc.fr', nom: 'Leslie', role: 'lecteur', perimetre: '{"categorie":"animateur-reseau","ar":["Leslie"]}', actif: 1 },
  { email: 'vanessa@oc.fr', nom: 'Vanessa Baroukh', role: 'lecteur', perimetre: '{"categorie":"franchise","groupes":["VANESSA"]}', actif: 1 },
  { email: 'sacha@oc.fr', nom: 'Sacha Assola', role: 'lecteur', perimetre: '{"categorie":"direction","types":["Franchise"]}', actif: 1 },
  { email: 'cecilia@oc.fr', nom: 'Cécilia Lecomte', role: 'lecteur', perimetre: '{"categorie":"direction","pays":["ESPAGNE"]}', actif: 1 },
];
let cfg = { destinataires: { 'vanessa@oc.fr': { recoit: true }, 'sacha@oc.fr': { recoit: true, perim: { types: ['Franchise'], pays: [], groupes: [] } },
  'cecilia@oc.fr': { recoit: true, perim: { types: [], pays: ['ESPAGNE'], groupes: [] } }, 'olivier@oc.fr': { recoit: true, perim: { types: ['Succursale'], pays: ['FRANCE'], groupes: [] } } } };
const fichiers = { 'config/referentiel.json': ref, get 'config/com-hebdo.json'() { return cfg; } };
const env = {
  FICHIERS: { get: async k => fichiers[k] ? { json: async () => fichiers[k] } : null, put: async (k, v) => { fichiers[k] = JSON.parse(v); } },
  DB: { batch: async () => [], prepare: sql => ({ _a: [], bind(...a) { this._a = a; return this; },
    async all() { if (/FROM mois/.test(sql)) return { results: [] }; if (/FROM utilisateurs/.test(sql)) return { results: users }; return { results: [] }; },
    async first() { const u = users.find(x => x.email === this._a[0]); return u || null; }, async run() { return {}; } }) },
};
const s = new SuiviStatsInterne({}, env);
const l = await s.comHebdoDestinataires();
const par = e => l.find(x => x.email === e);
assert.equal(par('leslie@oc.fr').recoit, true, 'AR : reçoit par défaut');
assert.equal(par('leslie@oc.fr').categorie, 'animateur-reseau');
assert.equal(par('vanessa@oc.fr').categorie, 'franchise');
assert.deepEqual(par('vanessa@oc.fr').codes, ['247001'], 'franchisée : son groupe');
assert.deepEqual(par('sacha@oc.fr').codes, ['247001'], 'Sacha : franchises seulement');
assert.deepEqual(par('cecilia@oc.fr').codes, ['7001'], 'Cécilia : Espagne');
assert.deepEqual(par('olivier@oc.fr').codes.sort(), ['1001', '1002'], 'Olivier : succursales de France');
assert.match(par('sacha@oc.fr').perimetreLibelle, /franchises/);
// non coché → pas de codes, pas de réception
cfg = { destinataires: {} };
const l2 = await s.comHebdoDestinataires();
assert.equal(l2.find(x => x.email === 'vanessa@oc.fr').recoit, false, 'franchisée : décochée par défaut');
assert.equal(l2.find(x => x.email === 'sacha@oc.fr').codes.length, 0);
console.log('com-hebdo destinataires : OK');
