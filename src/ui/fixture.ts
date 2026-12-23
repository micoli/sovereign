import { Match } from '../match/match.ts'
import type { Connection } from '../net/connect.ts'
import { useGame } from '../store/gameStore.ts'

const seeded = (seed: number) => {
  let value = seed
  return () => {
    value = (value * 48271) % 2147483647
    return value / 2147483647
  }
}

// A match against three bots, advanced by this many seconds, as shown by the stories.
export const showMatch = (seconds: number | null, code: string | null = null) => {
  const match = new Match(undefined, seeded(11))
  match.add('host', 'Camille')
  match.claimHost('host')
  for (let i = 0; i < 3; i++) match.controls.addBot('normal')
  match.controls.configure({ fastBots: true, turnSeconds: 30 })
  if (seconds !== null) match.controls.start()
  for (let i = 0; i < (seconds ?? 0) * 10; i++) match.step(0.1)
  match.act('host', { kind: 'chat', text: 'Bonne chance !' })
  const live = match.snapshotFor('host')
  const session = { controls: match.controls, act: () => {}, leave: () => {} }
  useGame.setState({ connection: { session, code, token: 'token' } as unknown as Connection, live, view: live.view, news: [], roll: null })
  return live
}
