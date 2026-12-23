# Hôte autoritaire en pair-à-pair, avec migration vers un Successeur

Il n'y a pas de serveur de jeu : l'appareil de l'Hôte applique les règles, lance les dés et envoie à chaque Invité un état filtré, via `@micoli/p2p-game`. L'état complet est aussi répliqué chez un Successeur, qui reprend la partie si l'Hôte disparaît. Nous acceptons que l'Hôte puisse tricher et que le Successeur ait accès aux Décrets de tous, car presque tout l'état est public et l'hébergement reste statique et gratuit.

## Alternatives écartées

- Serveur dédié : autorité neutre, mais coût d'hébergement et d'exploitation.
- Dés vérifiables entre pairs (engagement puis révélation) : empêche l'Hôte de truquer les lancers, mais ajoute des échanges à chaque Assaut et bloque dès qu'un pair se tait.
- Sauvegarde locale de l'Hôte sans migration (choix de hexarchy, dont le brouillard de guerre serait dévoilé au Successeur) : la partie s'arrête tant que l'Hôte n'est pas revenu.

## Conséquences

- L'état envoyé à un Invité ordinaire ne contient ni les Décrets adverses ni la Seed (donc ni les prochains dés, ni les prochains Décrets) ; un choix de Capitale reste secret jusqu'à la révélation.
