import { createTrysteroTransport, LocalHub, loadSavedGame, type Persist, type SavedGame, type Transport } from '@micoli/p2p-game'
import type { GameProtocol } from '../match/protocol.ts'
import { generateCode } from './codes.ts'
import { GameSession } from './gameSession.ts'
import { lastHosted, rememberActive, rememberHosted, savedGames, tokenFor } from './storage.ts'

const APP_ID = 'micoli-sovereign'
export const SOLO = 'solo'

export interface Connection {
  session: GameSession
  // Null when playing alone, without any network.
  code: string | null
  token: string
}

// Only a game in progress is worth coming back to.
const keeping =
  (code: string): Persist<GameProtocol> =>
  (replica, selfId) => {
    const { game } = replica.game
    if (!game) return
    if (game.phase === 'ended') return void savedGames.clear(code)
    void savedGames.save(code, { replica, selfId, savedAt: Date.now() })
  }

const transportFor = (code: string): Transport<GameProtocol> =>
  code === SOLO ? new LocalHub<GameProtocol>().connect(SOLO) : createTrysteroTransport<GameProtocol>(APP_ID, code)

const connectionTo = (code: string, token: string, session: GameSession): Connection => ({
  session,
  code: code === SOLO ? null : code,
  token,
})

const hostOn = (code: string, name: string) => {
  const token = tokenFor(code)
  if (code !== SOLO) rememberHosted(code)
  rememberActive({ code, hosting: true })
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

export const resumeGame = ({ code, saved }: Resumable) => {
  const seat = saved.replica.seats.find(([, { id }]) => id === saved.selfId)
  const token = tokenFor(code, seat?.[0])
  rememberActive({ code, hosting: true })
  return connectionTo(code, token, GameSession.resume(transportFor(code), { name: seat?.[1].name ?? '', token }, saved, keeping(code)))
}

export const findResumable = async (code: string | null): Promise<Resumable | null> => {
  const saved = code && (await loadSavedGame(savedGames, code))
  return saved ? { code, saved } : null
}

export const findResumables = async () => {
  const found = await Promise.all([findResumable(SOLO), findResumable(lastHosted())])
  return found.filter((game) => game !== null)
}
