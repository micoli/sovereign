import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { bestTrade, tradeValue } from '../rules/decrees.ts'
import type { GameView } from '../rules/types.ts'
import { play } from '../store/gameStore.ts'
import { DecreeCard } from './DecreeCard.tsx'
import { Key } from './Key.tsx'
import { isMyTurn, openDrawer } from './table.ts'

export const Hand = ({ view }: { view: GameView }) => {
  const { t } = useI18n()
  const trade = bestTrade(view.hand)
  const now = isMyTurn(view) && view.phase === 'reinforce'
  return (
    <div className="hand-of-decrees">
      {view.hand.length === 0 ? (
        <p>{t.decrees.empty}</p>
      ) : (
        <div className="decrees">
          {view.hand.map((symbol, i) => (
            <DecreeCard key={`${symbol}-${view.hand.slice(0, i).filter((other) => other === symbol).length}`} symbol={symbol} />
          ))}
        </div>
      )}
      <p className="rule">
        {t.decrees.values} {!now && t.decrees.when}
      </p>
      {trade && now && (
        <Key
          tone="red"
          onClick={() => {
            play({ type: 'trade', symbols: trade })
            openDrawer(null)
          }}
        >
          {fill(t.decrees.trade, { count: tradeValue(trade)! })}
        </Key>
      )}
    </div>
  )
}
