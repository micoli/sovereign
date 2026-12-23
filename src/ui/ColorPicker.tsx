import { useI18n } from '../i18n/language.ts'
import type { SeatView } from '../match/types.ts'
import { act } from '../store/gameStore.ts'
import { Emblem } from './Emblem.tsx'
import { enamel } from './enamel.ts'

export const ColorPicker = ({ seats, own }: { seats: readonly SeatView[]; own: number }) => {
  const { t } = useI18n()
  return (
    <fieldset className="colors">
      <legend>{t.lobby.color}</legend>
      {t.colors.map((name, color) => (
        <button
          key={name}
          type="button"
          className="disc"
          style={enamel(color)}
          aria-label={name}
          aria-pressed={color === own}
          disabled={color !== own && seats.some((seat) => seat.color === color)}
          onClick={() => act({ kind: 'color', color })}
        >
          <Emblem shape={color} />
        </button>
      ))}
    </fieldset>
  )
}
