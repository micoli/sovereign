import { useEffect } from 'react'
import { playSound } from '../audio/player.ts'
import type { LoggedEvent } from '../rules/types.ts'
import { useGame } from '../store/gameStore.ts'

const soundOf = (event: LoggedEvent, self: number | null) => {
  if (event.type === 'turn' && event.player === self) return 'turn'
  if (event.type === 'trade') return 'trade'
  if (event.type === 'reinforce' || event.type === 'transfer') return 'place'
  if (event.type === 'reveal' || event.type === 'claim') return 'capital'
  if (event.type === 'end') return event.winners.includes(self ?? -1) ? 'victory' : 'defeat'
  if (event.type !== 'assault' || !event.conquered) return null
  if (event.capital) return 'capital'
  return event.defender === self ? 'lost' : 'conquest'
}

export const useGameSounds = () => {
  const news = useGame((state) => state.news)
  const rollId = useGame((state) => state.roll?.id)
  const lastLine = useGame((state) => state.live?.chat.at(-1)?.id)
  useEffect(() => {
    const self = useGame.getState().view?.self ?? null
    for (const event of news) {
      const sound = soundOf(event, self)
      if (sound) playSound(sound)
    }
  }, [news])
  useEffect(() => {
    if (rollId) playSound('dice')
  }, [rollId])
  useEffect(() => {
    if (lastLine) playSound('message')
  }, [lastLine])
}
