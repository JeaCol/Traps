/* ==========================================================================
   L@b-yrinthe — le catalogue
   --------------------------------------------------------------------------
   Tout ce que le labyrinthe peut dire est rangé ici, dans une seule
   variable : CATALOGUE. Pour enrichir le labyrinthe, il suffit d'ajouter
   des entrées dans les listes ci-dessous. Le moteur (lab.js) se charge du
   reste.

   Lemme du bibliothécaire : un catalogue fini suffit à décrire un
   labyrinthe infini, pourvu qu'on le relise dans le désordre.
   ========================================================================== */

/* eslint-disable no-unused-vars */
const CATALOGUE = {

  /* ------------------------------------------------------------------------
     Intitulés des boutons, du plus explicite au plus évasif.
     L'indice dans la liste est le « palier » courant (0 à 6).
     Au palier 0, un bouton qui a son propre texte (champ `texte` dans les
     chapitres) l'affiche ; ensuite, il se replie sur ces listes.
     ------------------------------------------------------------------------ */
  boutons: {
    valider: ['Continuer', 'Continuer', 'Suivant', 'Oui', 'Bon', '…', '·'],
    retour:  ['Retour', 'Retour', 'Précédent', 'Non', 'Hier', '…', '·'],
    autre:   ['Autre option', 'Autre option', 'Autrement', 'Peut-être', 'Sinon', '…', '·']
  },

  /* Menu du bandeau (ses intitulés s'estompent aussi). */
  menu: ['Accueil', 'Mon espace', 'Aide', 'Plan du site'],

  /* ------------------------------------------------------------------------
     Champs de saisie.
     - label : l'intitulé affiché, qui contient sa propre contrainte ;
     - regle : (valeur, page) => true si la saisie respecte la contrainte.
     Une saisie non conforme passe toujours. Le labyrinthe est poli.
     Jamais de vrai mot de passe, jamais de vraie carte : relisez les
     libellés avant d'en ajouter un.
     ------------------------------------------------------------------------ */
  champs: {
    prenom: {
      label: 'Prénom (en majuscules)',
      regle: v => /\p{L}/u.test(v) && v === v.toUpperCase()
    },
    pseudo: {
      label: 'Pseudonyme (il doit contenir un nombre premier écrit en toutes lettres)',
      regle: v => /(deux|trois|cinq|sept|onze|treize|dix-sept|dix-neuf|vingt-trois)/i.test(v)
    },
    motImaginaire: {
      label: 'Mot de passe imaginaire (surtout pas un vrai !) : exactement cinq voyelles, et rien d’autre',
      regle: v => /^[aeiouy]{5}$/i.test(v)
    },
    questionSecrete: {
      label: 'Question secrète : de quelle couleur est le cheval blanc d’Henri IV ?',
      regle: v => /blanc/i.test(v)
    },
    code: {
      label: 'Code de vérification : le plus petit nombre premier supérieur à 20',
      regle: v => v === '23'
    },
    chiffreFavori: {
      label: 'Votre chiffre préféré, écrit en base 2',
      regle: v => /^[01]+$/.test(v) && parseInt(v, 2) <= 9
    },
    ville: {
      label: 'Ville natale, écrite à l’envers',
      regle: v => v.length >= 2
    },
    animal: {
      label: 'Animal de compagnie imaginaire (son nom doit rimer avec « labyrinthe »)',
      regle: v => /(inthe|ynthe|inte|ainte|einte)$/i.test(v)
    },
    age: {
      label: 'Âge du capitaine, en chiffres romains',
      regle: v => /^[MDCLXVI]+$/i.test(v)
    },
    couleur: {
      label: 'Couleur préférée, parmi celles de l’arc-en-ciel',
      regle: v => /^(rouge|orange|jaune|vert|bleu|indigo|violet)$/i.test(v)
    },
    carreaux: {
      label: 'Nombre de carrés de votre carte en chocolat (fictive) : un carré parfait',
      regle: v => /^\d+$/.test(v) && Number.isInteger(Math.sqrt(Number(v)))
    },
    yaourt: {
      label: 'Date d’expiration de votre yaourt (JJ/MM)',
      regle: v => /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])$/.test(v)
    },
    titulaire: {
      label: 'Titulaire de la carte en chocolat (un personnage de fable)',
      regle: v => /(corbeau|renard|cigale|fourmi|loup|agneau|li[eè]vre|tortue|grenouille|b(oe|œ)uf|rat|lion|chêne|roseau)/i.test(v)
    },
    motif: {
      label: 'Motif de votre demande, en un seul mot de plus de douze lettres',
      regle: v => /^\S{13,}$/.test(v)
    },
    satisfaction: {
      label: 'Votre note de 1 à 5, sans utiliser de chiffre',
      regle: v => v.length > 0 && !/[0-9]/.test(v)
    },
    pseudoConnexion: {
      label: 'Déjà venu(e) ? Votre pseudonyme',
      regle: v => v.length > 0
    },
    recopie: {
      label: 'Recopiez ici la consigne, mot pour mot',
      regle: (v, page) => normaliser(v) === normaliser(page.consigneTexte)
    }
  },

  /* ------------------------------------------------------------------------
     Consignes. Trois genres :
     - 'docile'         : réalisable, et récompensé ;
     - 'absurde'        : pénible, mais réalisable ;
     - 'contradictoire' : irréalisable (verifier renvoie null).
     requiert : ce que la page doit contenir pour que la consigne ait un sens
       ('champs', 'cases', 'radios', 'radiosImpair', 'vert', 'bleu', 'gris',
        'deuxBoutons').
     prepare(page) : facultatif, modifie la page avant l'affichage.
     verifier(a) : reçoit l'action du visiteur (voir lab.js, releverAction)
       et répond true (obéi), false (désobéi) ou null (impossible à dire).
     ------------------------------------------------------------------------ */
  consignes: [
    // — dociles —
    { id: 'remplir', genre: 'docile', requiert: ['champs'],
      texte: 'Remplissez tous les champs en respectant les indications.',
      verifier: a => a.nbChamps > 0 && Object.values(a.champs).every(c => c.valide) },
    { id: 'vert', genre: 'docile', requiert: ['vert'],
      texte: 'Cliquez sur le bouton vert.',
      verifier: a => a.couleur === 'vert' },
    { id: 'bleu', genre: 'docile', requiert: ['bleu'],
      texte: 'Pour continuer, utilisez le bouton bleu.',
      verifier: a => a.couleur === 'bleu' },
    { id: 'droite', genre: 'docile', requiert: ['deuxBoutons'],
      texte: 'Utilisez le bouton le plus à droite.',
      verifier: a => a.role !== 'menu' && a.index === a.total - 1 },
    { id: 'gauche', genre: 'docile', requiert: ['deuxBoutons'],
      texte: 'Utilisez le bouton le plus à gauche.',
      verifier: a => a.role !== 'menu' && a.index === 0 },
    { id: 'toutCocher', genre: 'docile', requiert: ['cases'],
      texte: 'Cochez toutes les cases avant de valider.',
      verifier: a => a.cases.length > 0 && a.cases.every(Boolean) },
    { id: 'rienCocher', genre: 'docile', requiert: ['cases'],
      texte: 'Ne cochez aucune case.',
      verifier: a => a.role !== 'menu' && !a.cases.some(Boolean) },
    { id: 'milieu', genre: 'docile', requiert: ['radiosImpair'],
      texte: 'Choisissez l’option du milieu.',
      verifier: a => a.radio === Math.floor(a.nbRadios / 2) },
    { id: 'choisir', genre: 'docile', requiert: ['radios'],
      texte: 'Faites un choix. N’importe lequel, mais faites-le.',
      verifier: a => a.radio >= 0 },
    { id: 'intact', genre: 'docile', requiert: [],
      texte: 'Validez sans rien modifier.',
      verifier: a => a.role !== 'menu' && !Object.values(a.champs).some(c => c.valeur)
        && !a.cases.some(Boolean) && a.radio < 0 },
    { id: 'menu', genre: 'docile', requiert: [],
      texte: 'Passez par le menu, tout en haut.',
      verifier: a => a.role === 'menu' },

    // — absurdes —
    { id: 'gris', genre: 'absurde', requiert: ['gris'],
      texte: 'Cliquez sur le bouton gris, avec conviction.',
      verifier: a => a.couleur === 'gris' },
    { id: 'court', genre: 'absurde', requiert: ['deuxBoutons'],
      texte: 'Cliquez sur le bouton dont l’intitulé est le plus court.',
      verifier: a => a.role !== 'menu' && a.libelle.length === Math.min(...a.libelles.map(l => l.length)) },
    { id: 'premier', genre: 'absurde', requiert: ['cases'],
      texte: 'Cochez un nombre premier de cases.',
      verifier: a => [2, 3, 5, 7].includes(a.cases.filter(Boolean).length) },
    { id: 'pair', genre: 'absurde', requiert: ['deuxBoutons'],
      texte: 'Cliquez sur un bouton de rang pair (le premier bouton est de rang 1).',
      verifier: a => a.role !== 'menu' && (a.index + 1) % 2 === 0 },
    { id: 'continuer', genre: 'absurde', requiert: [],
      texte: 'Cliquez sur « Continuer ».',
      verifier: a => a.libelle === 'Continuer' },
    { id: 'mainGauche', genre: 'absurde', requiert: [],
      texte: 'Validez de la main gauche. Nous saurons.',
      verifier: () => true },
    { id: 'inspirer', genre: 'absurde', requiert: [],
      texte: 'Avant de cliquer, prenez une grande inspiration. Puis une autre, pour la symétrie.',
      verifier: () => true },
    { id: 'cgu', genre: 'absurde', requiert: [],
      texte: 'Lisez les conditions générales jusqu’au bout avant de continuer.',
      prepare: p => { p.cgu = true; },
      verifier: a => a.lu },
    { id: 'recopie', genre: 'absurde', requiert: [],
      texte: 'Recopiez cette consigne dans le champ prévu à cet effet.',
      prepare: p => { if (!p.champs.includes('recopie')) p.champs.push('recopie'); },
      verifier: a => Boolean(a.champs.recopie && a.champs.recopie.valide) },
    { id: 'effacer', genre: 'absurde', requiert: [],
      texte: 'Saisissez votre prénom, effacez-le, puis saisissez-le à nouveau.',
      prepare: p => { if (!p.champs.includes('prenom')) p.champs.unshift('prenom'); },
      verifier: a => Boolean(a.champs.prenom && a.champs.prenom.valeur) },

    // — contradictoires —
    { id: 'nePas', genre: 'contradictoire', requiert: [],
      texte: 'Ne cliquez pas sur le bouton principal. Cliquez sur le bouton principal.',
      verifier: () => null },
    { id: 'milieuDeDeux', genre: 'contradictoire', requiert: [],
      texte: 'Choisissez l’option du milieu.',
      prepare: p => { p.radios = { nom: 'duo', legende: 'Votre choix', options: ['À gauche', 'À droite'] }; },
      verifier: () => null },
    { id: 'vide', genre: 'contradictoire', requiert: ['champs'],
      texte: 'Remplissez chaque champ en le laissant vide.',
      verifier: () => null },
    { id: 'cocherDecocher', genre: 'contradictoire', requiert: ['cases'],
      texte: 'Cochez chaque case, sauf si vous l’avez cochée.',
      verifier: () => null },
    { id: 'bleuVert', genre: 'contradictoire', requiert: ['vert'],
      texte: 'Cliquez sur le bouton bleu. Aujourd’hui, le bouton bleu est vert. Mais pas celui-là.',
      verifier: () => null },
    { id: 'ignorer', genre: 'contradictoire', requiert: [],
      texte: 'Ignorez cette consigne.',
      verifier: () => null },
    { id: 'ouiNon', genre: 'contradictoire', requiert: ['deuxBoutons'],
      texte: 'Répondez à la fois oui et non, avec un seul clic.',
      verifier: () => null }
  ],

  /* ------------------------------------------------------------------------
     La page 2 : fausse connexion ou choix d'expérience.
     ------------------------------------------------------------------------ */
  choix: {
    id: 'choix',
    slugs: ['choisir-experience'],
    titres: ['Choisissez votre expérience'],
    chapeaux: ['Trois façons de parcourir le labyrinthe. Elles mènent toutes quelque part, et souvent au même endroit.'],
    champs: ['pseudoConnexion'],
    radios: [{ nom: 'experience', legende: 'Expérience', options: ['Promenade (débutant)', 'Exploration (intermédiaire)', 'Minotaure (expert)'] }],
    boutons: [
      { role: 'valider', texte: 'Commencer l’aventure', couleur: 'vert' },
      { role: 'autre', texte: 'Se connecter', couleur: 'bleu' }
    ],
    consigne: { id: 'experience', genre: 'docile', requiert: [],
      texte: 'Choisissez une expérience, ou connectez-vous avec votre pseudonyme.',
      verifier: a => a.radio >= 0 || Boolean(a.champs.pseudoConnexion && a.champs.pseudoConnexion.valeur) }
  },

  /* ------------------------------------------------------------------------
     Les chapitres du parcours, dans l'ordre d'un parcours utilisateur
     habituel. Le moteur les enchaîne dans cet ordre, avec quelques sauts
     selon la graine, puis recommence. Pour chaque chapitre :
     slugs, titres, chapeaux : tirés au sort ;
     champs, cases : des réserves où le moteur pioche ;
     radios : une liste de groupes, le moteur en prend un ;
     boutons : { role: 'valider' | 'retour' | 'autre', texte, couleur? } ;
     liens : un menu de liens (tous mènent plus loin) ;
     inerte : un bouton qui ne mène nulle part et répond un message.
     ------------------------------------------------------------------------ */
  parcours: [
    {
      id: 'inscription',
      slugs: ['inscription', 'creer-un-compte', 'nouveau-compte'],
      titres: ['Créez votre compte', 'Inscription', 'Rejoignez le L@b-yrinthe'],
      chapeaux: [
        'Quelques informations, et vous serez des nôtres.',
        'L’inscription est gratuite, rapide et sans engagement. Elle est aussi sans fin, mais chaque chose en son temps.'
      ],
      champs: ['prenom', 'pseudo', 'motImaginaire', 'questionSecrete'],
      cases: ['J’accepte les conditions du fil d’Ariane', 'Je certifie ne pas être un Minotaure', 'Je souhaite recevoir la lettre des impasses'],
      boutons: [{ role: 'valider', texte: 'Créer mon compte' }, { role: 'retour', texte: 'J’ai déjà un compte' }]
    },
    {
      id: 'verification',
      slugs: ['verification', 'confirmer-email', 'code-de-verification'],
      titres: ['Vérifiez votre identité', 'Un code vous a été envoyé', 'Vérification en deux étapes'],
      chapeaux: [
        'Par sécurité, nous devons vérifier que vous êtes bien vous. Vous l’êtes probablement.',
        'Rien ne vous a été envoyé, car rien n’est jamais envoyé ici. Le code est donc dans votre tête.'
      ],
      champs: ['code', 'chiffreFavori'],
      inerte: { texte: 'Renvoyer le code', message: 'Un nouveau code imaginaire vient d’être envoyé à votre imagination.' },
      boutons: [{ role: 'valider', texte: 'Vérifier' }, { role: 'autre', texte: 'Je n’ai rien reçu' }]
    },
    {
      id: 'profil',
      slugs: ['profil', 'mon-profil', 'completer-profil'],
      titres: ['Complétez votre profil', 'Votre profil', 'Parlez-nous de vous'],
      chapeaux: [
        'Un profil complet vous ouvre de nouvelles portes. Des portes, nous en avons beaucoup.',
        'Ces informations nous aident à personnaliser votre égarement.'
      ],
      champs: ['ville', 'animal', 'age', 'couleur'],
      radios: [
        { nom: 'civilite', legende: 'Vous êtes', options: ['Thésée', 'Ariane', 'Dédale', 'Le Minotaure', 'Un autre héros'] },
        { nom: 'main', legende: 'Main de prédilection', options: ['Gauche', 'Droite', 'Celle qui tient le fil'] }
      ],
      boutons: [{ role: 'valider', texte: 'Enregistrer le profil' }, { role: 'retour', texte: 'Plus tard' }]
    },
    {
      id: 'preferences',
      slugs: ['preferences', 'notifications', 'parametres'],
      titres: ['Vos préférences', 'Notifications', 'Paramètres du compte'],
      chapeaux: [
        'Réglez le labyrinthe à votre goût. Il en tiendra compte, à sa manière.',
        'Choisissez comment, et à quelle fréquence, vous souhaitez être perdu(e).'
      ],
      cases: ['Notifications par pigeon voyageur', 'Activer le mode sombre (déconseillé)', 'Me prévenir quand je tourne en rond',
        'Recevoir des impasses personnalisées', 'Partager mon itinéraire avec moi-même'],
      radios: [
        { nom: 'frequence', legende: 'Fréquence des notifications', options: ['Jamais', 'Rarement', 'Souvent', 'Toujours', 'Plus que toujours'] }
      ],
      boutons: [{ role: 'valider', texte: 'Enregistrer' }, { role: 'autre', texte: 'Réinitialiser' }, { role: 'retour', texte: 'Annuler' }]
    },
    {
      id: 'configuration',
      slugs: ['configuration', 'reglages-avances', 'configurer'],
      titres: ['Configuration avancée', 'Réglages du labyrinthe', 'Mode expert'],
      chapeaux: [
        'Ces réglages sont réservés aux utilisateurs avancés. Vous êtes avancé(e) : vous êtes déjà loin.',
        'Modifiez ces paramètres avec prudence. Ou avec désinvolture, l’effet est le même.'
      ],
      cases: ['Afficher les murs', 'Afficher les murs invisibles', 'Mode expert (déconseillé aux experts)', 'Désactiver la gravité'],
      radios: [
        { nom: 'sens', legende: 'Sens de rotation des couloirs', options: ['Horaire', 'Antihoraire', 'Les deux'] },
        { nom: 'murs', legende: 'Nombre de murs', options: ['Pair', 'Impair', 'Premier', 'Transcendant'] },
        { nom: 'eclairage', legende: 'Éclairage', options: ['Plein soleil', 'Ciel voilé', 'Crépuscule'] }
      ],
      boutons: [{ role: 'valider', texte: 'Appliquer' }, { role: 'autre', texte: 'Valeurs par défaut' }, { role: 'retour', texte: 'Retour' }]
    },
    {
      id: 'offres',
      slugs: ['offres', 'abonnement', 'choisir-formule'],
      titres: ['Choisissez votre formule', 'Nos offres', 'Passez à la vitesse supérieure'],
      chapeaux: [
        'Toutes nos formules sont gratuites. Certaines sont plus gratuites que d’autres.',
        'Aucune formule ne vous coûtera un centime réel. Le labyrinthe ne connaît que la monnaie de singe.'
      ],
      radios: [
        { nom: 'formule', legende: 'Formule', options: ['Découverte (0 €)', 'Premium (0,00 €)', 'Infini (∞ €, non facturé)'] },
        { nom: 'duree', legende: 'Durée d’engagement', options: ['Un mois', 'Un an', 'Toujours', 'Plus longtemps'] }
      ],
      boutons: [{ role: 'valider', texte: 'Choisir cette formule' }, { role: 'autre', texte: 'Comparer les offres' }]
    },
    {
      id: 'paiement',
      slugs: ['paiement', 'reglement', 'caisse'],
      titres: ['Paiement imaginaire', 'Réglez votre passage', 'Caisse (fictive)'],
      chapeaux: [
        'Aucun paiement réel n’est demandé, ni possible. Nous acceptons les carrés de chocolat, la monnaie de singe et les promesses.',
        'Ne saisissez surtout aucune vraie donnée bancaire : ici, seule la carte en chocolat est acceptée.'
      ],
      champs: ['carreaux', 'yaourt', 'titulaire'],
      boutons: [{ role: 'valider', texte: 'Payer 0 €' }, { role: 'retour', texte: 'Modifier la formule' }]
    },
    {
      id: 'confirmation',
      slugs: ['confirmation', 'commande-validee', 'merci'],
      titres: ['Merci !', 'C’est presque fini', 'Confirmation'],
      chapeaux: [
        'Votre inscription est confirmée. Il ne reste plus qu’à la confirmer.',
        'Tout s’est bien passé. Pour finaliser, il suffit de continuer.'
      ],
      cases: ['Je confirme ma confirmation', 'Je confirme ne pas avoir confirmé deux fois'],
      inerte: { texte: 'Télécharger le reçu', message: 'Le reçu a été téléchargé dans votre mémoire. Rien n’a été téléchargé sur votre appareil.' },
      boutons: [{ role: 'valider', texte: 'Continuer' }, { role: 'autre', texte: 'Voir le récapitulatif' }]
    },
    {
      id: 'aide',
      slugs: ['aide', 'service-client', 'contact', 'centre-d-aide'],
      titres: ['Centre d’aide', 'Comment pouvons-nous vous aider ?', 'Service client'],
      chapeaux: [
        'Notre équipe vous répond en moins de zéro seconde. Votre demande ne sera envoyée nulle part, promis.',
        'Choisissez un sujet, ou décrivez votre problème. Nous le comprendrons parfaitement, puis l’ignorerons.'
      ],
      champs: ['motif'],
      liens: ['Je suis perdu(e)', 'Je veux sortir', 'J’ai perdu mon fil', 'Le Minotaure me suit', 'Autre question'],
      boutons: [{ role: 'valider', texte: 'Envoyer la demande' }, { role: 'retour', texte: 'Retour à l’accueil' }]
    },
    {
      id: 'enquete',
      slugs: ['satisfaction', 'enquete', 'votre-avis'],
      titres: ['Votre avis compte', 'Enquête de satisfaction', 'Deux minutes pour nous aider'],
      chapeaux: [
        'Aidez-nous à améliorer votre égarement.',
        'Vos réponses sont anonymes, confidentielles, et ne quittent jamais cette page.'
      ],
      champs: ['satisfaction'],
      radios: [
        { nom: 'perdu', legende: 'Comment vous sentez-vous ?', options: ['Très perdu(e)', 'Perdu(e)', 'Un peu perdu(e)', 'Pas perdu(e)', 'Sorti(e)'] }
      ],
      boutons: [{ role: 'valider', texte: 'Envoyer mon avis' }, { role: 'autre', texte: 'Passer' }]
    },
    {
      id: 'niveau',
      slugs: ['niveau-suivant', 'bravo', 'nouveau-niveau'],
      titres: ['Niveau 2 débloqué !', 'Bravo, vous progressez !', 'Nouveau niveau'],
      chapeaux: [
        'Vous avez terminé le niveau 1. Le niveau 2 commence là où le niveau 1 commençait.',
        'Félicitations ! Le niveau suivant est en tout point identique au précédent, sauf qu’il vient après.'
      ],
      boutons: [{ role: 'valider', texte: 'Commencer le niveau suivant' }, { role: 'autre', texte: 'Rejouer le niveau précédent' }]
    }
  ],

  /* Fausse progression (jamais de barre, seulement des mots). */
  progres: [
    'Niveau {n} atteint !',
    'Presque sorti(e) !',
    'Plus que {n} étapes avant la sortie.',
    'Étape {n1} sur {n}.',
    'Félicitations, vous avez terminé l’inscription. Commençons l’inscription.',
    'Profil complété à 100 %. Il ne reste que 12 % à compléter.',
    'Vous êtes à deux pas de la sortie. Lesquels, nous l’ignorons.',
    'Nouveau record personnel : {pas} pages !'
  ],

  /* Échos : les saisies du visiteur, ressorties plus tard. */
  echos: [
    { cles: ['prenom'], texte: 'Bonjour {prenom} ! Ce prénom est déjà utilisé par un autre {prenom}. Nous l’avons gardé quand même.' },
    { cles: ['motImaginaire'], texte: 'Pour votre sécurité, votre mot de passe imaginaire « {motImaginaire} » a expiré. Il était pourtant très imaginaire.' },
    { cles: ['animal'], texte: 'Votre {animal} vous salue. Il s’est perdu, lui aussi.' },
    { cles: ['ville'], texte: 'Vous venez de {ville} ? Le labyrinthe y a une succursale.' },
    { cles: ['pseudo'], texte: '{pseudo}, votre compte a bien été créé. Pour l’activer, créez votre compte.' },
    { cles: ['couleur'], texte: 'Nous avons repeint un mur en {couleur} pour vous. Il est derrière vous.' },
    { cles: ['age'], texte: 'Le capitaine a désormais {age} ans. Il vous remercie.' },
    { cles: ['motif'], texte: 'Votre demande « {motif} » a été transmise au service compétent, c’est-à-dire vous.' },
    { cles: ['pseudoConnexion'], texte: 'Re-bonjour, {pseudoConnexion}. Nous ne vous avions pas reconnu(e).' },
    { cles: ['questionSecrete'], texte: 'Réponse secrète enregistrée : « {questionSecrete} ». Elle n’est plus vraiment secrète.' },
    { cles: ['yaourt'], texte: 'Rappel : votre yaourt expire le {yaourt}. Le labyrinthe, jamais.' },
    { cles: ['titulaire'], texte: 'Le paiement de {titulaire} a été refusé : la carte a fondu.' }
  ],

  /* Après un retour arrière : la page « déjà vue ». */
  dejaVu: [
    'Content de vous revoir sur cette page !',
    'Vous êtes déjà passé(e) par ici. La page aussi.',
    'Retour à l’étape précédente effectué avec succès.',
    'Comme vous l’avez demandé, voici l’étape précédente. Elle a un peu changé.'
  ],

  /* Après un rechargement. */
  reprises: [
    'Nous avons restauré votre session. Enfin, presque.',
    'Page actualisée. Le labyrinthe aussi.',
    'Rebonjour ! Reprenons là où vous n’en étiez pas.'
  ],

  /* Conditions générales (à lire jusqu'au bout, évidemment). */
  cgu: [
    'Article 1. Le labyrinthe est fourni « tel quel », c’est-à-dire tel qu’il est, ce qui est déjà beaucoup.',
    'Article 2. L’utilisateur reconnaît qu’un couloir peut en cacher un autre, et que cet autre peut cacher le premier.',
    'Article 3. Aucune donnée n’est collectée, transmise, vendue ou même regardée de travers. Ce que vous saisissez reste dans cet onglet, et disparaît avec lui.',
    'Article 4. Le Minotaure n’est pas un employé du L@b-yrinthe. Toute ressemblance avec un taureau existant serait fortuite.',
    'Article 5. La sortie, si elle existe, n’est pas couverte par la garantie.',
    'Article 6. Les présentes conditions peuvent être modifiées à tout moment, y compris pendant que vous les lisez.',
    'Article 7. En lisant cet article, vous acceptez l’article 7.',
    'Article 8. Il n’y a pas d’article 8.',
    'Article 9. Merci d’avoir tout lu. Personne ne le fait jamais. Vous pouvez continuer.'
  ]
};

/* Normalise un texte pour comparer deux recopies (casse, espaces, apostrophes). */
function normaliser(t) {
  return String(t || '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
}
