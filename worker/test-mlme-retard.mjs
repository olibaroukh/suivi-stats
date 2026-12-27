// Cockpit Managers Leaders / Magasins d'Excellence : le détail sous chaque colonne = les 2 critères composés les plus en retard.
// node worker/test-mlme-retard.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { rendre } = createRequire(import.meta.url)('../js/mlme-cockpit.js');
const NOMS_ME = ['COMMERCE', 'LEADERSHIP', 'NOTORIÉTÉ', 'RESSOURCES HUMAINES', 'GESTION', 'FIDÉLISATION', 'KAIZEN', 'RENTABILITÉ', 'PERFORMANCE', 'VALEUR OC'];
const NOMS_ML = ['LA PRISE DE DECISION', 'CONSTRUIRE EQUIPE GAGNANTE', 'FORMATION', 'L’INTELLIGENCE ORGANISATIONNELLE', 'GESTIONNAIRE', 'LA COMPÉTENCE ÉMOTIONNELLE', 'LA NÉGOCIATION GAGNANTE', 'DÉVELOPPER SA CRÉATIVITÉ', 'NOTORIÉTÉ', 'COMMUNIQUER EFFICACEMENT'];
// réussite par critère (nb de succursales sur 100) : indices composés ME : 3, 8, 9 ; ML : 1, 4, 9
function magasins(okME, okML) {
  return Array.from({ length: 100 }, (_, k) => ({
    r: { magasin: 'M' + k, ar: 'AR', manager: 'X' },
    ch: {
      me: NOMS_ME.map((n, i) => [n, '', { s: k < okME[i] ? 'ok' : 'ko' }]), ml: NOMS_ML.map((n, i) => [n, '', { s: k < okML[i] ? 'ok' : 'ko' }]),
      sme: { ok: 0 }, sml: { ok: 0 },
      details: { rh: {}, perf: {}, equipe: {}, gest: {}, valeur: {}, comm: {} },
    },
  }));
}
const titres = h => [...h.matchAll(/<h4>([^<]*)<\/h4>/g)].map(x => x[1]);
const cote = (h, cls) => { const a = h.indexOf('<section>'); const b = h.indexOf('<section>', a + 5); return titres(cls === 'me' ? h.slice(a, b) : h.slice(b)); };
// 1) chiffres de la capture de novembre (sur 100) : ME Leadership 4, Perf 6, Rentabilité 10, Commerce 11 ; ML équipe 5, décision 10, émotionnelle 10…
let h = rendre(magasins([11, 4, 74, 16, 55, 44, 41, 10, 6, 86], [10, 5, 90, 70, 50, 10, 11, 28, 20, 30]));
assert.deepEqual(cote(h, 'me'), ['Leadership', 'Performance (3 sur 5)']);
assert.match(h, /Taux de Managers Leaders \(7\/10 ou plus\)/);
// ML : équipe (5 %) puis égalité à 10 % entre « La compétence émotionnelle » et « La prise de decision » → ordre alphabétique : COMPÉTENCE avant PRISE
assert.deepEqual(cote(h, 'ml'), ['Construire une équipe gagnante (les 3)', 'La compétence émotionnelle']);
// 2) un critère composé et un critère simple : Valeur OC la plus en retard
h = rendre(magasins([11, 40, 74, 50, 55, 44, 41, 30, 30, 5], [10, 40, 90, 70, 20, 10, 11, 28, 20, 60]));
assert.deepEqual(cote(h, 'me'), ['Valeur OC (les 3)', 'Commerce']);
assert.deepEqual(cote(h, 'ml'), ['La compétence émotionnelle', 'La prise de decision']);
// 3) égalité à trois (20 % partout) : jamais plus de deux, ordre alphabétique : COMMERCE < FIDÉLISATION < GESTION…
h = rendre(magasins(Array(10).fill(20), Array(10).fill(20)));
assert.deepEqual(cote(h, 'me'), ['Commerce', 'Fidélisation']);
assert.deepEqual(cote(h, 'ml'), ['Communiquer efficacement (les 3)', 'Construire une équipe gagnante (les 3)']);
console.log('cockpit MLME : détail des 2 critères les plus en retard : OK');
