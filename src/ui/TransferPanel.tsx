import { useState } from 'react'
import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import type { GameView } from '../rules/types.ts'
import { play } from '../store/gameStore.ts'
import { CountPicker } from './CountPicker.tsx'
import { Key } from './Key.tsx'
import { Say } from './Say.tsx'
import { EMPTY_TABLE, useTable } from './table.ts'
import { useMap } from './useMap.ts'

export const TransferPanel = ({ view, from }: { view: GameView; from: number }) => {
  const { t } = useI18n()
  const { territories } = useMap()
  const target = useTable((state) => state.target)
  const max = view.armies[from] - 1
  const [count, setCount] = useState(max)
  const words = t.game.transfer
  const cancel = (
    <Key tone="black" data-key="cancel" onClick={() => useTable.setState(EMPTY_TABLE)}>
      {t.game.assault.cancel}
    </Key>
  )
  if (target === null) {
    return (
      <>
        <Say title={words.title} hint={words.choose} />
        <div className="keys single">{cancel}</div>
      </>
    )
  }
  return (
    <>
      <p>{fill(words.hint, { from: territories[from].name, to: territories[target].name })}</p>
      <CountPicker min={1} max={max} value={count} onChange={setCount} />
      <div className="keys">
        {cancel}
        <Key tone="red" data-key="confirm" onClick={() => play({ type: 'transfer', from, to: target, count })}>
          {words.confirm}
        </Key>
      </div>
    </>
  )
}
