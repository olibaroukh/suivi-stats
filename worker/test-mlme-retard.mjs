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
// 1) cas de la capture : ME RH 16 %, Perf 6 %, Valeur 86 % ; ML équipe 5 %, gestionnaire 50 %, communiquer 30 %
let h = rendre(magasins([11, 4, 74, 16, 55, 44, 41, 10, 6, 86], [10, 5, 90, 70, 50, 10, 11, 28, 20, 30]));
assert.deepEqual(cote(h, 'me'), ['Performance (3 sur 5)', 'Ressources humaines (les 3)']);
assert.deepEqual(cote(h, 'ml'), ['Construire une équipe gagnante (les 3)', 'Communiquer efficacement (les 3)']);
// 2) les valeurs changent : Valeur OC devient la plus en retard → elle remplace RH ; Gestionnaire 2e côté ML
h = rendre(magasins([11, 4, 74, 50, 55, 44, 41, 10, 30, 5], [10, 40, 90, 70, 20, 10, 11, 28, 20, 60]));
assert.deepEqual(cote(h, 'me'), ['Valeur OC (les 3)', 'Performance (3 sur 5)']);
assert.deepEqual(cote(h, 'ml'), ['Gestionnaire (les 3)', 'Construire une équipe gagnante (les 3)']);
// 3) égalité à trois (20 % partout) : jamais plus de deux, ordre alphabétique des critères (GESTIONNAIRE, COMMUNIQUER… → « COMMUNIQUER EFFICACEMENT » < « CONSTRUIRE EQUIPE GAGNANTE » < « GESTIONNAIRE »)
h = rendre(magasins([11, 4, 74, 20, 55, 44, 41, 10, 20, 20], [10, 20, 90, 70, 20, 10, 11, 28, 20, 20]));
assert.deepEqual(cote(h, 'ml'), ['Communiquer efficacement (les 3)', 'Construire une équipe gagnante (les 3)']);
assert.deepEqual(cote(h, 'me'), ['Performance (3 sur 5)', 'Ressources humaines (les 3)']);   // PERFORMANCE < RESSOURCES HUMAINES < VALEUR OC
assert.equal(cote(h, 'me').length, 2);
console.log('cockpit MLME : détail des 2 critères les plus en retard : OK');
