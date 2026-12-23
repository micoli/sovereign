import type { GameState, GameView } from './types.ts'

export const viewFor = (state: GameState, self: number | null): GameView => {
  const { rng: _rng, decrees, ...open } = state
  const secret = state.phase === 'capitals'
  return {
    ...open,
    self,
    hand: self === null ? [] : decrees[self],
    handSizes: decrees.map((hand) => hand.length),
    chosen: state.capitals.map((capital) => capital !== null),
    capitals: secret ? state.capitals.map((capital, player) => (player === self ? capital : null)) : state.capitals,
    order: secret ? [] : state.order,
  }
}
