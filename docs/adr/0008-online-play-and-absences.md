# Un Joueur Absent est remplacé, jamais attendu

Sur téléphone, on perd le réseau ou on change d'application. La partie ne doit ni s'arrêter ni exclure quelqu'un pour cela. L'hébergement lui-même est décrit dans [ADR 0001](0001-host-authority-with-migration.md).

## Règles

- On rejoint un Lobby par un code de 5 caractères, un lien ou un QR code. La partie commence quand au moins deux places sont prises et que tous les Invités sont prêts.
- Dans le Lobby, un humain qui arrive prend la place d'un Bot si la table est pleine.
- **Absent** : déconnecté depuis 15 s, ou inactif deux Tours de suite. Un Bot normal joue ses Tours. Il reprend la main à son retour ou dès qu'il touche l'écran.
- **Spectateur** : qui arrive en cours de partie regarde, puis joue la suivante. 12 personnes au maximum, Joueurs compris.
- **Migration** : si l'Hôte reste injoignable, le Successeur reprend la partie. Un Hôte revenu en moins de 20 s reprend l'hébergement ; plus tard, il cherche d'abord si quelqu'un d'autre héberge.
- Échanges : chat texte, six émotes et ping sur un Territoire. Pas de voix ni d'alliance formelle : ce qui se promet n'engage à rien.
- Le solo fonctionne hors ligne et reprend là où il s'est arrêté.
- Aucune donnée personnelle dans les rapports d'erreur.
