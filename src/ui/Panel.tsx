import type { GameView } from '../rules/types.ts'
import { AdvancePanel } from './AdvancePanel.tsx'
import { AssaultPanel } from './AssaultPanel.tsx'
import { CapitalPanel } from './CapitalPanel.tsx'
import { DiceRoll } from './DiceRoll.tsx'
import { ReinforcePanel } from './ReinforcePanel.tsx'
import { TransferPanel } from './TransferPanel.tsx'
import { isMyTurn, useTable } from './table.ts'
import { WaitingPanel } from './WaitingPanel.tsx'

const contentFor = (view: GameView, selected: number | null, transferring: boolean) => {
  if (!isMyTurn(view)) return <WaitingPanel view={view} />
  if (view.phase === 'capitals') return <CapitalPanel view={view} />
  if (view.phase === 'reinforce') return <ReinforcePanel view={view} />
  if (view.phase === 'advance' && view.advance) return <AdvancePanel key={view.eventId} advance={view.advance} />
  if (selected !== null && transferring) return <TransferPanel key={selected} view={view} from={selected} />
  return <AssaultPanel view={view} />
}

export const Panel = ({ view }: { view: GameView }) => {
  const { selected, transferring } = useTable()
  return (
    <section className="panel" data-phase={isMyTurn(view) ? view.phase : 'waiting'}>
      <DiceRoll />
      {contentFor(view, selected, transferring)}
    </section>
  )
}
