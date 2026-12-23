import type { Meta, StoryObj } from '@storybook/react-vite'
import { SYMBOLS } from '../content/ruleset.ts'
import { targetsOf } from '../rules/standing.ts'
import { Chat } from './Chat.tsx'
import { DecreeCard } from './DecreeCard.tsx'
import { Die } from './Die.tsx'
import { Duel } from './Duel.tsx'
import { enamel } from './enamel.ts'
import { showMatch } from './fixture.ts'
import { Help } from './Help.tsx'
import { Invite } from './Invite.tsx'
import { Key } from './Key.tsx'
import { Menu } from './Menu.tsx'
import { Scores } from './Scores.tsx'
import { TokenBar } from './TokenBar.tsx'

const meta: Meta = {
  title: 'Parts',
  decorators: [
    (Story) => (
      <div style={{ width: 375, padding: 14, background: '#fdfdfb' }}>
        <Story />
      </div>
    ),
  ],
}
export default meta
type Story = StoryObj

export const Keys: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 14 }}>
      <Key tone="red">Assaut total</Key>
      <Key>Assaut</Key>
      <Key tone="black">Annuler</Key>
      <Key tone="white">Rejoindre</Key>
      <Key disabled>Valider</Key>
    </div>
  ),
}

export const Duels: Story = {
  render: () => {
    const view = showMatch(120).view!
    const pairs = [0, 7, 14, 21].map((from) => [from, targetsOf(view.owner, from)[0]] as const).filter(([, to]) => to !== undefined)
    return (
      <div style={{ display: 'grid', gap: 14 }}>
        {pairs.map(([from, to]) => (
          <Duel key={from} view={view} from={from} to={to} />
        ))}
      </div>
    )
  },
}

export const Dice: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 7 }}>
      {[1, 2, 3, 4, 5, 6].map((value) => (
        <Die key={value} value={value} lost={value < 3} style={enamel(value - 1, { '--d': value })} />
      ))}
    </div>
  ),
}

export const Decrees: Story = {
  render: () => (
    <div className="decrees">
      {SYMBOLS.map((symbol) => (
        <DecreeCard key={symbol} symbol={symbol} />
      ))}
    </div>
  ),
}

export const Tokens: Story = { render: () => <TokenBar view={showMatch(120).view!} /> }
export const Standings: Story = { render: () => <Scores view={showMatch(120).view!} /> }
export const HowToPlay: Story = { render: () => <Help onDone={() => {}} /> }
export const Invitation: Story = { render: () => <Invite code="ABCDE" token="token" /> }

export const Talk: Story = {
  render: () => {
    showMatch(60, 'ABCDE')
    return <Chat />
  },
}

export const GameMenu: Story = {
  render: () => {
    showMatch(60, 'ABCDE')
    return <Menu />
  },
}
