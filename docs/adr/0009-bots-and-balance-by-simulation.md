# Bots sans triche, équilibre mesuré par simulation

Un Bot ne voit que ce que verrait un humain à sa place et joue avec les mêmes règles ; seule la qualité de ses choix change avec la difficulté. Comme ils jouent des centaines de parties en une minute, ils servent aussi à régler les nombres du jeu.

## Règles

- Trois difficultés : facile, normal, difficile. Trois Tempéraments, tirés au sort et sans lien avec la difficulté : expansif, prudent, rancunier.
- Un Bot calcule les probabilités exactes, comme celles affichées aux humains. Aucun bonus d'armées ni dé truqué.
- Un Bot agit toutes les 0,8 s, ou 0,3 s avec « Bots rapides ». L'Hôte peut changer ce réglage pendant la partie ; il n'est proposé que s'il y a un Bot.
- Tout changement de nombre ou de Carte est mesuré avec `npm run balance [parties] [carte]` : victoires selon l'ordre de jeu, durée, façon de finir, Régions tenues.

## Conséquences

- L'équilibre est celui de parties entre Bots. Entre humains, il n'a pas été mesuré.
- L'écart entre normal et difficile reste modeste.
