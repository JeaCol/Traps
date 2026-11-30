/* ==========================================================================
   L@b-yrinthe — le moteur
   --------------------------------------------------------------------------
   Une vraie page. Chaque pas fabrique la suivante à partir d'une
   graine (tirée à l'ouverture de l'onglet) et du numéro du pas. Rien ne
   quitte le navigateur : pas de serveur, pas de cookie, pas de requête.

   Toi qui lis ce fichier : bienvenue dans la salle des machines. Tu as
   trouvé le plan. Il ne t'aidera pas à sortir, mais il t'expliquera
   pourquoi tu n'es pas sorti(e).
   ========================================================================== */
(function () {
  'use strict';

  const C = CATALOGUE;  // déclaré dans catalogue.js
  const CLE_FIL = 'lab.fil';        // sessionStorage : l'état de la partie
  const CLE_CARNET = 'lab.carnet';  // localStorage : le carnet des visites

  /* Ce que coûte chaque geste, sur une humeur de 100. */
  const COUTS = {
    rafraichir: 18,    // le plus lourd : on recharge, on s'impatiente
    precedent: 14,     // on veut revenir en arrière
    repete: 10,        // on martèle le même bouton
    frenetique: 8,     // plusieurs clics par seconde
    agitee: 6,         // la souris tremble
    desobeissance: 5,  // on n'a pas fait ce qui était demandé, calmement
    saisie: 2,         // une saisie non conforme (au plus 2 par page)
    contradiction: 2   // une consigne impossible : on paie quoi qu'on fasse
  };
  /* L'ombre suit l'humeur, mais jamais de plus de ce pas d'une page à
     l'autre : la nuit avance à pas comptés, sans à-coups. */
  const OMBRE_PAR_PAGE = 0.18;
  const INERTIE_MS = 400;  // juste après un changement de page, un clic est absorbé

  /* ---------------------------------------------------------------- outils */

  /* Générateur pseudo-aléatoire déterministe (mulberry32).
     Thésée avait un fil ; nous avons une graine. */
  function graineDeThesee(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const tirer = (rng, liste) => liste[Math.floor(rng() * liste.length)];
  function melanger(rng, liste) {
    const l = liste.slice();
    for (let i = l.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  }

  /* Suite de Recamán : a(0) = 0 ; on recule de n si on peut, sinon on avance.
     C'est exactement la politique du labyrinthe envers ses visiteurs. */
  function suiteDeRecaman(n) {
    const vus = new Set([0]);
    let a = 0;
    for (let k = 1; k <= n; k++) {
      const b = a - k;
      a = (b > 0 && !vus.has(b)) ? b : a + k;
      vus.add(a);
    }
    return a;
  }

  /* Accès prudent au stockage : en navigation privée, il peut refuser. */
  function stock(nom) { try { return window[nom]; } catch (e) { return null; } }
  function lire(nom, cle) {
    try { const s = stock(nom); return s ? JSON.parse(s.getItem(cle)) : null; } catch (e) { return null; }
  }
  function ecrire(nom, cle, valeur) {
    try { const s = stock(nom); if (s) s.setItem(cle, JSON.stringify(valeur)); } catch (e) { /* tant pis */ }
  }

  const dossier = p => p.slice(0, p.lastIndexOf('/') + 1);
  const remplir = (modele, vars) => modele.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

  /* --------------------------------------------------------------- l'état */

  function nouvelleGraine() {
    try { const g = new Uint32Array(1); crypto.getRandomValues(g); return g[0]; }
    catch (e) { return Math.floor(Math.random() * 4294967296); }
  }

  /* On n'entre qu'une fois par la porte : le labyrinthe s'ouvre dans un
     nouvel onglet, qui n'a pas de passé. Derrière soi, il n'y a rien. */
  const MARQUE_PORTE = '#porte';
  const parLaPorte = location.hash === MARQUE_PORTE;
  let fil = parLaPorte ? null : lire('sessionStorage', CLE_FIL);
  const nouveau = !fil;
  if (nouveau) {
    fil = { graine: nouvelleGraine(), pas: 0, humeur: 100, ombre: 0, saisies: {}, vus: [], dociles: 0, fin: false,
      base: dossier(location.pathname) };
  }
  const sauver = () => ecrire('sessionStorage', CLE_FIL, fil);

  /* Le carnet : il se souvient de tout, mais le labyrinthe fait semblant
     d'avoir oublié. Pour l'instant. (Rien n'en sort jamais du navigateur.) */
  function noterDansLeCarnet(champ) {
    const carnet = lire('localStorage', CLE_CARNET) || { visites: 0, premiere: null, derniere: null, dernierPas: 0 };
    const maintenant = new Date().toISOString();
    if (champ === 'visite') {
      carnet.visites += 1;
      carnet.premiere = carnet.premiere || maintenant;
      carnet.derniere = maintenant;
    } else {
      carnet.dernierPas = fil.pas;
    }
    ecrire('localStorage', CLE_CARNET, carnet);
  }

  /* -------------------------------------------------------- le crépuscule */

  /* Lemme du crépuscule : la nuit ne tombe pas, elle s'accumule. */
  function lemmeDuCrepuscule() {
    document.documentElement.style.setProperty('--crepuscule', (fil.ombre || 0).toFixed(4));
  }

  /* L'humeur bouge à chaque geste ; l'ombre, elle, ne bouge qu'en changeant
     de page, d'au plus OMBRE_PAR_PAGE, vers (100 − humeur) / 100. */
  function suivreLHumeur() {
    const cible = (100 - fil.humeur) / 100;
    const ombre = fil.ombre || 0;
    fil.ombre = Math.max(0, Math.min(1, ombre + Math.max(-OMBRE_PAR_PAGE, Math.min(OMBRE_PAR_PAGE, cible - ombre))));
    if (fil.ombre >= 0.999) fil.fin = true;
  }

  function moduler(delta) {
    if (fil.fin) return;
    fil.humeur = Math.max(0, Math.min(100, fil.humeur + delta));
    sauver();
  }

  /* Le palier règle la clarté des intitulés : 0 (limpide) à 6 (muet). */
  const palier = () => Math.min(6, Math.floor((fil.ombre || 0) * 7));

  function estomper(texte, t) {
    if (t <= 2) return texte;
    if (t === 3) return texte.split(/\s+/)[0];
    if (t === 4) return texte.slice(0, 3) + '…';
    if (t === 5) return '…';
    return '·';
  }

  function libelle(bouton, t) {
    const liste = C.boutons[bouton.role] || C.boutons.autre;
    if (t === 0 && bouton.texte) return bouton.texte;
    return liste[Math.min(t, liste.length - 1)];
  }

  /* ------------------------------------------------- fabrication des pages */

  const CONDITIONS = {
    champs: p => p.champs.length > 0,
    cases: p => p.cases.length > 0,
    radios: p => Boolean(p.radios),
    radiosImpair: p => Boolean(p.radios) && p.radios.options.length % 2 === 1,
    vert: p => p.boutons.some(b => b.couleur === 'vert'),
    rouge: p => p.boutons.some(b => b.couleur === 'rouge'),
    ocre: p => p.boutons.some(b => b.couleur === 'ocre'),
    deuxBoutons: p => p.boutons.length >= 2
  };

  /* Théorème de construction : toute page se déduit de (graine, pas). */
  function theoremeDeConstruction(pas, ambiance) {
    const rng = graineDeThesee((fil.graine ^ Math.imul(pas + 1, 2654435761)) >>> 0);
    let chap;
    let titre;
    if (pas === 1) {
      chap = C.choix;
    } else if (ambiance === 'dejaVu' && fil.vus.length) {
      const souvenir = fil.vus[fil.vus.length - 1];
      chap = C.parcours.find(c => c.id === souvenir.c) || C.choix;
      titre = souvenir.t;   // même titre : la page « déjà vue »
    } else {
      const n = C.parcours.length;
      let i = (pas - 2) % n;
      if (pas > 3 && rng() < 0.22) i = Math.floor(rng() * n);
      chap = C.parcours[i];
    }
    if (chap === C.choix && pas !== 1 && ambiance !== 'dejaVu') chap = C.parcours[0];

    const p = {
      pas,
      chapitre: chap.id,
      titre: titre || tirer(rng, chap.titres),
      chapeau: tirer(rng, chap.chapeaux),
      slug: tirer(rng, chap.slugs) + '-' + suiteDeRecaman(pas),
      champs: [], cases: [], radios: null, liens: [], inerte: chap.inerte || null,
      boutons: [], cgu: false, progres: null, echo: null, entete: null,
      consigne: null, consigneTexte: ''
    };

    if (chap.champs) {
      const k = chap === C.choix ? chap.champs.length : 1 + Math.floor(rng() * Math.min(3, chap.champs.length));
      p.champs = melanger(rng, chap.champs).slice(0, k);
    }
    if (chap.cases) {
      const k = Math.min(chap.cases.length, 2 + Math.floor(rng() * 3));
      p.cases = melanger(rng, chap.cases).slice(0, k);
    }
    if (chap.radios) p.radios = tirer(rng, chap.radios);
    if (chap.liens) p.liens = melanger(rng, chap.liens);

    const couleurs = ['vert', 'rouge', 'ocre'];
    p.boutons = chap.boutons.map(b => Object.assign({}, b, { couleur: b.couleur || tirer(rng, couleurs) }));
    if (pas > 3 && rng() < 0.5) p.boutons = melanger(rng, p.boutons);

    /* Le ragebait gagne du terrain avec le temps. */
    const ragebait = Math.min(0.75, 0.08 + pas * 0.012);

    if (chap.consigne) {
      p.consigne = chap.consigne;
    } else {
      const possibles = C.consignes.filter(c => (c.requiert || []).every(r => CONDITIONS[r](p)));
      const veutRagebait = rng() < ragebait;
      const choix = possibles.filter(c => (c.genre !== 'docile') === veutRagebait);
      p.consigne = tirer(rng, choix.length ? choix : possibles);
    }
    if (p.consigne.prepare) p.consigne.prepare(p, rng);
    p.consigneTexte = p.consigne.texte;

    const vars = Object.assign({}, fil.saisies, {
      n: String(2 + Math.floor(rng() * 7)), pas: String(pas), n1: ''
    });
    vars.n1 = String(Number(vars.n) + 1);

    if (pas >= 4 && rng() < ragebait * 0.8) p.progres = remplir(tirer(rng, C.progres), vars);
    const echos = C.echos.filter(e => e.cles.every(k => fil.saisies[k]));
    if (echos.length && rng() < 0.25 + ragebait * 0.5) p.echo = remplir(tirer(rng, echos).texte, vars);

    if (ambiance === 'dejaVu') p.entete = tirer(rng, C.dejaVu);
    if (ambiance === 'reprise') p.entete = tirer(rng, C.reprises);
    return p;
  }

  /* ----------------------------------------------------------- l'affichage */

  const scene = document.getElementById('scene');
  let page = null;           // la page courante et ce qui s'y passe
  let dernierClic = null;
  let clics = [];

  function el(nom, attributs, enfants) {
    const e = document.createElement(nom);
    for (const [k, v] of Object.entries(attributs || {})) {
      if (k === 'texte') e.textContent = v;      // jamais innerHTML : les saisies restent du texte
      else if (k === 'classe') e.className = v;
      else e.setAttribute(k, v);
    }
    (enfants || []).forEach(x => x && e.appendChild(x));
    return e;
  }

  function nouvellePage(spec) {
    page = { spec, rendueA: performance.now(), penalites: new Set(), lu: false };
  }

  function rafraichirMenu() {
    const t = palier();
    document.querySelectorAll('#menu a').forEach((a, i) => { a.textContent = estomper(C.menu[i], t); });
    const marque = document.querySelector('.marque span');
    if (marque) marque.textContent = t >= 5 ? 'L@b' : 'L@b-yrinthe';
  }

  function rendre(p) {
    nouvellePage(p);
    const t = palier();
    document.documentElement.classList.remove('en-route');
    const section = el('section', { classe: 'page', 'aria-labelledby': 'titre-page' });

    if (p.entete) section.appendChild(el('p', { classe: 'entete', texte: p.entete }));
    if (p.progres) section.appendChild(el('p', { classe: 'progres', texte: p.progres }));
    section.appendChild(el('h1', { id: 'titre-page', tabindex: '-1', texte: p.titre }));
    section.appendChild(el('p', { classe: 'chapeau', texte: p.chapeau }));
    section.appendChild(el('p', { classe: 'consigne' }, [
      el('strong', { texte: 'Consigne : ' }), document.createTextNode(p.consigneTexte)
    ]));
    if (p.echo) section.appendChild(el('p', { classe: 'echo', texte: p.echo }));

    const form = el('form', { id: 'formulaire', novalidate: '', autocomplete: 'off' });

    p.champs.forEach(nom => {
      const def = C.champs[nom];
      const id = 'champ-' + nom;
      form.appendChild(el('div', { classe: 'champ' }, [
        el('label', { for: id, texte: def.label }),
        el('input', { id, name: nom, type: 'text', autocomplete: 'off', spellcheck: 'false' })
      ]));
    });

    if (p.radios) {
      const fs = el('fieldset', { classe: 'choix' }, [el('legend', { texte: p.radios.legende })]);
      p.radios.options.forEach((o, i) => {
        const id = 'radio-' + i;
        fs.appendChild(el('div', { classe: 'option' }, [
          el('input', { id, type: 'radio', name: 'radio', value: String(i) }),
          el('label', { for: id, texte: o })
        ]));
      });
      form.appendChild(fs);
    }

    if (p.cases.length) {
      const fs = el('fieldset', { classe: 'choix' }, [el('legend', { texte: 'Options' })]);
      p.cases.forEach((c, i) => {
        const id = 'case-' + i;
        fs.appendChild(el('div', { classe: 'option' }, [
          el('input', { id, type: 'checkbox', name: 'case' + i }),
          el('label', { for: id, texte: c })
        ]));
      });
      form.appendChild(fs);
    }

    if (p.cgu) {
      const boite = el('div', { classe: 'cgu', tabindex: '0', role: 'region', 'aria-label': 'Conditions générales' },
        C.cgu.map(a => el('p', { texte: a })));
      boite.addEventListener('scroll', () => {
        if (boite.scrollTop + boite.clientHeight >= boite.scrollHeight - 4) page.lu = true;
      }, { passive: true });
      form.appendChild(boite);
    }

    if (p.liens.length) {
      form.appendChild(el('ul', { classe: 'liens' }, p.liens.map((l, i) =>
        el('li', {}, [el('a', { href: './', 'data-role': 'menu', 'data-cle': 'lien-' + i, texte: estomper(l, t) })]))));
    }

    if (p.inerte) {
      form.appendChild(el('div', { classe: 'inerte' }, [
        el('button', { type: 'button', classe: 'btn discret', 'data-role': 'inerte', 'data-cle': 'inerte', texte: estomper(p.inerte.texte, t) }),
        el('p', { classe: 'reponse-inerte', 'aria-live': 'polite' })
      ]));
    }

    form.appendChild(el('div', { classe: 'actions' }, p.boutons.map((b, i) =>
      el('button', { type: 'button', classe: 'btn ' + b.couleur, 'data-role': b.role, 'data-index': String(i),
        'data-cle': 'bouton-' + i, texte: libelle(b, t) }))));

    form.addEventListener('submit', e => {
      e.preventDefault();
      const principal = form.querySelector('.actions [data-role="valider"]') || form.querySelector('.actions .btn');
      if (principal) principal.click();
    });

    section.appendChild(form);
    scene.replaceChildren(section);
    rafraichirMenu();
    window.scrollTo(0, 0);
    const h1 = document.getElementById('titre-page');
    if (h1) h1.focus({ preventScroll: true });
  }

  /* La nuit : plus rien ne répond. Il ne reste qu'à fermer l'onglet. */
  function laNuit() {
    document.documentElement.classList.remove('en-route');
    document.documentElement.classList.add('nuit');
    document.documentElement.style.setProperty('--crepuscule', '1');
    page = null;
    scene.replaceChildren(el('p', { classe: 'ultime', texte: 'Il n’y a pas de sortie. Il n’y a qu’une croix, tout là-haut.' }));
  }

  /* ------------------------------------------------------------- le geste */

  function releverAction(cible) {
    const p = page.spec;
    const form = document.getElementById('formulaire');
    const champs = {};
    p.champs.forEach(nom => {
      const input = form && form.elements[nom];
      const v = input ? input.value.trim() : '';
      champs[nom] = { valeur: v, valide: v !== '' && C.champs[nom].regle(v, p) };
    });
    const cases = p.cases.map((c, i) => Boolean(form && form.elements['case' + i] && form.elements['case' + i].checked));
    const coche = form ? form.querySelector('input[name="radio"]:checked') : null;
    const boutons = Array.from(document.querySelectorAll('.actions .btn'));
    const role = cible.dataset.role;
    const index = role === 'menu' ? -1 : boutons.indexOf(cible);
    return {
      role,
      couleur: role === 'menu' ? null : (p.boutons[index] || {}).couleur,
      index,
      total: boutons.length,
      libelle: cible.textContent,
      libelles: boutons.map(b => b.textContent),
      champs,
      nbChamps: p.champs.length,
      cases,
      radio: coche ? Number(coche.value) : -1,
      nbRadios: p.radios ? p.radios.options.length : 0,
      lu: page.lu
    };
  }

  /* Corollaire de l'obéissance : elle paie, mais de moins en moins. */
  function juger(a) {
    const verdict = page.spec.consigne.verifier ? page.spec.consigne.verifier(a) : true;
    if (verdict === null) moduler(-COUTS.contradiction);
    else if (verdict) { moduler(Math.max(1, 2 * Math.pow(0.97, fil.dociles))); fil.dociles += 1; }
    else moduler(-COUTS.desobeissance);

    const fausses = Object.entries(a.champs).filter(([nom, c]) => nom !== 'recopie' && c.valeur && !c.valide).length;
    if (fausses) moduler(-COUTS.saisie * Math.min(2, fausses));

    Object.entries(a.champs).forEach(([nom, c]) => {
      if (c.valeur && nom !== 'recopie') fil.saisies[nom] = c.valeur.slice(0, 60);
    });
  }

  function enerver(type) {
    if (!page || page.penalites.has(type)) return;
    page.penalites.add(type);
    moduler(-COUTS[type]);
  }

  /* Un pas de plus. 'push' empile une URL ; 'replace' remplace l'actuelle. */
  function avancer(ambiance, mode) {
    if (fil.fin) { laNuit(); return; }
    fil.pas += 1;
    suivreLHumeur();
    if (fil.fin) { sauver(); laNuit(); return; }
    lemmeDuCrepuscule();
    const p = theoremeDeConstruction(fil.pas, ambiance);
    fil.vus.push({ c: p.chapitre, t: p.titre });
    if (fil.vus.length > 30) fil.vus.shift();
    sauver();
    noterDansLeCarnet('pas');
    try {
      history[mode === 'replace' ? 'replaceState' : 'pushState']({ pas: fil.pas }, '', fil.base + p.slug);
    } catch (e) { /* ouvert en local (file://) : l'adresse ne bouge pas, le labyrinthe si */ }
    rendre(p);
  }

  /* Franchir la porte : ouvrir la suite dans un nouvel onglet. Si le
     navigateur refuse, on entre ici même, tant pis pour l'historique. */
  function franchirLaPorte() {
    const url = fil.base + C.choix.slugs[0] + '-' + suiteDeRecaman(1) + MARQUE_PORTE;
    const onglet = window.open(url, '_blank');
    if (onglet) { try { onglet.opener = null; } catch (e) { /* déjà seul */ } return; }
    avancer(null, 'push');
  }

  function agir(cible) {
    const role = cible.dataset.role;
    if (fil.pas === 0 && !parLaPorte) { franchirLaPorte(); return; }
    if (role === 'inerte') {
      const zone = document.querySelector('.reponse-inerte');
      if (zone && page) zone.textContent = page.spec.inerte.message;
      return;
    }
    if (page && fil.pas > 0) juger(releverAction(cible));
    if (!fil.fin) avancer(null, 'push');
  }

  /* -------------------------------------------------------- les capteurs */

  document.addEventListener('click', e => {
    if (fil.fin) return;
    const t = performance.now();
    const cible = e.target.closest('[data-role]');
    const cle = cible ? cible.dataset.cle : 'fond';

    clics.push(t);
    clics = clics.filter(x => t - x < 1000);
    if (clics.length >= 4) enerver('frenetique');

    const precedent = dernierClic;
    dernierClic = { t, cle };
    if (cible && precedent && precedent.cle === cle && t - precedent.t < 1000) enerver('repete');

    if (!cible) return;
    e.preventDefault();
    if (page && t - page.rendueA < INERTIE_MS) return;
    agir(cible);
  }, true);

  /* Une souris qui change de sens six fois en moins d'une seconde est
     une souris qui s'impatiente. */
  let dernierX = null;
  let dernierSens = 0;
  let renversements = [];
  document.addEventListener('mousemove', e => {
    if (fil.fin || !page) return;
    if (dernierX === null) { dernierX = e.clientX; return; }
    const dx = e.clientX - dernierX;
    if (Math.abs(dx) < 12) return;
    dernierX = e.clientX;
    const sens = Math.sign(dx);
    if (dernierSens && sens !== dernierSens) {
      const t = performance.now();
      renversements.push(t);
      renversements = renversements.filter(x => t - x < 900);
      if (renversements.length >= 6) { enerver('agitee'); renversements = []; }
    }
    dernierSens = sens;
  }, { passive: true });

  /* Le bouton Précédent : on recule, donc on avance. */
  window.addEventListener('popstate', () => {
    if (fil.fin) { laNuit(); return; }
    moduler(-COUTS.precedent);
    avancer('dejaVu', 'replace');
  });

  /* Retour depuis un autre site via le cache du navigateur. */
  window.addEventListener('pageshow', e => {
    if (!e.persisted || fil.fin || fil.pas === 0) return;
    moduler(-COUTS.precedent);
    avancer('dejaVu', 'replace');
  });

  /* ----------------------------------------------------------- l'entrée */

  const navigation = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const typeNav = navigation ? navigation.type : 'navigate';

  if (nouveau) {
    sauver();
    if (!parLaPorte) noterDansLeCarnet('visite');  // l'onglet de la porte a déjà compté
  }
  lemmeDuCrepuscule();

  if (parLaPorte) {
    avancer(null, 'replace');  // le premier pas, sans passé
  } else if (fil.fin) {
    laNuit();
  } else if (fil.pas === 0) {
    nouvellePage(null);        // l'accueil est déjà dans le HTML
    page.rendueA = -Infinity;  // et on peut y entrer sans attendre
  } else if (typeNav === 'reload') {
    moduler(-COUTS.rafraichir);
    avancer('reprise', 'replace');
  } else if (typeNav === 'back_forward') {
    moduler(-COUTS.precedent);
    avancer('dejaVu', 'replace');
  } else {
    rendre(theoremeDeConstruction(fil.pas, null));
  }

  /* ---------------------------------------------- pour le lecteur de console */

  console.log(
    '%cThésée avait un fil. Toi, tu as une console.\n%cAppelle ariane() pour tirer dessus.',
    'font: 600 15px Georgia, serif; color: #2F8F4E',
    'font: 13px Georgia, serif; color: #6b5a2a'
  );
  window.ariane = function ariane(bout) {
    if (bout === undefined || Number(bout) === 0) {
      return 'Le fil est coupé à chaque clic, et renoué ailleurs. Tire encore : ariane(1).';
    }
    if (Number(bout) === 1) {
      return 'Dans ce labyrinthe, chaque adresse finit par un nombre. Ces nombres reculent quand ils le peuvent, sinon ils avancent. Qui a eu cette idée ? ariane(2).';
    }
    if (Number(bout) === 2) {
      return 'Bernardo Recamán Santos. Sa suite n’a pas de sortie connue non plus. La seule issue d’ici est en haut de ta fenêtre, et elle a la forme d’une croix.';
    }
    return 'Le fil n’a que trois bouts : 0, 1 et 2. Comme quoi, même un fil a ses limites.';
  };
})();
