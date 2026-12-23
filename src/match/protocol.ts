import type { Arrival, Protocol } from '@micoli/p2p-game'
import type { MatchAction, MatchState, Snapshot } from './types.ts'

export interface GameProtocol extends Protocol {
  arrival: Arrival
  snapshot: Snapshot
  input: null
  action: MatchAction
  save: MatchState
}
