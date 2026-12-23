import { FORCED_TRADE_HAND } from '../content/ruleset.ts'
import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { bestTrade, tradeValue } from '../rules/decrees.ts'
import type { GameView } from '../rules/types.ts'
import { play } from '../store/gameStore.ts'
import { Key } from './Key.tsx'
import { Say } from './Say.tsx'
import { draftOf, useTable } from './table.ts'

export const ReinforcePanel = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const draft = useTable((state) => state.draft)
  const words = t.game.reinforce
  const left = view.reserve - draft.length
  const trade = bestTrade(view.hand)
  const forced = view.hand.length >= FORCED_TRADE_HAND
  const tradeKey = trade && (
    <Key tone={forced ? 'red' : 'yellow'} data-key="trade" onClick={() => play({ type: 'trade', symbols: trade })}>
      {fill(t.decrees.trade, { count: tradeValue(trade)! })}
    </Key>
  )
  if (forced) {
    return (
      <>
        <Say title={words.mustTrade} hint={words.mustTradeHint} />
        <div className="keys single">{tradeKey}</div>
      </>
    )
  }
  const title = left === 0 ? words.placed : fill(left === 1 ? words.title.one : words.title.other, { count: left })
  const undo = (
    <Key tone="black" data-key="cancel" onClick={() => useTable.setState({ draft: draft.slice(0, -1) })}>
      {words.undo}
    </Key>
  )
  return (
    <>
      <Say title={title} hint={left === 0 ? words.check : words.hint} />
      <div className="keys">
        {draft.length > 0 ? undo : (tradeKey ?? <span />)}
        <Key tone="red" data-key="confirm" disabled={left > 0} onClick={() => play({ type: 'reinforce', placements: draftOf(draft) })}>
          {words.confirm}
        </Key>
      </div>
    </>
  )
}
