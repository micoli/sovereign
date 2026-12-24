import { archipelago } from './archipelago.ts'
import { crown } from './crown.ts'
import { europe } from './europe.ts'
import type { GameMap, MapId } from './types.ts'
import { world } from './world.ts'

const MAPS: Record<MapId, GameMap> = { archipelago, europe, world, crown }

export const MAP_IDS = Object.keys(MAPS) as MapId[]

export const isMapId = (value: unknown): value is MapId => MAP_IDS.includes(value as MapId)

// Games saved before there were several maps do not name theirs.
export const mapOf = ({ map = 'archipelago' }: { map?: MapId }): GameMap => MAPS[map]
