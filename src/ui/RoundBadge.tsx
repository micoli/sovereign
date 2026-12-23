import { useI18n } from '../i18n/language.ts'
import type { GameView } from '../rules/types.ts'
import { useGame } from '../store/gameStore.ts'

const HURRY_SECONDS = 10

export const RoundBadge = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const clock = useGame((state) => state.live?.clock ?? null)
  const [before, after] = t.game.round.replace('{max}', String(view.maxRounds)).split('{round}')
  return (
    <div className="round">
      <span>
        {before}
        <b>{view.round}</b>
        {after}
      </span>
      {clock !== null && (
        <b className={`clock ${clock <= HURRY_SECONDS ? 'hurry' : ''}`} title={t.game.clock}>
          {Math.floor(clock / 60)}:{String(clock % 60).padStart(2, '0')}
        </b>
      )}
    </div>
  )
}
