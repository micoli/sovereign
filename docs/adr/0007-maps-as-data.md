# Plusieurs Cartes, décrites en données et dessinées à la main

L'Hôte choisit la Carte dans le Lobby. Une Carte n'est qu'une description : le moteur, les Bots et le plateau n'en connaissent aucune en particulier. Les frontières réelles sont simplifiées à la main plutôt qu'importées, car des contours exacts donnent des Territoires trop petits pour un doigt.

## Règles

- Quatre Cartes : l'Archipel (par défaut) et la Couronne, fictives ; l'Europe et le Monde, réelles. Les noms propres à chaque langue sont traduits.
- 30 Territoires par Carte, pour que les armées de départ, le nombre de Manches et les seuils de Domination restent valables partout. 6 Régions, 7 pour l'Europe.
- Chaque Territoire a au moins deux voisins et appartient à une seule Région. Le graphe est connexe et les voisinages sont symétriques.
- Une route maritime est dessinée en pointillés et vaut une frontière. Sur le Monde, l'Alaska et le Kamtchatka se touchent en faisant le tour de la planète.
- Les Cartes sont plutôt verticales, pour remplir un téléphone en portrait. Le Monde fait exception.
- La Carte d'une partie est fixée à son début. Une partie enregistrée avant ce choix se joue sur l'Archipel.

| Archipel | Europe | Monde | Couronne |
| --- | --- | --- | --- |
| Haute-Brume 3 | Îles 2 | Amérique du Nord 4 | Haut-Givre 3 |
| Les Aiguilles 2 | Scandinavie 3 | Amérique du Sud 2 | Levant 3 |
| Côte d'Ambre 3 | Gaule 3 | Europe 4 | Cinabre 3 |
| Le Nombril 5 | Ibérie 1 | Afrique 3 | Basalte 3 |
| Basses-Terres 2 | Centre 4 | Asie 6 | Ponant 3 |
| Queue-de-Lion 3 | Méditerranée 3 | Océanie 1 | Turquin 3 |
| | Orient 4 | | |

## Conséquences

- La géographie est volontairement fausse par endroits : proportions étirées, pays regroupés.
- Sur un téléphone en portrait, le Monde n'occupe que la largeur : ses Territoires y sont petits tant qu'on n'a pas zoomé.
- Ajouter une Carte demande un fichier de données, son nom dans chaque langue, le passage des tests et une mesure d'équilibre (`npm run balance 600 world`).
