<p align="center">
  <img src="assets/logo.svg" alt="Logo du L@b-yrinthe : un petit labyrinthe vu d'en haut" width="96" height="96">
</p>

<h1 align="center">L@b-yrinthe</h1>

<p align="center"><em>Un labyrinthe dont les murs sont des formulaires.</em></p>

<p align="center">
  <a href="https://VOTRE-PSEUDO.github.io/lab-yrinthe/"><strong>→ Entrer dans le labyrinthe</strong></a>
</p>

---

## L'idée

Vous arrivez devant une porte de labyrinthe. Vous entrez. On vous propose de choisir une expérience, de créer un compte, de compléter votre profil, de régler vos préférences, de choisir une formule, de payer zéro euro en carrés de chocolat, de contacter le service client, de donner votre avis…

Chaque page est une interface parfaitement ordinaire. Chaque page a une consigne parfaitement claire. Et pourtant, vous ne sortez pas.

> *Durée estimée du parcours : entre trois minutes et toujours.*

## Comment jouer

1. Entrez.
2. Suivez les consignes.
3. Gardez votre calme.

Il paraît que le labyrinthe a des humeurs. Il paraît aussi qu'il y a une sortie. Les deux rumeurs ne sont pas également fondées.

## Ce que le labyrinthe ne fait pas

- **Il n'envoie rien.** Aucun formulaire n'est transmis, aucune requête n'est faite. Ce que vous tapez reste dans l'onglet et disparaît quand vous le fermez.
- **Il ne vous suit pas.** Pas de cookie, pas de traceur, pas de police ou de script venus d'ailleurs.
- **Il ne vous demande rien de réel.** Les mots de passe sont imaginaires, les cartes sont en chocolat, et les yaourts n'existent pas.
- **Il ne vous retient pas.** Fermez l'onglet, et vous êtes dehors. C'est d'ailleurs une excellente stratégie.

## Sous le capot

Le site est entièrement statique, publié avec GitHub Pages. Il n'a qu'une seule vraie page : toutes les autres sont fabriquées au fil de vos pas.

```
.
├── index.html            la seule vraie page
├── 404.html              sa copie exacte (pour les adresses inventées)
├── assets/
│   ├── catalogue.js      tout ce que le labyrinthe sait dire
│   ├── lab.js            le moteur
│   ├── style.css         la lumière
│   ├── logo.svg          le plan (lui, il a une solution)
│   └── carte-sociale.png
├── fil-d-ariane/         …
├── robots.txt            pour les robots polis
├── sitemap.xml           le plan du site, en une ligne
├── humans.txt            pour les humains
└── .well-known/
    └── security.txt      pour les curieux bien intentionnés
```

### Enrichir le labyrinthe

Tout le contenu est dans `assets/catalogue.js`, dans une seule variable : `CATALOGUE`. Pour ajouter une consigne, ajoutez un objet à la liste `consignes` :

```js
{ id: 'dernier', genre: 'docile', requiert: ['deuxBoutons'],
  texte: 'Cliquez sur le dernier bouton.',
  verifier: a => a.index === a.total - 1 }
```

De la même façon, on peut ajouter des champs, des chapitres au parcours, des échos ou de fausses progressions. Les commentaires du fichier expliquent chaque liste.

### Le modifier

Après chaque modification de `index.html`, recopiez-le sur `404.html`. Les deux fichiers doivent rester identiques.

```bash
cp index.html 404.html          # Git Bash, macOS, Linux
Copy-Item index.html 404.html   # PowerShell
```

### Le tester en local

Double-cliquez sur `index.html`. Le labyrinthe fonctionne, même si l'adresse dans la barre du navigateur ne change pas. Pour tout voir comme en ligne, utilisez un petit serveur local, par exemple `python -m http.server` dans ce dossier, puis ouvrez <http://localhost:8000>.

## Pour les curieux

Ce site se lit à plusieurs niveaux. Le visiteur se promène. Le lecteur attentif remarque des choses. Celui qui ouvre la source en remarque d'autres, et celui qui lit l'historique de ce dépôt en remarque encore d'autres. Les robots ont leur propre fichier. Et si vous cherchez une faille, vous trouverez un mur, très poli.

Aucune énigme n'est obligatoire. Aucune n'est impossible.

## Sécurité

Le labyrinthe ne contient aucun secret, mais si vous pensez avoir trouvé un vrai problème, le contact est dans [`.well-known/security.txt`](.well-known/security.txt).

---

<p align="center"><sub>Conçu par un mathématicien facétieux. Aucun Minotaure n'a été réveillé pendant la fabrication de ce site.</sub></p>
