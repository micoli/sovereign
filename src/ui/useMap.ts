import { useMemo } from 'react'
import { mapOf } from '../content/maps/index.ts'
import type { GameMap, MapId } from '../content/maps/types.ts'
import { type Language, useI18n } from '../i18n/language.ts'
import { useGame } from '../store/gameStore.ts'

const translated = <T extends { name: string; english?: string }>(items: readonly T[]) =>
  items.map((item) => ({ ...item, name: item.english ?? item.name }))

const localized = (map: GameMap, language: Language): GameMap =>
  language === 'en' ? { ...map, territories: translated(map.territories), regions: translated(map.regions) } : map

// The map of the game on screen, with its names in the language of the player.
export const useMap = (chosen?: MapId): GameMap => {
  const { language } = useI18n()
  const played = useGame((state) => state.view?.map)
  const map = chosen ?? played
  return useMemo(() => localized(mapOf({ map }), language), [map, language])
}
