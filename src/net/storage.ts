import { guardedSavedGames, indexedDbSavedGames } from '@micoli/p2p-game'
import type { GameProtocol } from '../match/protocol.ts'

export const savedGames = guardedSavedGames(indexedDbSavedGames<GameProtocol>('sovereign'))

const PREFIX = 'sovereign.'

// Storage can be unavailable, in private windows for instance: preferences then only last for this visit.
const attempt = <T>(run: () => T): T | null => {
  try {
    return run()
  } catch {
    return null
  }
}

export const readLocal = (key: string) => attempt(() => localStorage.getItem(PREFIX + key))
export const writeLocal = (key: string, value: string) => attempt(() => localStorage.setItem(PREFIX + key, value))

const readTab = (key: string) => attempt(() => sessionStorage.getItem(PREFIX + key))
const writeTab = (key: string, value: string) => attempt(() => sessionStorage.setItem(PREFIX + key, value))

export const loadName = () => readLocal('name') ?? ''
export const saveName = (name: string) => writeLocal('name', name)

// The token lives in the tab and survives a reload, so two tabs of one browser are two players.
export const tokenFor = (code: string, preferred: string | null = null) => {
  const token = preferred ?? readTab(`token.${code}`) ?? crypto.randomUUID()
  writeTab(`token.${code}`, token)
  return token
}

export interface ActiveGame {
  code: string
  hosting: boolean
}

// A reload of the tab puts the player straight back in their game.
export const rememberActive = (game: ActiveGame) => writeTab('active', JSON.stringify(game))
export const forgetActive = () => attempt(() => sessionStorage.removeItem(`${PREFIX}active`))
export const loadActive = () => attempt(() => JSON.parse(readTab('active') ?? 'null') as ActiveGame | null)

export const rememberHosted = (code: string) => writeLocal('hosted', code)
export const lastHosted = () => readLocal('hosted')
