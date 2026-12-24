import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/language.ts'
import type { GameView, LoggedEvent } from '../rules/types.ts'
import { useGame } from '../store/gameStore.ts'
import { announce } from './describe.ts'
import { useMap } from './useMap.ts'
import { usePlayers } from './usePlayers.ts'

interface Line {
  id: number
  text: string
  long: boolean
}

const SHORT_MS = 1100
const LONG_MS = 3600

// Announces the turning points of the game, one after the other.
export const Banner = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const map = useMap()
  const players = usePlayers()
  const news = useGame((state) => state.news)
  const [lines, setLines] = useState<Line[]>([])
  const [seen, setSeen] = useState<LoggedEvent[]>(news)

  if (news !== seen) {
    setSeen(news)
    const fresh = news.flatMap((event) => {
      const text = announce(t, map, players, view, event)
      return text ? [{ id: event.id, text, long: event.type !== 'turn' && event.type !== 'reveal' }] : []
    })
    if (fresh.length > 0) setLines((queued) => [...queued, ...fresh].slice(-3))
  }

  const [current] = lines
  useEffect(() => {
    if (!current) return
    const timer = setTimeout(() => setLines((queued) => queued.filter((line) => line.id !== current.id)), current.long ? LONG_MS : SHORT_MS)
    return () => clearTimeout(timer)
  }, [current])

  return (
    <div className="banner" role="status">
      {current && <p key={current.id}>{current.text}</p>}
    </div>
  )
}
