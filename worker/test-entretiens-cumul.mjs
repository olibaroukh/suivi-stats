// Critère « 1 entretien par collaborateur et par mois » : mois traité en 2026, cumul depuis janvier à 90 % dès 2027.
// node worker/test-entretiens-cumul.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { challenges } = createRequire(import.meta.url)('../js/fiche.js');
const mag = { code: '1086', devise: 'Euro' };
function ligne(annee, entrees, cumul) {
  const photo = { annee, mois: 11, magasins: { 1086: { N: {}, N1: {} } }, sante: { magasins: { 1086: { entrees } } }, santeAnnuel: { magasins: { 1086: { entretiensCumul: cumul } } } };
  const ch = challenges(photo, mag, { ca: { posit: null, evol: null }, o: {} }, null, {});
  const c = ch.ml[1][2]; return { ent: c.val.find(x => x.c === 'Entr.'), det: ch.details.equipe.entretiens };
}
// 2026 : mois traité seulement (3 vus sur 4 → pas atteint) même avec un cumul présent
let r = ligne(2026, { entretiens: { vus: 3, eligibles: 4 } }, { vus: 40, attendus: 40, nbMois: 10 });
assert.equal(r.ent.s, 'ko'); assert.equal(r.ent.t, 'entr. 3/4'); assert.equal(r.det, false);
r = ligne(2026, { entretiens: { vus: 4, eligibles: 4 } }, null); assert.equal(r.ent.s, 'ok');
// 2027 : cumul depuis janvier ≥ 90 %
r = ligne(2027, { entretiens: { vus: 2, eligibles: 4 } }, { vus: 38, attendus: 40, nbMois: 10 });   // 95 % → atteint malgré le mois faible
assert.equal(r.ent.s, 'ok'); assert.equal(r.ent.t, 'entr. 38/40 depuis janv.'); assert.equal(r.det, true);
r = ligne(2027, { entretiens: { vus: 4, eligibles: 4 } }, { vus: 36, attendus: 40, nbMois: 10 });   // 90 % pile → atteint
assert.equal(r.ent.s, 'ok');
r = ligne(2027, { entretiens: { vus: 4, eligibles: 4 } }, { vus: 35, attendus: 40, nbMois: 10 });   // 87,5 % → pas atteint même si le mois est parfait
assert.equal(r.ent.s, 'ko'); assert.equal(r.det, false);
// 2027 sans cumul disponible : repli sur le mois traité
r = ligne(2027, { entretiens: { vus: 4, eligibles: 4 } }, null); assert.equal(r.ent.s, 'ok'); assert.equal(r.ent.t, 'entr. 4/4');
console.log('entretiens cumulés depuis janvier (2027) : OK');
