import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { reachable, targetsOf } from '../rules/standing.ts'
import type { GameView } from '../rules/types.ts'
import { play, useGame } from '../store/gameStore.ts'
import { Duel } from './Duel.tsx'
import { Key } from './Key.tsx'
import { Say } from './Say.tsx'
import { canAttackFrom, EMPTY_TABLE, useTable } from './table.ts'
import { useMap } from './useMap.ts'

const cancel = () => useTable.setState(EMPTY_TABLE)

export const AssaultPanel = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const { territories } = useMap()
  const { selected, target } = useTable()
  const rolling = useGame((state) => state.rolling)
  const words = t.game.assault
  if (selected === null) {
    const able = view.owner.some((_, id) => canAttackFrom(view, id))
    return (
      <>
        <Say title={t.game.yourTurn} hint={able ? words.hint : words.none} />
        <div className="keys single">
          <Key tone="black" data-key="end" disabled={rolling} onClick={() => play({ type: 'end' })}>
            {words.end}
          </Key>
        </div>
      </>
    )
  }
  if (target !== null) {
    const attack = (total: boolean) => play({ type: 'assault', from: selected, to: target, total })
    return (
      <>
        <Duel view={view} from={selected} to={target} />
        <div className="keys">
          <Key data-key="once" disabled={rolling} onClick={() => attack(false)}>
            {words.once}
          </Key>
          <Key tone="red" data-key="confirm" disabled={rolling} onClick={() => attack(true)}>
            {words.total}
          </Key>
        </div>
      </>
    )
  }
  const attacking = targetsOf(view, selected).length > 0
  return (
    <>
      <Say title={territories[selected].name} hint={attacking ? fill(words.choose, { count: view.armies[selected] }) : words.noTarget} />
      <div className="keys">
        <Key
          data-key="transfer"
          disabled={rolling || reachable(view, selected).length === 0}
          onClick={() => useTable.setState({ transferring: true })}
        >
          {t.game.transfer.open}
        </Key>
        <Key tone="black" data-key="cancel" onClick={cancel}>
          {words.cancel}
        </Key>
      </div>
    </>
  )
}
