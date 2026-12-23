export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6

export const CAPITAL_SECONDS = 20
export const CAPITAL_POINTS = 3
export const MIN_REINFORCEMENTS = 3
export const TERRITORIES_PER_REINFORCEMENT = 3
export const OWN_CAPITAL_REINFORCEMENT = 1

export const ATTACK_DICE = 3
export const DEFENSE_DICE = 2

export const FORCED_TRADE_HAND = 5
export const SYMBOLS = ['port', 'forge', 'lighthouse'] as const
export type DecreeSymbol = (typeof SYMBOLS)[number]
export const TRADE_VALUES: Record<DecreeSymbol | 'mixed', number> = { port: 4, forge: 6, lighthouse: 8, mixed: 10 }

// Indexed by the number of players at the start.
export const ROUNDS: Record<number, number> = { 2: 12, 3: 12, 4: 12, 5: 10, 6: 8 }
export const STARTING_ARMIES: Record<number, number> = { 2: 38, 3: 28, 4: 22, 5: 18, 6: 15 }
// Extra armies by seat in the turn order: the last players act on a board already shaped by the others.
export const COMPENSATION: Record<number, readonly number[]> = {
  2: [0, 3],
  3: [0, 2, 3],
  4: [0, 1, 2, 3],
  5: [0, 1, 2, 3, 3],
  6: [0, 1, 1, 2, 3, 3],
}

// Chances that the game stops after each of the last possible rounds.
export const ENDING_CHANCES = [1 / 3, 1 / 2, 1]
