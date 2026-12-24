# Sovereign : spécification v1

Jeu de conquête territoriale au tour par tour, de 2 à 6 Joueurs (humains et Bots), dans le navigateur, en ligne ou en solo. Les termes sont définis dans [GLOSSARY.md](../GLOSSARY.md), les règles détaillées et leurs raisons dans les [ADR](adr/README.md), qui font foi.

Les valeurs marquées ⚙ sont des points de départ, à régler par simulation entre Bots.

## Identité

- Nom, Carte et textes originaux. Aucune mention de Risk dans l'interface. Dépôt public, licence MIT.
- Chacun pour soi, sans équipes ni factions. Couleur et Emblème sont purement visuels.

## Partie

- Durée visée : 20 à 30 minutes à 4 Joueurs.
- **Manches** : 12 au maximum de 2 à 4 Joueurs, 10 à 5, 8 à 6. Réglable par l'Hôte.
- **Chrono** : 60 s par Tour, réglable par l'Hôte, en pause pendant l'animation des dés. À zéro, les Renforts restants sont posés automatiquement et le Tour se termine.

### Mise en place

1. Répartition aléatoire et équitable des Territoires et des armées.
2. Chaque Joueur choisit sa Capitale parmi ses Territoires, en secret et en même temps, en 20 s. Sans choix, elle est tirée au sort.
3. Révélation des Capitales, puis tirage de l'ordre de jeu. Des armées de compensation ⚙ corrigent l'avantage de position : à 2, elles vont au second ; à 3 et plus, aux premiers, car personne ne répond au dernier Tour.

### Tour

1. **Renforts** : Territoires ÷ 3 arrondi à l'inférieur, minimum 3, plus les bonus de Région, plus 1 si le Joueur tient sa propre Capitale. Échange éventuel de Décrets.
2. **Assauts** : autant que voulu.
3. **Transfert** : un seul, entre deux Territoires reliés par une chaîne de Territoires du Joueur.
4. Pioche d'un Décret si au moins un Territoire a été conquis pendant le Tour.

### Assaut

- L'attaquant lance jusqu'à 3 dés, le défenseur jusqu'à 2 ; l'égalité profite au défenseur. Au moins 1 armée reste sur le Territoire attaquant.
- Le défenseur n'a rien à valider.
- **Assaut** : un lancer. **Assaut total** : jusqu'à la conquête ou l'épuisement. La probabilité de conquête est affichée avant l'engagement.
- Après une conquête, le Joueur choisit combien d'armées avancent, au minimum le nombre de dés du dernier lancer.

### Décrets

- Trois symboles (Port, Forge, Phare), tirés au sort à chaque gain. Combinaisons : trois identiques (4, 6 ou 8 armées selon le symbole) ou trois différents (10 armées) ⚙. Pas de joker.
- Échange obligatoire à partir de 5 Décrets en main au début du Tour.
- L'auteur d'une élimination prend les Décrets de l'éliminé ; s'il en a alors 5 ou plus, il les échange aussitôt.

### Fin de partie

- **Domination** : un Joueur est seul en jeu, ou tient assez de Capitales de départ au début de son Tour. Les conquérir ne suffit donc pas : les autres ont un tour de table pour réagir, après une annonce publique. Sans ce délai, les simulations finissaient dès la première Manche à 3 Joueurs.

  | Joueurs au départ | 2 | 3 | 4 | 5 | 6 |
  | --- | --- | --- | --- | --- | --- |
  | Capitales à tenir | 2 | 3 | 3 | 3 | 4 |

- **Fin incertaine** : à la fin de l'avant-avant-dernière Manche possible, la partie s'arrête avec 1 chance sur 3, puis 1 sur 2 à la suivante, puis à coup sûr. Avec 12 Manches, elle finit donc à la 10e, 11e ou 12e.
- **Score** : 1 point par Territoire, le bonus de chaque Région tenue, 3 points par Capitale tenue. Égalité départagée par les Capitales, puis les armées, sinon victoire partagée.
- **Élimination** : un Joueur sans Territoire devient Spectateur. Perdre sa Capitale n'élimine pas.

## Carte

- Quatre Cartes au choix de l'Hôte : l'Archipel et la Couronne, fictives, l'Europe et le Monde, réelles et simplifiées. 30 Territoires et 6 Régions chacune, 7 pour l'Europe, dessinés à la main et décrits en données ([ADR 0007](adr/0007-maps-as-data.md)).
- Chaque Carte est validée par test : graphe connexe, voisinages symétriques, chaque Territoire dans une seule Région.

## Interface

- **Écran de référence** : iPhone SE3, 375 × 667 pt, portrait, à une main. Le paysage sur téléphone est supporté sans être optimisé. Cibles d'au moins 44 pt.
- **Téléphone** : bandeau des Joueurs en haut, plateau plein écran, panneau d'action en bas ; Décrets, chat et Score en tiroir.
- **Tablette et desktop** : plateau au centre, Joueurs et Score en colonne, Décrets toujours visibles, raccourcis clavier sur desktop.
- **Geste** : toucher son Territoire, puis une cible mise en évidence ; le panneau montre forces, probabilité et actions. Renforts par toucher (+1) ou appui long (tout), annulables jusqu'à la validation. Le glisser est réservé à la caméra. La souris suit la même grammaire.
- **Caméra** : légère plongée, Carte entière visible, zoom et glissement, sans rotation. Sélectionner un Territoire le cadre avec ses voisins.
- **Animations** : au plus 1,5 s par Assaut et 3 s par Assaut total.
- **Armées** : un pion par Territoire, de taille croissante (1-4, 5-9, 10+), toujours accompagné du nombre. Chaque Joueur se distingue par une couleur et un Emblème.
- Aide interactive courte au premier lancement. Courbe des Territoires et des conquêtes dans le panneau Score, courbe du Score à l'écran de fin.

