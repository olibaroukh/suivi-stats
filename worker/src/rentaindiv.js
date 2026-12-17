// Renta salariale INDIVIDUELLE (17/12/2026) — calcul pur, sans accès base ni réseau (testé à part).
// Principe : on répartit le coût salaires réel du magasin (cumul de l'année, charges et primes comprises) entre ses collaborateurs
// au prorata de leur salaire au temps de travail (× présence dans l'année, × part du magasin si multi-sites), puis on rapporte
// à leur part du CA du magasin. Résultat : somme des individus = chiffre du magasin ; le pourcentage individuel = renta du
// magasin × (part du coût ÷ part du CA). Le CA Cosium individuel ne sert qu'à calculer la part (aucun problème HT / TTC).
//
// Seuils (Olivier, 17/12/2026) : vert jusqu'à l'objectif (28 % France), orange jusqu'à objectif + 2 points, rouge au-delà.
// Gris : seulement si le salaire n'est pas renseigné. CA nul : rouge. Longue absence : la couleur vient du CA (rien de spécial).

export const SEUILS = { objectifFrance: 28, objectifAutre: 35, margeOrange: 2 };

export function couleur(pct, obj, marge = SEUILS.margeOrange) {
  if (pct == null || !isFinite(pct)) return 'r';
  const v = Math.round(pct * 10) / 10; // lu à 0,1 point près (28,0 = vert, 30,0 = rouge)
  return v <= obj ? 'v' : v < obj + marge ? 'o' : 'r';
}

// magasins : { code: { co, cn, obj?, personnes: [{ matricule, ca, nm, entree }] } }
//   co = coût salaires cumulé, cn = CA HT cumulé du magasin (photo N.CO / N.CN), nm = nombre de magasins de la personne (multi-sites),
//   entree = date d'entrée (AAAA-MM-JJ), ca = CA individuel cumulé (Cosium, « CA Généré Opt+Aud »)
// salaires : { matricule: salaire au temps de travail } ; ignores : liste de matricules à ne pas coter (cas particuliers)
// Retour : { bandes: { code: { matricule: 'v'|'o'|'r'|'g' } }, pct: { code: { matricule: nombre } } }
// primes : { matricule: cumul des primes versées sur les mois importés } ; nbMoisPrimes : nombre de mois de primes importés (le cumul est ramené à l'année en cours) ;
// primesManagers : { code: cumul de la prime manager du magasin } (attribuée au manager du magasin) ;
// absences : { matricule: { jours: jours d'absence NON payées par Optical Center, ref: jours de référence de l'agenda RH } }
export function calculer({ annee, mois, magasins, salaires, ignores, primes, nbMoisPrimes, primesManagers, absences }) {
  const bandes = {}, pct = {}, ign = new Set((ignores || []).map(String));
  const M = Math.max(1, +mois || 1);
  for (const code of Object.keys(magasins || {})) {
    const mg = magasins[code] || {}, pers = (mg.personnes || []).filter(p => p && p.matricule != null && !ign.has(String(p.matricule)));
    const obj = mg.obj != null ? mg.obj : SEUILS.objectifFrance;
    const co = +mg.co, cn = +mg.cn, sal = salaires || {};
    const b = bandes[code] = {}, q = pct[code] = {};
    // Poids de coût : salaire × présence (arrivée en cours d'année) ÷ nombre de magasins
    const poids = {};
    let somP = 0, somCa = 0;
    const ext = nbMoisPrimes > 0 ? M / Math.min(M, nbMoisPrimes) : 0;   // primes de k mois ramenées à l'année en cours
    const mgr = pers.find(p => p.famille === 'manager' && +sal[String(p.matricule)] > 0);
    for (const p of pers) {
      const s = +sal[String(p.matricule)];
      if (s > 0) {
        let pres = 1;
        const m = String(p.entree || '').match(/^(\d{4})-(\d{2})/);
        if (m && +m[1] === +annee) pres = Math.min(1, Math.max(1, M - (+m[2]) + 1) / M);
        const ab = absences && absences[String(p.matricule)];
        const f = ab && ab.ref > 0 ? Math.min(0.95, Math.max(0, ab.jours / ab.ref)) : 0;   // part de l'année en absence non payée
        const prime = ((primes && +primes[String(p.matricule)]) || 0) + (mgr === p && primesManagers ? (+primesManagers[code] || 0) : 0);
        poids[p.matricule] = (s * M * pres * (1 - f) + prime * ext) / (p.nm > 1 ? p.nm : 1);
        somP += poids[p.matricule];
      }
      somCa += Math.max(0, +p.ca || 0);
    }
    if (!(somP > 0)) { delete bandes[code]; delete pct[code]; continue; } // aucun salaire connu dans ce magasin (franchise…) : pas de pastille
    for (const p of pers) {
      const mat = p.matricule, w = poids[mat];
      if (w == null) { b[mat] = 'g'; continue; }                         // salaire non renseigné (arrivée dans l'année…)
      const ca = Math.max(0, +p.ca || 0);
      if (!(ca > 0)) { b[mat] = 'r'; continue; }                         // aucun CA : rouge
      if (!(co > 0) || !(cn > 0) || !(somP > 0) || !(somCa > 0)) { b[mat] = 'g'; continue; } // magasin sans coût ou sans CA : on ne peut pas coter
      const ratio = (co * (w / somP)) / (cn * (ca / somCa));
      const x = Math.round(ratio * 1000) / 10;
      q[mat] = x; b[mat] = couleur(x, obj);
    }
  }
  return { bandes, pct };
}
