import type { MapId } from '../content/maps/types.ts'
import type { DecreeSymbol } from '../content/ruleset.ts'

export type Phase = 'capitals' | 'reinforce' | 'assault' | 'advance' | 'ended'

export type Ending = 'survivor' | 'domination' | 'score'

export type GameEvent =
  | { type: 'reveal'; capitals: number[]; order: number[] }
  | { type: 'turn'; player: number; round: number; reinforcements: number }
  | { type: 'trade'; player: number; symbols: DecreeSymbol[]; armies: number }
  | { type: 'reinforce'; player: number; placements: Record<number, number> }
  | {
      type: 'assault'
      player: number
      defender: number
      from: number
      to: number
      attack: number[]
      defense: number[]
      rolls: number
      attackerLosses: number
      defenderLosses: number
      conquered: boolean
      capital: boolean
    }
  | { type: 'advance'; player: number; from: number; to: number; count: number }
  | { type: 'transfer'; player: number; from: number; to: number; count: number }
  | { type: 'eliminated'; player: number; by: number }
  // The player holds enough capitals to win, if they still do when their next turn starts.
  | { type: 'claim'; player: number }
  | { type: 'draw'; round: number; chance: number; stopped: boolean }
  | { type: 'end'; ending: Ending; winners: number[] }

export type LoggedEvent = GameEvent & { id: number }

export interface Capture {
  round: number
  player: number
  defender: number
}

export interface GameState {
  rng: number
  // Missing from the games saved before there was a choice.
  map?: MapId
  phase: Phase
  // Territory id to player, and to its number of armies.
  owner: number[]
  armies: number[]
  // Player to the territory of their capital, null until chosen.
  capitals: (number | null)[]
  alive: boolean[]
  decrees: DecreeSymbol[][]
  // Who last attacked each player, for grudges.
  aggressors: (number | null)[]
  order: number[]
  turn: number
  round: number
  maxRounds: number
  // Reinforcements left to place.
  reserve: number
  advance: { from: number; to: number; min: number; max: number } | null
  conquered: boolean
  // Set when an elimination interrupts the assaults with a forced trade.
  interrupted: boolean
  scores: number[][]
  // Every conquest of the game; missing from those saved by an older version.
  captures?: Capture[]
  ending: Ending | null
  winners: number[]
  events: LoggedEvent[]
  eventId: number
}

export type GameAction =
  | { type: 'capital'; territory: number }
  | { type: 'trade'; symbols: DecreeSymbol[] }
  | { type: 'reinforce'; placements: Record<number, number> }
  | { type: 'assault'; from: number; to: number; total: boolean }
  | { type: 'advance'; count: number }
  | { type: 'transfer'; from: number; to: number; count: number }
  | { type: 'end' }

// What one player may know: everything but the dice to come and the others' secrets.
export interface GameView extends Omit<GameState, 'rng' | 'decrees'> {
  self: number | null
  hand: DecreeSymbol[]
  handSizes: number[]
  // Players who have chosen their capital, while the choices are secret.
  chosen: boolean[]
}