## Direction artistique

- **Jouet laqué années 70**, retenu le 2026-12-23 après un prototype comparé à une variante sérigraphiée (commit `d8894bf`, dossier `prototype/`).
- **Plateau** : mer jaune unie, îles en contreplaqué, plaques émaillées à la couleur du Joueur, routes maritimes en pointillés de pions blancs, vraies ombres portées.
- **Pions** : bois tourné, érable sur plaque foncée, noyer sur plaque claire. La Capitale est un socle en laiton sous le pion. Le nombre d'armées est imprimé à plat sur la plaque.
- **Joueurs** : rouge, bleu, ivoire, vert, noir, rose. Le même Emblème sert au plateau et à l'interface.
- **Sélection** : la plaque choisie se soulève, les cibles sont cerclées de blanc (de noir sur une plaque claire), le reste se ternit.
- **Interface** : bandeau rouge à jetons ronds, panneau blanc, gros boutons laqués. Titres en Bowlby One, texte en Barlow Semi Condensed.
- **Bandeau de combat**, repris de la variante sérigraphiée et laqué : deux plaques émaillées dans un cadre de bois, aux couleurs de l'attaquant et du défenseur, partagées selon la probabilité de conquête (part de l'attaquant bornée entre 36 % et 68 % pour rester lisible), avec le pourcentage en très gros. Les dés tombent sur le plateau : au-dessus du bandeau sur téléphone, à côté sur grand écran.
- Proscrits : néon violet sur fond sombre, verre dépoli, parchemin médiéval, crème et terracotta, HUD holographique.

## Bots

- Mêmes règles et mêmes informations qu'un humain. Heuristiques et calcul exact des probabilités.
- Trois difficultés (facile, normal, difficile) et trois Tempéraments (expansif, prudent, rancunier).
- Un Tour dure environ 5 s, accélérable par l'Hôte.

## Équilibrage

Mesuré par `npm run balance` : 600 parties entre Bots normaux par nombre de Joueurs, le 2026-12-23, sur l'Archipel.

| Joueurs | Victoires selon l'ordre de jeu | Manches | Domination / Score |
| --- | --- | --- | --- |
| 2 | 45, 56 % | 5,9 | 94 / 5 % |
| 3 | 36, 32, 32 % | 9,5 | 51 / 46 % |
| 4 | 23, 25, 29, 23 % | 9,3 | 55 / 45 % |
| 5 | 21, 20, 19, 19, 22 % | 7,8 | 55 / 45 % |
| 6 | 16, 16, 14, 16, 16, 22 % | 6,9 | 14 / 86 % |

Seul contre trois Bots normaux (part équitable : 25 %), un Bot facile gagne 11 % des parties, un normal 24 % et un difficile 30 %. Limite : l'écart entre normal et difficile reste modeste, et l'équilibre entre humains n'a pas été mesuré.

Les trois autres Cartes, mesurées le 2026-12-24 sur 200 à 300 parties par nombre de Joueurs, durent autant à 0,5 Manche près.

## Multijoueur

- Création, code, lien ou QR d'invitation, puis Lobby réglé par l'Hôte, comme dans hexarchy.
- **Absent** : un Joueur déconnecté depuis 15 s, ou inactif deux Tours de suite, voit ses Tours joués par un Bot normal ; il reprend la main à son retour ou dès qu'il touche l'écran.
- **Migration** : le Successeur reprend la partie si l'Hôte reste injoignable. L'Hôte garde aussi une sauvegarde locale : revenu en moins de 20 s, il reprend l'hébergement ; plus tard, il cherche d'abord si quelqu'un d'autre héberge la partie.
- Emotes, ping sur un Territoire et chat texte, replié par défaut sur téléphone. Pas de voix ni d'alliances formelles.

## Architecture

- Une seule app : TypeScript, React 19, Three.js, Zustand, Vite, Biome, Vitest, Playwright, Storybook, Howler.
- `rules` : moteur pur et déterministe, `état + action → nouvel état`, dés à Seed, sans DOM, réseau ni rendu. `bots`, `content`, `net`, `render`, `ui`, `audio` et `i18n` sont séparés.
- Réseau calqué sur masquerader, avec `@micoli/p2p-game` 0.1.4 ou plus récent. Pas de Worker de simulation : le jeu est au tour par tour, et le tic de l'Hôte est fourni par la bibliothèque.
- **Assets 3D** générés par un script TypeScript vers GLB (`tools/models`), comme dans masquerader, sans Blender : six pions, Capitale, décors (voilier, phare, bouée), moins de 700 triangles par modèle. Les dés sont dessinés en CSS. Les plaques des Territoires sont extrudées au chargement depuis les contours de la Carte. Aperçu avec `@micoli/glb-viewer`.
- FR et EN, PWA avec solo hors ligne, GitHub Pages. Sentry sans données personnelles, comme masquerader.
- Tests : règles, Carte, parties complètes entre Bots en CI, parcours principal en 375 × 667 dans Playwright.

## Jalons

1. ✅ Prototype jetable de direction artistique, laqué contre sérigraphie, au format SE3.
2. ✅ Moteur de règles, Carte et simulations entre Bots.
3. ✅ Solo complet jouable.
4. ✅ Multijoueur : Lobby, migration, Absents.
5. ✅ Assets définitifs, sons synthétisés, aide et finitions.
6. ✅ PWA, tests de bout en bout, CI et GitHub Pages.

## Hors v1

Replays, musique, éditeur de Carte, équipes, tours simultanés, Décrets à pouvoirs, classement, comptes, voix.
