import { TERRITORIES } from '../content/archipelago.ts'
import { useI18n } from '../i18n/language.ts'
import type { GameView } from '../rules/types.ts'
import { play } from '../store/gameStore.ts'
import { Key } from './Key.tsx'
import { Say } from './Say.tsx'
import { useTable } from './table.ts'

export const CapitalPanel = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const selected = useTable((state) => state.selected)
  const chosen = view.capitals[view.self!]
  const done = chosen !== null && (selected === null || selected === chosen)
  if (done) return <Say title={t.game.capital.chosen} hint={`${TERRITORIES[chosen].name}. ${t.game.capital.waiting}`} />
  return (
    <>
      <Say title={selected === null ? t.game.capital.title : TERRITORIES[selected].name} hint={t.game.capital.hint} />
      <div className="keys single">
        <Key tone="red" disabled={selected === null} onClick={() => play({ type: 'capital', territory: selected! })}>
          {t.game.capital.confirm}
        </Key>
      </div>
    </>
  )
}
