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
  { email: 'terrain@oc.fr', nom: 'AR Franchise', role: 'lecteur', perimetre: '{"categorie":"animateur-terrain","ar":["X"]}', actif: 1 },
  { email: 'olivier@oc.fr', nom: 'Olivier', role: 'admin', perimetre: '{"tous":true}', actif: 1 },
  { email: 'leslie@oc.fr', nom: 'Leslie', role: 'lecteur', perimetre: '{"categorie":"animateur-reseau","ar":["Leslie"]}', actif: 1 },
  { email: 'vanessa@oc.fr', nom: 'Vanessa Baroukh', role: 'lecteur', perimetre: '{"categorie":"franchise","groupes":["VANESSA"]}', actif: 1 },
  { email: 'sacha@oc.fr', nom: 'Sacha Assola', role: 'lecteur', perimetre: '{"categorie":"direction","pays":["FRANCE"],"types":["Franchise"]}', actif: 1 },
  { email: 'cecilia@oc.fr', nom: 'Cécilia Lecomte', role: 'lecteur', perimetre: '{"categorie":"direction","pays":["ESPAGNE"]}', actif: 1 },
];
let cfg = { destinataires: { 'vanessa@oc.fr': { recoit: true }, 'sacha@oc.fr': { recoit: true, perim: { types: ['Franchise'], pays: [], groupes: [] } },
  'cecilia@oc.fr': { recoit: true, perim: { types: [], pays: ['ESPAGNE'], groupes: [] } }, 'olivier@oc.fr': { recoit: true, perim: { types: ['Succursale'], pays: ['FRANCE'], groupes: [] } } } };
