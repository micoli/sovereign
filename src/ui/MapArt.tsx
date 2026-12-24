import { ENAMEL } from '../content/colors.ts'
import type { GameMap } from '../content/maps/types.ts'

interface MapArtProps {
  map: GameMap
  // One colour per region, or mixed as in the middle of a game.
  mixed?: boolean
}

// A map as printed on the lid of the box.
export const MapArt = ({ map, mixed = false }: MapArtProps) => (
  <svg className="map-art" viewBox={`0 0 ${map.bounds.maxX} ${map.bounds.maxZ + 0.25}`} aria-hidden="true">
    {map.territories.map(({ id, region, outline }) => {
      const points = outline.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
      const color = mixed ? (id * 5 + region) % 6 : region % 6
      return (
        <g key={id}>
          <polygon points={points} fill="#5b2f1a" stroke="#5b2f1a" strokeWidth="0.12" transform="translate(0 0.22)" />
          <polygon points={points} fill={ENAMEL[color]} stroke="#fdfdfb" strokeWidth="0.07" />
        </g>
      )
    })}
  </svg>
)
