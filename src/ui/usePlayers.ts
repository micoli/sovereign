import type { Snapshot } from '../match/types.ts'
import { useGame } from '../store/gameStore.ts'

export interface PlayerInfo {
  index: number
  id: string
  name: string
  color: number
  absent: boolean
  bot: boolean
}

export const playersOf = ({ players, seats }: Pick<Snapshot, 'players' | 'seats'>): PlayerInfo[] => {
  const used = new Set(players.map((id) => seats.find((seat) => seat.id === id)?.color))
  const spare = [0, 1, 2, 3, 4, 5].filter((color) => !used.has(color))
  return players.map((id, index) => {
    const seat = seats.find((candidate) => candidate.id === id)
    const color = seat?.color ?? spare.shift() ?? 0
    return { index, id, name: seat?.name ?? '?', color, absent: seat?.absent ?? true, bot: Boolean(seat?.bot) }
  })
}

export const usePlayers = (): PlayerInfo[] => {
  const live = useGame((state) => state.live)
  return live ? playersOf(live) : []
}
