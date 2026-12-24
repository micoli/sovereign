import type { Point } from '../geometry.ts'

export type MapId = 'archipelago' | 'europe' | 'crown' | 'world'

interface Named {
  name: string
  // Places that exist are named in both languages, the others only once.
  english?: string
}

export interface Territory extends Named {
  id: number
  region: number
  center: Point
  outline: Point[]
  neighbors: number[]
}

export interface Region extends Named {
  id: number
  bonus: number
  // Several when the region is made of separate lands.
  outlines: Point[][]
  // Free water nearby, for its name.
  label: Point
  territories: number[]
}

export interface Decor {
  model: 'boat' | 'lighthouse' | 'buoy'
  at: Point
  heading: number
  size: number
}

export interface GameMap {
  id: MapId
  territories: readonly Territory[]
  regions: readonly Region[]
  // The part of each crossing that lies over water, for drawing.
  routes: readonly Point[][]
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
  decor: readonly Decor[]
  // Size of the pawns and numerals, larger on a map seen from further away.
  pieces?: number
}
