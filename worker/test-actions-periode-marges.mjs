// Actions de l'Année, point « Marge brute produits » : la période affichée est celle du fichier de marges.
// node worker/test-actions-periode-marges.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { periodeMarges } = createRequire(import.meta.url)('../js/actions.js');
assert.equal(periodeMarges('PERIODE : 12/2025 - 11/2026 – 115 magasins'), 'du 01/12/2025 au 30/11/2026');
assert.equal(periodeMarges('du 01/12/2025 au 30/11/2026 – 46 magasins'), 'du 01/12/2025 au 30/11/2026');
assert.equal(periodeMarges('2025-12-01 → 2026-11-30 – 3 magasins'), 'du 01/12/2025 au 30/11/2026');
assert.equal(periodeMarges('2025-12 à 2026-02'), 'du 01/12/2025 au 28/02/2026');
assert.equal(periodeMarges('Période illisible – 10 magasins'), '');
assert.equal(periodeMarges(undefined), '');
console.log('Actions : période du fichier de marges : OK');
