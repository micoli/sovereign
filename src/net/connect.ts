import { createTrysteroTransport, LocalHub, loadSavedGame, type Persist, type SavedGame, type Transport } from '@micoli/p2p-game'
import type { GameProtocol } from '../match/protocol.ts'
import { generateCode } from './codes.ts'
import { aheadOfSuccessor, behindSuccessor } from './epoch.ts'
import { GameSession } from './gameSession.ts'
import { rememberSeat, tokenFor } from './seat.ts'
import { forgetActive, lastHosted, rememberActive, rememberHosted, savedGames } from './storage.ts'

const APP_ID = 'micoli-sovereign'
export const SOLO = 'solo'

// Until the guests replace a missing host, its return wins; later, their game has moved on without it.
const FRESH_MS = 20_000
const PROBE_MS = 8_000

export interface Connection {
  session: GameSession
  // Null when playing alone, without any network.
  code: string | null
  token: string
}

// Only a game in progress is worth coming back to.
export const keeping = (code: string): Persist<GameProtocol> => {
  let kept = false
  return (replica, selfId) => {
    const { game } = replica.game
    if (!game) {
      // Back in the lobby: the game given up must not return. One saved before this session is left alone.
      if (kept) void savedGames.clear(code)
      kept = false
      return
    }
    kept = true
    // A guest promoted to host comes back as one.
    rememberActive({ code, hosting: true })
    if (code !== SOLO) rememberHosted(code)
    if (game.phase === 'ended') return void savedGames.clear(code)
    void savedGames.save(code, { replica, selfId, savedAt: Date.now() })
  }
}

// A host replaced by its successor becomes a guest, whose own copy of the game is outdated.
export const watchDemotion = (code: string, session: Pick<GameSession, 'hosting' | 'subscribe'>) => {
  let { hosting } = session
  session.subscribe(() => {
    if (session.hosting === hosting) return
    hosting = session.hosting
    if (hosting) return
    rememberActive({ code, hosting: false })
    void savedGames.clear(code)
  })
}

const transportFor = (code: string): Transport<GameProtocol> =>
  code === SOLO ? new LocalHub<GameProtocol>().connect(SOLO) : createTrysteroTransport<GameProtocol>(APP_ID, code)

const connectionTo = (code: string, token: string, session: GameSession): Connection => {
  if (code === SOLO) return { session, code: null, token }
  rememberSeat({ code, token })
  watchDemotion(code, session)
  return { session, code, token }
}

const hostOn = (code: string, name: string) => {
  const token = tokenFor(code)
  // Nothing to come back to until the game starts.
  forgetActive()
  return connectionTo(code, token, GameSession.host(transportFor(code), { name, token }, keeping(code)))
}

const SOLO_BOTS = 3

export const playSolo = (name: string) => {
  const connection = hostOn(SOLO, name)
  const controls = connection.session.controls!
  controls.configure({ turnSeconds: null })
  for (let i = 0; i < SOLO_BOTS; i++) controls.addBot('normal')
  return connection
}
export const hostGame = (name: string) => hostOn(generateCode(), name)

export const joinGame = (code: string, name: string, preferred: string | null = null) => {
  const token = tokenFor(code, preferred)
  rememberActive({ code, hosting: false })
  return connectionTo(code, token, GameSession.join(transportFor(code), { name, token }, keeping(code)))
}

export interface Resumable {
  code: string
  saved: SavedGame<GameProtocol>
}

const seatIn = ({ replica, selfId }: SavedGame<GameProtocol>) => replica.seats.find(([, { id }]) => id === selfId)

const resumeAsHost = ({ code, saved }: Resumable) => {
  const seat = seatIn(saved)
  const token = tokenFor(code, seat?.[0])
  rememberActive({ code, hosting: true })
  return connectionTo(code, token, GameSession.resume(transportFor(code), { name: seat?.[1].name ?? '', token }, saved, keeping(code)))
}

// Comes back to a game this device was hosting, unless somebody else hosts it by now.
export const resumeGame = (game: Resumable, connectTo: (connection: Connection) => void, isWanted: (connection: Connection) => boolean) => {
  const { code, saved } = game
  if (code === SOLO) return connectTo(resumeAsHost(game))
  if (Date.now() - saved.savedAt < FRESH_MS) {
    return connectTo(resumeAsHost({ code, saved: aheadOfSuccessor(saved) }))
  }
  const seat = seatIn(saved)
  const probe = joinGame(code, seat?.[1].name ?? '', seat?.[0])
  rememberActive({ code, hosting: true })
  const giveUp = setTimeout(async () => {
    unsubscribe()
    if (!isWanted(probe)) return
    await probe.session.leave()
    // The probe may have been too slow to find the successor, who then has to win.
    connectTo(resumeAsHost({ code, saved: behindSuccessor(saved) }))
  }, PROBE_MS)
  const unsubscribe = probe.session.subscribe(({ snapshot }) => {
    if (!snapshot) return
    clearTimeout(giveUp)
    unsubscribe()
  })
  connectTo(probe)
}

export const findResumable = async (code: string | null): Promise<Resumable | null> => {
  const saved = code && (await loadSavedGame(savedGames, code))
  return saved ? { code, saved } : null
}

export const findResumables = async () => {
  const found = await Promise.all([findResumable(SOLO), findResumable(lastHosted())])
  return found.filter((game) => game !== null)
}
