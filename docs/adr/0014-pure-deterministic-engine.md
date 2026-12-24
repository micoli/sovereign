# Un moteur de règles pur et déterministe

Les règles tiennent dans une fonction `état + action → nouvel état`, sans DOM, réseau, horloge ni rendu. La même sert à l'Hôte, au Successeur, aux Bots, aux tests et aux simulations.

## Règles

- Le hasard vient d'une Seed rangée dans l'état : mêmes Seed et mêmes actions donnent la même partie.
- Une action interdite est refusée sans rien modifier. L'Hôte valide tout ce que les Invités envoient.
- Un Joueur ne reçoit qu'une vue filtrée : ni Décrets adverses, ni Capitales non révélées, ni Seed.
- Les nombres du jeu sont réunis dans `src/content/ruleset.ts`, séparés du code qui les applique.
- Un champ ajouté à l'état est facultatif, avec une valeur par défaut : une partie en cours doit survivre à une mise à jour.
- `rules`, `bots`, `match`, `content`, `net`, `render`, `ui`, `audio` et `i18n` sont séparés. Pas de Worker : le jeu est au tour par tour.
