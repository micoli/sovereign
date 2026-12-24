# Sovereign

*Four maps, six colours, a single crown.*

Open-source conquest game in the browser, in the family of Risk, for 2 to 6 players or against bots. No game server: the browser of the host runs the game and the others connect peer-to-peer with a code, a link or a QR code. If the host disappears, another player takes over.

**Play: https://micoli.github.io/sovereign/**

Each player founds a secret capital, then conquers territories for up to 12 rounds. Hold enough capitals at the start of your turn, or lead on points at the end. A game lasts 5 to 10 rounds on average. Choose between an archipelago, Europe, the world and a ring of islands. The rules are in [docs/SPEC.md](docs/SPEC.md), the reasons behind them in [docs/adr](docs/adr/README.md) and the vocabulary in [GLOSSARY.md](GLOSSARY.md), both in French; the game speaks French and English.

## Phones

The reference screen is the iPhone SE (375 × 667 points), and the game also plays sideways, on tablets and on desktops. It installs as an app: on an iPhone, open it in Safari, then Share > Add to Home Screen. Solo games work offline.

`npm run lan` serves the game over HTTPS on the local network; accept the self-signed certificate on the phone.

## Keyboard

`Enter` confirms, `Escape` cancels, `A` attacks once, `T` transfers, `E` ends the turn, `X` trades decrees. `D` decrees, `S` scores, `C` chat, `M` menu, `H` help.

## Development

Requires Node.js 24 or later.

```bash
npm ci
```

```bash
npm run dev
```

| Command | |
| --- | --- |
| `npm test` | Rules, bots, matches and sessions |
| `npm run test:e2e` | Playwright on the production build |
| `ONLINE=1 npm run test:e2e` | Also plays between two browsers through the public brokers |
| `npm run balance` | Hundreds of games between bots, with their length and fairness; `npm run balance 300 world` for another map |
| `npm run models` | Rebuilds the 3D models from [tools/models/models.ts](tools/models/models.ts) into `public/models` |
| `npm run glb-viewer` | Shows them, on port 5191 |
| `npm run icons` | Rebuilds the icons of the app |
| `npm run storybook` | Screens and parts on their own, on port 6006 |

Every push to `main` is tested, then published on GitHub Pages. Errors are reported to Sentry only when the repository variable `VITE_SENTRY_DSN` is set, stripped of game codes and seat tokens.

## Code

- `src/content`: maps, numbers of the rules, pawns, colours
- `src/rules`: pure and deterministic engine, `applyAction(state, player, action)`
- `src/bots`: players that only see what a player sees
- `src/match`: lobby, clock, absences and chat around the engine
- `src/net`: sessions over [p2p-game](https://github.com/micoli/p2p-game)
- `src/render`: the board, in Three.js
- `src/ui`: React screens

## Licence

[MIT](LICENSE)
