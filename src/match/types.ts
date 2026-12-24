import type { Difficulty, Temper } from '../bots/profile.ts'
import type { MapId } from '../content/maps/types.ts'
import type { GameAction, GameState, GameView } from '../rules/types.ts'
import type { Emote } from './constants.ts'

export interface Settings {
  // Missing from the lobbies saved before there was a choice.
  map?: MapId
  // Null follows the number of players.
  maxRounds: number | null
  // Null plays without a clock.
  turnSeconds: number | null
  fastBots: boolean
}

export interface Seat {
  id: string
  name: string
  // Null for a spectator; it also gives the shape of the pawns.
  color: number | null
  // Null for a human.
  bot: { difficulty: Difficulty; temper: Temper } | null
  ready: boolean
  connected: boolean
  // Seconds since the connection was lost.
  awayFor: number
  idleTurns: number
}

export interface SeatView {
  id: string
  name: string
  color: number | null
  bot: Seat['bot']
  ready: boolean
  connected: boolean
  // A human whose turns are played by a bot for now.
  absent: boolean
}

export interface ChatLine {
  id: number
  from: string
  text: string
}

export type Signal = { id: number; from: string } & ({ kind: 'emote'; emote: Emote } | { kind: 'ping'; territory: number })

export interface MatchState {
  host: string
  settings: Settings
  seats: Seat[]
  // Player of the game to seat; empty in the lobby.
  players: string[]
  game: GameState | null
  paused: boolean
  // Seconds left to the current player, or to everyone for the capitals.
  remaining: number
  // Seconds the clock stands still while the dice roll on every screen.
  hold: number
  // Seconds before the next move of a bot.
  pause: number
  launched: number
  // Whether the current player did something this turn.
  acted: boolean
  chat: ChatLine[]
  signals: Signal[]
  counter: number
}

export interface Snapshot {
  selfId: string
  host: string
  settings: Settings
  seats: SeatView[]
  players: string[]
  view: GameView | null
  paused: boolean
  clock: number | null
  chat: ChatLine[]
  signals: Signal[]
}

export type MatchAction =
  | { kind: 'game'; action: GameAction }
  | { kind: 'ready'; ready: boolean }
  | { kind: 'rename'; name: string }
  | { kind: 'color'; color: number }
  | { kind: 'chat'; text: string }
  | { kind: 'emote'; emote: Emote }
  | { kind: 'ping'; territory: number }
  // Any touch: an idle player takes their turns back.
  | { kind: 'active' }

export interface Controls {
  start: () => void
  backToLobby: () => void
  addBot: (difficulty: Difficulty) => void
  setBot: (id: string, bot: NonNullable<Seat['bot']>) => void
  removeSeat: (id: string) => void
  configure: (changes: Partial<Settings>) => void
  pause: (paused: boolean) => void
}