const fichiers = { 'config/referentiel.json': ref, get 'config/com-hebdo.json'() { return cfg; } };
globalThis.__cfg = () => cfg;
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
// Olivier (admin, direction) : coché par défaut, réseau complet tant qu'aucun périmètre n'est choisi
const o2 = l2.find(x => x.email === 'olivier@oc.fr');
assert.equal(o2.recoit, true, 'admin : coché par défaut'); assert.equal(o2.reseauComplet, true); assert.equal(o2.codes.length, 4);
// périmètre choisi pour Olivier → plus « réseau complet », seulement ce périmètre
cfg = { destinataires: { 'olivier@oc.fr': { recoit: true, perim: { types: ['Succursale'], pays: ['FRANCE'], groupes: [] } } } };
const o3 = (await s.comHebdoDestinataires()).find(x => x.email === 'olivier@oc.fr');
assert.equal(o3.reseauComplet, false); assert.deepEqual(o3.codes.sort(), ['1001', '1002']);
// profil ajouté à la main (sans compte) : périmètre au choix, reçoit
cfg = { destinataires: { 'ext@x.fr': { recoit: true, perim: { types: [], pays: ['ESPAGNE'], groupes: [] } } }, ajoutes: { 'ext@x.fr': { nom: 'Externe', categorie: 'directeur-pays' } } };
const e = (await s.comHebdoDestinataires()).find(x => x.email === 'ext@x.fr');
assert.ok(e, 'profil ajouté présent'); assert.equal(e.categorie, 'directeur-pays'); assert.deepEqual(e.codes, ['7001']); assert.equal(e.reseauComplet, false);
// un profil ajouté dont l'adresse a déjà un compte est ignoré (le compte prime)
cfg = { destinataires: {}, ajoutes: { 'leslie@oc.fr': { nom: 'Doublon', categorie: 'direction' } } };
assert.equal((await s.comHebdoDestinataires()).filter(x => x.email === 'leslie@oc.fr').length, 1);
// 27/12/2026 : défauts — seuls les animateurs réseau et Olivier ; l'animateur terrain (AR de franchisé) n'est plus coché
cfg = { destinataires: {} };
const l4 = await s.comHebdoDestinataires();
assert.equal(l4.find(x => x.email === 'terrain@oc.fr').recoit, false, 'animateur terrain : décoché par défaut');
assert.equal(l4.find(x => x.email === 'leslie@oc.fr').recoit, true);
// grille des mails automatiques : défauts, cases grisées, choix enregistrés
cfg = { destinataires: {} };
let m = await s.mailsDestinataires('bilan-hebdo');
const mp = e => m.find(x => x.email === e);
assert.equal(mp('leslie@oc.fr').recoit, true); assert.equal(mp('olivier@oc.fr').recoit, true);
assert.equal(mp('vanessa@oc.fr').recoit, false); assert.equal(mp('terrain@oc.fr').recoit, false);
assert.equal(mp('sacha@oc.fr').recoit, false, 'direction non admin : décochée par défaut');
cfg = { destinataires: {}, mails: { 'leslie@oc.fr': { 'bilan-hebdo': false }, 'sacha@oc.fr': { 'bilan-hebdo': true }, 'vanessa@oc.fr': { 'bilan-hebdo': true } } };
m = await s.mailsDestinataires('bilan-hebdo');
assert.equal(mp('leslie@oc.fr').recoit, false, 'décoché');
assert.equal(mp('sacha@oc.fr').recoit, true, 'direction : mail rédigé sur son périmètre'); assert.equal(mp('sacha@oc.fr').mode, 'vue'); assert.deepEqual(mp('sacha@oc.fr').codes, ['247001'], 'Sacha : jamais au-delà de ses franchises, même sans périmètre choisi'); 
assert.equal(mp('vanessa@oc.fr').recoit, true, 'franchisée : bilan sur son groupe'); assert.deepEqual(mp('vanessa@oc.fr').codes, ['247001']); assert.equal(mp('leslie@oc.fr').mode, 'ar'); assert.equal(mp('olivier@oc.fr').mode, 'reseau');
assert.equal((await s.mailsDestinataires('relance-visite')).find(x => x.email === 'leslie@oc.fr').recoit, true, 'autre type inchangé');
// administrateur déclaré seulement dans l'environnement (ADMINS) : présent dans la liste, direction, coché, copie réseau
env.ADMINS = 'olivier.baroukh@oc.fr, olivier@oc.fr'; cfg = { destinataires: {} };
const lA = await s.comHebdoDestinataires();
const ob = lA.find(x => x.email === 'olivier.baroukh@oc.fr');
assert.ok(ob, 'admin sans compte présent'); assert.equal(ob.categorie, 'direction'); assert.equal(ob.recoit, true); assert.equal(ob.nom, 'Olivier BAROUKH');
assert.equal(lA.filter(x => x.email === 'olivier@oc.fr').length, 1, 'admin avec compte : pas de doublon');
// nouveaux mails : réservés à l'admin pour les mails réseau ; rappel MLME = animateurs réseau seulement
const mk = async t => (await s.mailsDestinataires(t));
assert.equal((await mk('kaizen-reseau')).find(x => x.email === 'olivier.baroukh@oc.fr').recoit, true);
assert.equal((await mk('kaizen-reseau')).find(x => x.email === 'leslie@oc.fr').recoit, true, 'AR : son récap Kaizen'); assert.equal((await mk('export-eval')).find(x => x.email === 'leslie@oc.fr').mode, 'ar');
assert.equal((await mk('rappel-mlme')).find(x => x.email === 'leslie@oc.fr').recoit, true);
assert.equal((await mk('rappel-mlme')).find(x => x.email === 'olivier.baroukh@oc.fr').recoit, false, 'pas de copie réseau pour ce mail');
cfg = { destinataires: {}, mails: { 'sacha@oc.fr': { 'export-eval': true } } };
{ const e = (await mk('export-eval')).find(x => x.email === 'sacha@oc.fr'); assert.equal(e.recoit, true, 'direction : export sur son périmètre'); assert.equal(e.mode, 'vue'); assert.deepEqual(e.codes, ['247001']); }
assert.equal((await mk('obs-fin-journee')).find(x => x.email === 'sacha@oc.fr').recoit, false, 'mail pas encore rédigé sur périmètre : rien');
// profil ajouté à la main avec l'adresse d'un administrateur de l'environnement : un seul exemplaire (l'admin)
cfg = { destinataires: {}, ajoutes: { 'olivier.baroukh@oc.fr': { nom: 'Olivier', categorie: 'direction' } } };
assert.equal((await s.comHebdoDestinataires()).filter(x => x.email === 'olivier.baroukh@oc.fr').length, 1, 'pas de doublon admin / profil libre');
console.log('com-hebdo destinataires : OK');
