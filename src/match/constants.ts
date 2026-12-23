export const EMOTES = ['bravo', 'ouch', 'thanks', 'grr', 'haha', 'truce'] as const
export type Emote = (typeof EMOTES)[number]

export const TURN_SECONDS = [30, 60, 90, 120, null] as const
export const MAX_ROUNDS = [null, 6, 8, 10, 12, 15] as const

export const MAX_SEATS = 12
export const NAME_LENGTH = 16
export const CHAT_LENGTH = 200
export const CHAT_KEPT = 50
export const SIGNALS_KEPT = 8

// A player away for longer has their turns played by a bot, and loses their seat in the lobby.
export const AWAY_SECONDS = 15
export const IDLE_TURNS = 2

export const ASSAULT_SECONDS = 1.5
export const TOTAL_ASSAULT_SECONDS = 3
export const BOT_STEP_SECONDS = 0.8
export const FAST_BOT_STEP_SECONDS = 0.3
// How much faster the dice settle when the bots are sped up.
export const FAST_DICE = 0.4

export const BOT_NAMES = ['Ambroise', 'Zélie', 'Octave', 'Suzon', 'Firmin', 'Colette', 'Anatole', 'Ninon'] as const
