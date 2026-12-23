import { useI18n } from '../i18n/language.ts'

interface CountPickerProps {
  min: number
  max: number
  value: number
  onChange: (value: number) => void
}

export const CountPicker = ({ min, max, value, onChange }: CountPickerProps) => {
  const { t } = useI18n()
  return (
    <div className="count">
      <button type="button" aria-label={t.game.fewer} disabled={value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={t.game.armies.replace('{count}', String(value))}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <button type="button" aria-label={t.game.more} disabled={value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
      <output>{value}</output>
    </div>
  )
}
