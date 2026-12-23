import { DIFFICULTIES } from '../bots/profile.ts'
import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import type { Controls, SeatView } from '../match/types.ts'
import { Emblem } from './Emblem.tsx'
import { enamel } from './enamel.ts'
import { Icon } from './Icon.tsx'

interface SeatRowProps {
  seat: SeatView
  self: boolean
  host: boolean
  controls: Controls | undefined
}

export const SeatRow = ({ seat, self, host, controls }: SeatRowProps) => {
  const { t } = useI18n()
  const { bot } = seat
  const notes = [self && t.lobby.you, host && t.lobby.host, !seat.connected && t.game.absent].filter(Boolean).join(', ')
  return (
    <li className="seat" style={enamel(seat.color ?? 2)}>
      <span className="disc">
        <Emblem shape={seat.color ?? 2} />
      </span>
      <span className="who">
        {seat.name}
        <small>{bot ? t.temper[bot.temper] : notes}</small>
      </span>
      {bot && controls && (
        <>
          <select
            value={bot.difficulty}
            aria-label={seat.name}
            onChange={(event) => controls.setBot(seat.id, { ...bot, difficulty: event.target.value as typeof bot.difficulty })}
          >
            {DIFFICULTIES.map((difficulty) => (
              <option key={difficulty} value={difficulty}>
                {t.difficulty[difficulty]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="remove"
            aria-label={fill(t.lobby.remove, { name: seat.name })}
            onClick={() => controls.removeSeat(seat.id)}
          >
            <Icon name="close" />
          </button>
        </>
      )}
      {bot && !controls && <em>{t.difficulty[bot.difficulty]}</em>}
      {!bot && !host && seat.color !== null && <em>{seat.ready ? t.lobby.ready : t.lobby.waiting}</em>}
    </li>
  )
}
