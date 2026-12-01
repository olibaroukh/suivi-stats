/* Turn-over des succursales (01/12/2026, demande d'Olivier).
 * Définition : départs depuis le 1er janvier ÷ (effectif au 1er janvier + embauches de l'année).
 * Calcul mois par mois en comparant l'export RH du mois à celui du mois précédent :
 *  - départ = personne présente dans une succursale le mois précédent et absente de tout l'export RH du mois
 *    (rattachée à son dernier magasin) ; une mutation vers un autre site n'est donc pas un départ ;
 *  - embauche = personne nouvelle dans une succursale, absente de l'export précédent, entrée dans l'année.
 * Janvier : l'effectif au 1er janvier = succursales de l'export RH de décembre. Année commencée en cours de route
 * (2026) : « reprise » saisie dans Réglages (départs, effectif au 1er janvier, embauches à fin d'un mois) → taux
 * global seulement (pas de détail par magasin). */
(function (root) {
  'use strict';
  const estSucc = r => r && r.type === 'Succursale';
  const estSuccFr = r => estSucc(r) && r.pays === 'FRANCE';
  function index(personnes, ref, filtre = estSucc) {
    const refIdx = {}; ref.forEach(r => refIdx[String(r.code)] = r);
    const tous = new Set(), succ = new Map();
    for (const p of personnes || []) {
      if (!p || !p.matricule) continue; const m = String(p.matricule); tous.add(m);
      const c = (p.codes || []).map(x => String(x)).map(x => refIdx[x] ? x : refIdx[x.replace(/A$/, '')] ? x.replace(/A$/, '') : null).find(x => x && filtre(refIdx[x]));
      if (c && !succ.has(m)) succ.set(m, { code: c, entree: p.entree });
    }
    return { tous, succ };
  }
  const anneeDe = d => { const x = String(d || '').match(/(\d{4})/); return x ? +x[1] : null; };
  const taux = o => { const den = (o.effectifDebut || 0) + (o.embauches || 0); return den ? o.departs / den : null; };

  function calculer({ annee, mois, personnes, ref, photoAvant, reprise }) {
    const rep = reprise && reprise[annee];
    if (rep && +rep.auMois === mois) {
      const o = { annee, auMois: mois, departs: +rep.departs || 0, effectifDebut: +rep.effectifDebut || 0, embauches: +rep.embauches || 0, parMag: null, reprise: true, perimetre: 'France' };
      o.taux = taux(o); return o;
    }
    if (!personnes || !photoAvant || !photoAvant.rh) return null;
    let base;
    if (photoAvant.annee === annee) {
      base = photoAvant.turnover && photoAvant.turnover.annee === annee ? photoAvant.turnover
        : (rep && +rep.auMois === photoAvant.mois ? { departs: +rep.departs || 0, effectifDebut: +rep.effectifDebut || 0, embauches: +rep.embauches || 0, parMag: null } : null);
      if (!base) return null;
    } else if (photoAvant.annee === annee - 1 && photoAvant.mois === 12 && mois === 1) {
      const ini = index(photoAvant.rh, ref), parMag = {};
      for (const [, x] of ini.succ) (parMag[x.code] = parMag[x.code] || { e0: 0, d: 0, h: 0 }).e0++;
      base = { departs: 0, effectifDebut: ini.succ.size, embauches: 0, parMag };
    } else return null;
    // Reprise (2026) = succursales France seulement, taux global ; année complète = toutes les succursales, détail par magasin
    const filtre = base.parMag ? estSucc : estSuccFr;
    const av = index(photoAvant.rh, ref, filtre), ap = index(personnes, ref, filtre);
    const parMag = base.parMag ? JSON.parse(JSON.stringify(base.parMag)) : null;
    let d = 0, h = 0;
    for (const [m, x] of av.succ) if (!ap.tous.has(m)) { d++; if (parMag) (parMag[x.code] = parMag[x.code] || { e0: 0, d: 0, h: 0 }).d++; }
    for (const [m, x] of ap.succ) if (!av.tous.has(m) && anneeDe(x.entree) === annee) { h++; if (parMag) (parMag[x.code] = parMag[x.code] || { e0: 0, d: 0, h: 0 }).h++; }
    const o = { annee, auMois: mois, departs: base.departs + d, effectifDebut: base.effectifDebut, embauches: base.embauches + h, parMag, reprise: !base.parMag, perimetre: base.parMag ? null : 'France', moisDeparts: d, moisEmbauches: h };
    o.taux = taux(o); return o;
  }
  // Taux d'un ensemble de magasins : détail par magasin si disponible, sinon taux global (seulement si le périmètre = toutes les succursales)
  function pourCodes(t, codes, toutesSucc) {
    if (!t) return null;
    if (t.parMag) { const o = { departs: 0, effectifDebut: 0, embauches: 0 }; codes.forEach(c => { const x = t.parMag[String(c)]; if (x) { o.departs += x.d; o.effectifDebut += x.e0; o.embauches += x.h; } });
      return o.effectifDebut + o.embauches ? { ...o, taux: taux(o) } : null; }
    return toutesSucc ? { departs: t.departs, effectifDebut: t.effectifDebut, embauches: t.embauches, taux: t.taux, global: true } : null;
  }
  const api = { calculer, pourCodes, taux };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Turnover = api;
})(typeof self !== 'undefined' ? self : this);
