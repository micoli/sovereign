import type { SessionState } from '@micoli/p2p-game'
import { create } from 'zustand'
import { FAST_DICE } from '../match/constants.ts'
import type { MatchAction, Snapshot } from '../match/types.ts'
import { type Connection, type Resumable, resumeGame } from '../net/connect.ts'
import { forgetActive } from '../net/storage.ts'
import type { GameAction, GameView, LoggedEvent } from '../rules/types.ts'

export type AssaultEvent = Extract<LoggedEvent, { type: 'assault' }>

const ROLL_MS = 650
const TOTAL_ROLL_MS = 1200
// Until then, an assault without an answer from the host is not sent again.
const ANSWER_MS = 1500

interface GameStore {
  connection: Connection | null
  live: Snapshot | null
  // The game as shown: it waits for the dice to settle before telling what they did.
  view: GameView | null
  roll: AssaultEvent | null
  rolling: boolean
  // What just became visible.
  news: LoggedEvent[]
  error: SessionState<Snapshot>['error']
}

const INITIAL: GameStore = { connection: null, live: null, view: null, roll: null, rolling: false, news: [], error: null }

export const useGame = create<GameStore>(() => INITIAL)

let settling: ReturnType<typeof setTimeout> | undefined
let unsubscribe = () => {}
let received = ''

const show = () => {
  settling = undefined
  const { live, view: shown, roll } = useGame.getState()
  const view = live?.view ?? null
  const since = shown?.eventId ?? view?.eventId ?? 0
  const news = view?.events.filter((event) => event.id > since) ?? []
  const stale = !view || (roll && news.some((event) => event.type === 'turn'))
  useGame.setState({ view, rolling: false, news, roll: stale ? null : roll })
}

const receive = ({ snapshot, error }: SessionState<Snapshot>) => {
  const serialized = JSON.stringify([snapshot, error])
  if (serialized === received) return
  received = serialized
  const { view: shown, roll } = useGame.getState()
  useGame.setState({ live: snapshot ?? useGame.getState().live, error })
  const next = snapshot?.view
  if (!next || !shown || next.eventId < shown.eventId) {
    clearTimeout(settling)
    return show()
  }
  const assault = next.events.findLast((event): event is AssaultEvent => event.type === 'assault')
  if (assault && assault.id > Math.max(shown.eventId, roll?.id ?? 0)) {
    clearTimeout(settling)
    useGame.setState({ roll: assault, rolling: true })
    const delay = assault.rolls > 1 ? TOTAL_ROLL_MS : ROLL_MS
    settling = setTimeout(show, delay * (snapshot.settings.fastBots ? FAST_DICE : 1))
    return
  }
  if (settling === undefined) show()
}

export const connect = (connection: Connection) => {
  unsubscribe()
  received = ''
  useGame.setState({ ...INITIAL, connection })
  unsubscribe = connection.session.subscribe(receive)
}

export const resume = (game: Resumable) => resumeGame(game, connect, (connection) => useGame.getState().connection === connection)

export const leave = () => {
  const { connection } = useGame.getState()
  unsubscribe()
  clearTimeout(settling)
  settling = undefined
  asked = { eventId: -1, at: Number.NEGATIVE_INFINITY }
  forgetActive()
  void connection?.session.leave()
  useGame.setState(INITIAL)
}

export const act = (action: MatchAction) => useGame.getState().connection?.session.act(action)

let asked = { eventId: -1, at: Number.NEGATIVE_INFINITY }

export const play = (action: GameAction) => {
  if (action.type === 'assault') {
    const eventId = useGame.getState().live?.view?.eventId ?? -1
    const now = performance.now()
    if (asked.eventId === eventId && now - asked.at < ANSWER_MS) return
    asked = { eventId, at: now }
  }
  act({ kind: 'game', action })
}
