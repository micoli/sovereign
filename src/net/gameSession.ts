import {
  type Arrival,
  type HostGameFactory,
  type HostStart,
  PeerSession,
  type Persist,
  type SavedGame,
  type Transport,
} from '@micoli/p2p-game'
import { Match } from '../match/match.ts'
import type { GameProtocol } from '../match/protocol.ts'
import type { Controls } from '../match/types.ts'

const TICK_HZ = 10

const matches: HostGameFactory<GameProtocol, Match> = {
  create: () => new Match(),
  restore: (save) => new Match(structuredClone(save)),
}

type GameTransport = Transport<GameProtocol>

// A player's session for the whole game, switching between host and guest as the host migrates.
export class GameSession extends PeerSession<GameProtocol, Match> {
  private constructor(transport: GameTransport, arrival: Arrival, start: HostStart<GameProtocol> | null, persist?: Persist<GameProtocol>) {
    super(transport, arrival, start, { factory: matches, persist, tickHz: TICK_HZ })
  }

  static host(transport: GameTransport, arrival: Arrival, persist?: Persist<GameProtocol>) {
    return new GameSession(transport, arrival, arrival, persist)
  }

  static resume(transport: GameTransport, arrival: Arrival, { replica, selfId }: SavedGame<GameProtocol>, persist?: Persist<GameProtocol>) {
    return new GameSession(transport, arrival, { replica, selfId }, persist)
  }

  static join(transport: GameTransport, arrival: Arrival, persist?: Persist<GameProtocol>) {
    return new GameSession(transport, arrival, null, persist)
  }

  override get controls(): Controls | undefined {
    return super.controls as Controls | undefined
  }
}
