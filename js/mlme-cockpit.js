/* Cockpit « Managers Leaders et Magasins d'Excellence » (A3 paysage, une page).
 * À gauche le Magasin d'Excellence, à droite le Manager Leader : nombre de qualifiés (10/10), part des succursales
 * qui valident chaque critère, détail des critères composés, magasins les plus proches de la qualification
 * (avec ce qui leur manque) et synthèse par AR. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const SEUIL = 7; // qualifié à partir de 7 critères sur 10 (consigne d'Olivier, 05/11)
  const pct = (a, b) => b ? Math.round(a * 1000 / b) / 10 : 0;
  const court = s => String(s).replace(/^L[’']/, '').replace(/^LA |^LE /, '').toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase());

  function barres(ls, cle, couleur) {
    const n = ls.length; if (!n) return '';
    return ls[0].ch[cle].map((c, i) => {
      const ok = ls.filter(x => x.ch[cle][i][2].s === 'ok').length, p = pct(ok, n);
      return `<div class="mc-b"><div class="mc-bl"><b>${i + 1}.</b> ${esc(c[0])}<small>${esc(c[1])}</small></div>
        <div class="mc-bt"><div class="mc-bf" style="width:${Math.max(p, 0.5)}%;background:${couleur}"></div><span>${String(p).replace('.', ',')} %</span></div><div class="mc-bn">${ok}</div></div>`;
    }).join('');
  }
  function mini(titre, lignes, n, couleur) {
    return `<div class="mc-mini"><h4>${esc(titre)}</h4>${lignes.map(([l, ok]) => { const p = pct(ok, n);
      return `<div class="mc-mr"><span>${esc(l)}</span><div class="mc-mt"><div style="width:${Math.max(p, 0.5)}%;background:${couleur}"></div></div><em>${String(p).replace('.', ',')} %</em></div>`; }).join('')}</div>`;
  }
  // 01/01/2027 : TOUS les qualifiés (7/10 ou plus, en vert) sont listés, puis la liste est complétée par les non qualifiés les plus proches
  // (6/10 en orange) jusqu'en bas de la zone, sans resserrer. Si les qualifiés ne tiennent pas, ajuster() resserre, passe en 2 colonnes,
  // condense puis retire le récap par AR (dans cet ordre) avant de couper des lignes.
  const MAX_LIGNES = 60; // qualifiés puis les plus proches : la liste est remplie jusqu'en bas de page (ajuster() coupe ce qui ne tient pas)
  function proches(ls, cle, sc, avecManager) {
    const tri = ls.slice().sort((a, b) => b.ch[sc].ok - a.ch[sc].ok || String(a.r.magasin).localeCompare(String(b.r.magasin)));
    const nq = tri.filter(x => x.ch[sc].ok >= SEUIL).length;
    const l = tri.slice(0, Math.max(nq, MAX_LIGNES));
    if (!l.length) return '<p class="mc-vide">Aucune succursale.</p>';
    return `<table class="mc-l"><tbody>${l.map(x => { const manque = x.ch[cle].filter(c => c[2].s !== 'ok').map(c => court(c[0]));
      return `<tr class="${x.ch[sc].ok >= SEUIL ? 'q' : x.ch[sc].ok === SEUIL - 1 ? 'o' : ''}"><td class="s">${x.ch[sc].ok}<small>/10</small></td><td class="n"><b>${esc(x.r.magasin)}</b>${avecManager && x.r.manager ? ` <small>· ${esc(x.r.manager)}</small>` : ''}</td>
        <td class="m">${(x.ch[sc].ok >= SEUIL ? '<span class="ok">Qualifié</span>' + (manque.length ? ' · reste : ' + esc(manque.join(', ')) : '') : 'Manque : ' + esc(manque.join(', ')))}</td></tr>`; }).join('')}</tbody></table>`;
  }
  // 27/12/2026 : sous chaque colonne, le détail des DEUX critères (sur les 10) les plus en retard (part de succursales qui le valident la plus basse) ;
  // à égalité, ordre alphabétique du critère (jamais plus de deux)
  const COMPOSES_DETAIL = {
    me: [{ i: 3, titre: 'Ressources humaines (les 3)', k: 'rh', l: [['Niveau d’équipe ≥ 8', 'niveau'], ['Équilibre H/F', 'hf'], ['3 jours de formation', 'formation']] },
      { i: 8, titre: 'Performance (3 sur 5)', k: 'perf', l: [['TC', 'tc'], ['SOP', 'sop'], ['Panier moyen', 'pm'], ['MdC', 'mdc'], ['Test audio', 'test']] },
      { i: 9, titre: 'Valeur OC (les 3)', k: 'valeur', l: [['Dress code', 'dress'], ['Vocabulaire', 'voc'], ['Savoir-être', 'savoir']] }],
    ml: [{ i: 1, titre: 'Construire une équipe gagnante (les 3)', k: 'equipe', l: [['Effectif (écart < 0,5)', 'effectif'], ['1 entretien / collab. / mois', 'entretiens'], ['Niveau d’équipe ≥ 8', 'niveau']] },
      { i: 4, titre: 'Gestionnaire (les 3)', k: 'gest', l: [['Planning', 'planning'], ['Retours', 'retours'], ['Taux d’indus ≤ 1 %', 'indus']] },
      { i: 9, titre: 'Communiquer efficacement (les 3)', k: 'comm', l: [['Ophta ≥ 10', 'ophta'], ['ORL ≥ 10', 'orl'], ['CE ≥ objectif', 'ce']] }],
  };
  function minisRetard(ls, cle, couleur, compte) {
    const n = ls.length; if (!n) return '';
    const phrase = t => { const x = String(t).toLowerCase(); return x.charAt(0).toUpperCase() + x.slice(1); };
    // les 10 critères : ceux qui sont composés montrent leur détail, les autres l'indicateur qui les caractérise (une seule ligne)
    const choisis = ls[0].ch[cle].map((c, i) => { const ok = ls.filter(x => x.ch[cle][i][2].s === 'ok').length; return { i, nom: c[0], cond: c[1], ok, p: pct(ok, n) }; })
      .sort((a, b) => a.p - b.p || a.nom.localeCompare(b.nom, 'fr')).slice(0, 2);
    return choisis.map(x => {
      const c = COMPOSES_DETAIL[cle].find(y => y.i === x.i);
      if (c) return mini(c.titre, c.l.map(([lib, s]) => [lib, compte(c.k, s)]), n, couleur);
      // Leadership (Magasins d'Excellence) = taux de Managers Leaders
      const lib = cle === 'me' && x.i === 1 ? 'Taux de Managers Leaders (7/10 ou plus)' : x.cond;
      return mini(phrase(x.nom), [[lib, x.ok]], n, couleur);
    }).join('');
  }
  function parAr(ls) {
    const g = {}; ls.forEach(x => { const k = x.r.ar || '—'; (g[k] = g[k] || []).push(x); });
    const moy = (l, sc) => l.length ? (l.reduce((a, x) => a + x.ch[sc].ok, 0) / l.length).toFixed(1).replace('.', ',') : '–';
    const q = (l, sc) => l.filter(x => x.ch[sc].ok >= SEUIL).length;
    const cols = Object.keys(g).sort().map(k => [k, g[k]]).concat([['Total', ls]]);
    const prenomNom = s => esc(String(s)).replace(/^(\S+)\s+/, '$1<br>');
    return `<table class="mc-ar"><tbody>
      <tr class="h"><th>Par AR</th>${cols.map(([k]) => `<th class="${k === 'Total' ? 't' : ''}">${k === 'Total' ? 'Total' : prenomNom(k)}</th>`).join('')}</tr>
      <tr><td>Succursales</td>${cols.map(([k, l]) => `<td class="${k === 'Total' ? 't' : ''}">${l.length}</td>`).join('')}</tr>
      <tr><td><i class="or"></i>Magasins d’Excellence <small>qualifiés · moy. /10</small></td>${cols.map(([k, l]) => `<td class="${k === 'Total' ? 't' : ''}"><b>${q(l, 'sme')}</b> <small>· ${moy(l, 'sme')}</small></td>`).join('')}</tr>
      <tr><td><i class="bl"></i>Managers Leaders <small>qualifiés · moy. /10</small></td>${cols.map(([k, l]) => `<td class="${k === 'Total' ? 't' : ''}"><b>${q(l, 'sml')}</b> <small>· ${moy(l, 'sml')}</small></td>`).join('')}</tr>
    </tbody></table>`;
  }
  function rendre(ls, opts = {}) {
    const n = ls.length, OR = '#C9A227', BL = '#3F63C7';
    const cpt = sc => ({ q: ls.filter(x => x.ch[sc].ok >= SEUIL).length, n9: ls.filter(x => x.ch[sc].ok === SEUIL - 1).length, n8: ls.filter(x => x.ch[sc].ok === SEUIL - 2).length });
    const me = cpt('sme'), ml = cpt('sml');
    const d = k => ls.map(x => x.ch.details || {}).map(x => x[k] || {});
    const compte = (k, s) => d(k).filter(x => x[s] === true).length;
    const hero = (titre, k, couleur, sous) => `<div class="mc-hero" style="--c:${couleur};background:${couleur}1F"><div class="mc-n">${k.q}</div><div><div class="mc-t">${esc(titre)}</div><div class="mc-s">qualifiés (7/10 ou plus) sur ${n} succursales · ${k.n9} à 6/10 · ${k.n8} à 5/10</div>${sous ? `<div class="mc-s">${esc(sous)}</div>` : ''}</div></div>`;
    return `<div class="mlme-page">
      <header class="mc-head"><img src="assets/logo-optical-center.png" alt=""><div><div class="mc-sur">${esc(opts.periode || '')}</div><h1>Managers Leaders et Magasins d’Excellence</h1><div class="mc-per">${esc(opts.perimetre || '')}</div></div></header>
      <div class="mc-cols">
        <section>${hero('Magasins d’Excellence', me, OR, 'Gain : 3 jours de CP pour toute l’équipe')}
          <h3>Part des succursales qui valident chaque critère</h3>${barres(ls, 'me', OR)}
          <div class="mc-minis">${minisRetard(ls, 'me', OR, compte)}</div>
          <h3>Qualifiés et plus proches de la qualification</h3><div class="mc-liste">${proches(ls, 'me', 'sme', false)}</div></section>
        <section>${hero('Managers Leaders', ml, BL, 'Gain : 5 jours de CP pour le manager')}
          <h3>Part des succursales qui valident chaque critère</h3>${barres(ls, 'ml', BL)}
          <div class="mc-minis">${minisRetard(ls, 'ml', BL, compte)}</div>
          <h3>Qualifiés et plus proches de la qualification</h3><div class="mc-liste">${proches(ls, 'ml', 'sml', true)}</div></section>
      </div>
      <div class="mc-bandeau">${parAr(ls)}</div>
      <footer class="mc-pied"><span>Critères à fin de mois : automatiques (Suivi Stats, zimbra-relay) et manuels (saisis par les AR)</span><span class="slogan">Entendre et voir UNIQUEMENT le <b>BIEN</b></span></footer>
    </div>`;
  }
  // 01/12/2026 : pages suivantes — tableau de toutes les succursales du périmètre, notes ML / ME et chaque critère
  // en détail (valeur mesurée, vert = atteint, rouge = pas encore, gris = non renseigné). Regroupé par AR ; un AR
  // commence une nouvelle page s'il ne tient pas en entier sur la page en cours.
  // 01/01/2027 : ajustement de la page 1 (à appeler une fois la page insérée dans le DOM, pour mesurer la place réelle).
  // Étapes, dans l'ordre, tant qu'une liste « qualifiés » déborde : 1) lignes et barres resserrées, 2) liste sur 2 colonnes,
  // 3) récap par AR condensé, 4) récap par AR retiré, 5) en dernier recours les dernières lignes sont coupées (mention « + N autres »).
  function ajuster(page) {
    if (!page || !page.querySelectorAll) return;
    const boites = [...page.querySelectorAll('.mc-liste')];
    const debordeBoite = b => { const bas = b.getBoundingClientRect().bottom; return [...b.querySelectorAll('tr')].some(tr => tr.getBoundingClientRect().bottom > bas + 0.5); };
    const debordeQ = b => { const bas = b.getBoundingClientRect().bottom; return [...b.querySelectorAll('tr.q')].some(tr => tr.getBoundingClientRect().bottom > bas + 0.5); }; // les lignes de complément (non qualifiés) ne déclenchent aucun resserrement
    // les deux colonnes ont le même bloc de détail en hauteur : les deux listes « qualifiés » démarrent alors à la même hauteur
    const minis = [...page.querySelectorAll('.mc-minis')];
    const aligner = () => { minis.forEach(m => { m.style.minHeight = ''; }); const h = Math.max(0, ...minis.map(m => m.offsetHeight)); if (h) minis.forEach(m => { m.style.minHeight = h + 'px'; }); };
    const deborde = () => { aligner(); return boites.some(debordeQ); };
    const enColonnes = b => { // colonne 1 = les premières lignes qui tiennent, colonne 2 = les suivantes
      const t = b.querySelector('table.mc-l'); if (!t) return;
      const tb1 = t.querySelector('tbody'), t2 = t.cloneNode(false), tb2 = tb1.cloneNode(false); t2.appendChild(tb2); t.after(t2); b.classList.add('mc-2col');
      const bas = () => b.getBoundingClientRect().bottom;
      while (tb1.rows.length > 1 && [...tb1.rows].some(tr => tr.getBoundingClientRect().bottom > bas() + 0.5)) tb2.insertBefore(tb1.lastElementChild, tb2.firstChild);
    };
    const etapes = [
      () => page.classList.add('mc-dense'),
      () => boites.forEach(b => { if (debordeQ(b)) enColonnes(b); }),
      () => page.classList.add('mc-ar-court'),
      () => page.classList.add('mc-sans-ar'),
    ];
    for (const e of etapes) { if (!deborde()) break; e(); }
    aligner();
    boites.forEach(b => { // dernier recours : jamais de ligne coupée
      if (!debordeBoite(b)) return;
      let qCoupes = 0;
      const retirer = () => { const trs = [...b.querySelectorAll('tr')]; const tr = trs[trs.length - 1]; if (!tr) return false; if (tr.classList.contains('q')) qCoupes++; tr.remove(); return true; };
      while (debordeBoite(b) && retirer());
      if (qCoupes) {
        const note = b.ownerDocument.createElement('p'); note.className = 'mc-reste'; b.appendChild(note);
        const texte = () => { note.textContent = `+ ${qCoupes} autre${qCoupes > 1 ? 's' : ''} qualifié${qCoupes > 1 ? 's' : ''} : voir les pages de détail`; };
        texte();
        while (note.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 0.5 && retirer()) texte(); // fait de la place pour la mention
      }
    });
  }
  const PAR_PAGE = 23;
  const COMPOSES = { ml: [1, 4, 9], me: [3, 8, 9] }; // colonnes plus larges (critères à plusieurs conditions)
  const COURTS = { ml: ['Décision', 'Équipe gagnante', 'Formation', 'Intell. orga.', 'Gestionnaire', 'Compét. émot.', 'Négociation', 'Créativité', 'Notoriété', 'Communiquer'],
    me: ['Commerce', 'Leadership', 'Notoriété', 'Ressources humaines', 'Gestion', 'Fidélisation', 'Kaizen', 'Rentabilité', 'Performance', 'Valeur OC'] };
  function cellule(c) {
    const r = c[2] || {}, cls = r.s === 'ok' ? 'ok' : r.s === 'ko' ? 'ko' : 'na';
    let t;
    if (Array.isArray(r.val)) t = r.val.map(x => `<span class="${x.s === 'ok' ? 'ok' : x.s === 'ko' ? 'ko' : 'na'}">${esc(x.t)}</span>`).join(' ');
    else t = esc(r.val != null && r.val !== '' ? r.val : r.s === 'ok' ? 'OK' : r.s === 'ko' ? 'Non' : '–');
    return `<td class="${cls}${Array.isArray(r.val) ? ' cp' : ''}">${t}</td>`;
  }
  // 01/01/2027 : note verte à partir de 7/10 (qualifié), orange à 6/10 (à un critère de la qualification)
  const classeNote = n => n >= SEUIL ? 'q' : n === SEUIL - 1 ? 'o' : '';
  function rendreDetail(ls, opts = {}) {
    if (!ls.length) return [];
    const ref0 = ls[0].ch, OR = '#C9A227', BL = '#3F63C7';
    const th = (cle, i, c) => `<th class="${cle}${COMPOSES[cle].includes(i) ? ' cp' : ''}"><b>${i + 1}</b> ${esc((COURTS[cle] && COURTS[cle][i]) || court(c[0]))}<small>${esc(c[1])}</small></th>`;
    const col = cle => ref0[cle].map((c, i) => `<col class="${cle === 'me' && i === 8 ? 'cpl' : COMPOSES[cle].includes(i) ? 'cp' : 's'}">`).join(''); // Performance (5 conditions) plus large
    const colgroup = `<colgroup><col class="nm"><col class="sc">${col('ml')}<col class="sc">${col('me')}</colgroup>`;
    const thead = `${colgroup}<thead><tr class="grp"><th rowspan="2" class="nm">Magasin</th><th colspan="11" class="ml" style="--c:${BL}">Manager Leader</th><th colspan="11" class="me" style="--c:${OR}">Magasin d’Excellence</th></tr>
      <tr><th class="sc ml">Note</th>${ref0.ml.map((c, i) => th('ml', i, c)).join('')}<th class="sc me">Note</th>${ref0.me.map((c, i) => th('me', i, c)).join('')}</tr></thead>`;
    const ligne = x => `<tr><td class="nm"><b>${esc(x.r.magasin)}</b><small>${esc(x.r.code)}${x.r.manager ? ' · ' + esc(x.r.manager) : ''}</small></td>
      <td class="sc ${classeNote(x.ch.sml.ok)}">${x.ch.sml.ok}<small>/10</small></td>${x.ch.ml.map(cellule).join('')}
      <td class="sc ${classeNote(x.ch.sme.ok)}">${x.ch.sme.ok}<small>/10</small></td>${x.ch.me.map(cellule).join('')}</tr>`;
    // Regroupement par AR (ls est déjà trié par AR puis magasin)
    const groupes = []; ls.forEach(x => { const k = x.r.ar || '—'; const g = groupes[groupes.length - 1]; if (g && g.ar === k) g.l.push(x); else groupes.push({ ar: k, l: [x] }); });
    const pages = []; let cur = [], n = 0;
    const fin = () => { if (cur.length) pages.push(cur); cur = []; n = 0; };
    for (const g of groupes) {
      if (n && n + 1 + g.l.length > PAR_PAGE) fin(); // l'AR ne tient pas en entier : nouvelle page
      let reste = g.l, suite = false;
      const q = g.l.filter(x => x.ch.sml.ok >= SEUIL).length, qe = g.l.filter(x => x.ch.sme.ok >= SEUIL).length;
      while (reste.length) {
        const part = reste.slice(0, PAR_PAGE - n - 1);
        cur.push(`<tr class="ar"><td colspan="23">AR ${esc(g.ar)}${suite ? ' (suite)' : ` · ${g.l.length} succursale${g.l.length > 1 ? 's' : ''} · Managers Leaders qualifiés : ${q} · Magasins d’Excellence qualifiés : ${qe}`}</td></tr>`);
        part.forEach(x => cur.push(ligne(x))); n += 1 + part.length; reste = reste.slice(part.length); suite = true;
        if (reste.length) fin();
      }
    }
    fin();
    return pages.map((rows, i) => `<div class="mlme-page mlme-detail" lang="fr">
      <header class="mc-head"><img src="assets/logo-optical-center.png" alt=""><div><div class="mc-sur">${esc(opts.periode || '')}</div><h1>Managers Leaders et Magasins d’Excellence – détail par magasin</h1><div class="mc-per">${esc(opts.perimetre || '')}</div></div><div class="md-pg">${i + 2} / ${pages.length + 1}</div></header>
      <table class="md-t">${thead}<tbody>${rows.join('')}</tbody></table>
      <footer class="mc-pied"><span><i class="ok"></i>atteint <i class="ko"></i>pas encore <i class="na"></i>non renseigné · note <i class="q7"></i>7/10 ou plus = qualifié <i class="q6"></i>6/10 · critères manuels saisis par les AR</span><span class="slogan">Entendre et voir UNIQUEMENT le <b>BIEN</b></span></footer>
    </div>`);
  }
  const api = { rendre, rendreDetail, ajuster };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MlmeCockpit = api;
})(typeof self !== 'undefined' ? self : this);
