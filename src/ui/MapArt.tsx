import { TERRITORIES } from '../content/archipelago.ts'
import { ENAMEL } from '../content/colors.ts'

// The archipelago as printed on the lid of the box.
export const MapArt = () => (
  <svg className="map-art" viewBox="0 0 10.1 14" aria-hidden="true">
    {TERRITORIES.map(({ id, outline }) => {
      const points = outline.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
      return (
        <g key={id}>
          <polygon points={points} fill="#5b2f1a" stroke="#5b2f1a" strokeWidth="0.12" transform="translate(0 0.22)" />
          <polygon points={points} fill={ENAMEL[(id * 5 + Math.floor(id / 5)) % 6]} stroke="#fdfdfb" strokeWidth="0.07" />
        </g>
      )
    })}
  </svg>
)
