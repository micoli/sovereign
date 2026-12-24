import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import type { GameView } from '../rules/types.ts'
import { play } from '../store/gameStore.ts'
import { CountPicker } from './CountPicker.tsx'
import { Key } from './Key.tsx'
import { Say } from './Say.tsx'
import { movingIn, useTable } from './table.ts'
import { useMap } from './useMap.ts'

export const AdvancePanel = ({ advance }: { advance: NonNullable<GameView['advance']> }) => {
  const { t } = useI18n()
  const { territories } = useMap()
  // Empty until the table has settled on this conquest.
  const count = useTable((state) => state.draft.length) || advance.max
  return (
    <>
      <Say title={fill(t.game.advance.title, { name: territories[advance.to].name })} hint={t.game.advance.hint} />
      <CountPicker
        min={advance.min}
        max={advance.max}
        value={count}
        onChange={(next) => useTable.setState({ draft: movingIn(advance, next) })}
      />
      <div className="keys single">
        <Key tone="red" data-key="confirm" onClick={() => play({ type: 'advance', count })}>
          {t.game.advance.confirm}
        </Key>
      </div>
    </>
  )
}
