import { useEffect, useState } from 'react'
import { TERRITORIES } from '../content/archipelago.ts'
import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import type { GameView } from '../rules/types.ts'
import { play } from '../store/gameStore.ts'
import { CountPicker } from './CountPicker.tsx'
import { Key } from './Key.tsx'
import { Say } from './Say.tsx'
import { useTable } from './table.ts'

export const AdvancePanel = ({ advance }: { advance: NonNullable<GameView['advance']> }) => {
  const { t } = useI18n()
  const [count, setCount] = useState(advance.max)
  useEffect(() => {
    useTable.setState({ draft: Array.from({ length: count }, () => advance.to) })
  }, [count, advance])
  return (
    <>
      <Say title={fill(t.game.advance.title, { name: TERRITORIES[advance.to].name })} hint={t.game.advance.hint} />
      <CountPicker min={advance.min} max={advance.max} value={count} onChange={setCount} />
      <div className="keys single">
        <Key tone="red" data-key="confirm" onClick={() => play({ type: 'advance', count })}>
          {t.game.advance.confirm}
        </Key>
      </div>
    </>
  )
}
