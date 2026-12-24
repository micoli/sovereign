# Décisions

Règles du jeu, de l'interface et de l'architecture, avec leurs raisons. En cas d'écart avec la [spécification](../SPEC.md), l'ADR fait foi.

## Jeu

- [0002](0002-setup-and-secret-capitals.md) : Mise en place équitable et Capitales choisies en secret
- [0003](0003-turn-reinforcements-and-clock.md) : Un Tour en trois temps, borné par un Chrono
- [0004](0004-assaults-and-advance.md) : Assaut aux dés, sans validation du défenseur
- [0005](0005-decrees.md) : Décrets à valeur fixe, sans joker
- [0006](0006-end-of-game.md) : Domination par les Capitales, sinon Score à une Manche incertaine
- [0007](0007-maps-as-data.md) : Plusieurs Cartes, décrites en données et dessinées à la main
- [0009](0009-bots-and-balance-by-simulation.md) : Bots sans triche, équilibre mesuré par simulation

## Interface

- [0010](0010-phone-first-layout.md) : L'interface est conçue pour l'iPhone SE3, puis agrandie
- [0011](0011-gestures-and-camera.md) : Toucher pour jouer, glisser pour regarder
- [0012](0012-readable-board.md) : Le nombre d'armées fait foi, le pion illustre
- [0013](0013-lacquered-toy-art-direction.md) : Direction artistique : jouet laqué des années 70

## Réseau et architecture

- [0001](0001-host-authority-with-migration.md) : Hôte autoritaire en pair-à-pair, avec migration vers un Successeur
- [0008](0008-online-play-and-absences.md) : Un Joueur Absent est remplacé, jamais attendu
- [0014](0014-pure-deterministic-engine.md) : Un moteur de règles pur et déterministe
