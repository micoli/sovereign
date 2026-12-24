# Direction artistique : jouet laqué des années 70

Retenue le 2026-12-23 après un prototype jouable comparé à une variante sérigraphiée (commit `d8894bf`), dont seul le bandeau de combat a été repris. Le but est un objet que l'on reconnaît, loin de l'allure commune des jeux générés.

## Règles

- **Plateau** : mer jaune unie, îles en contreplaqué, plaques émaillées à la couleur du Joueur, routes maritimes en pointillés de pions blancs, vraies ombres portées.
- **Pions** : bois tourné, érable sur plaque foncée, noyer sur plaque claire.
- **Couleurs des Joueurs** : rouge, bleu, ivoire, vert, noir, rose.
- **Interface** : bandeau rouge à jetons ronds, panneau blanc, gros boutons laqués. Titres en Bowlby One, texte en Barlow Semi Condensed.
- **Bandeau de combat** : deux plaques émaillées dans un cadre de bois, aux couleurs des deux Joueurs, partagées selon la probabilité de conquête (part de l'attaquant bornée entre 36 % et 68 % pour rester lisible), avec le pourcentage en très gros. Les dés tombent au-dessus du bandeau sur téléphone, à côté sur grand écran.
- **Modèles 3D** : générés par un script TypeScript vers GLB, sans Blender, à moins de 700 triangles chacun. Les plaques sont extrudées au chargement depuis les contours de la Carte.
- **Proscrits** : néon violet sur fond sombre, verre dépoli, parchemin médiéval, crème et terracotta, HUD holographique.
- **Identité** : nom, textes et Cartes originaux. Aucune mention de Risk dans l'interface.
