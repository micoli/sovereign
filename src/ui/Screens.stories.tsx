import type { Meta, StoryObj } from '@storybook/react-vite'
import { EndScreen } from './EndScreen.tsx'
import { showMatch } from './fixture.ts'
import { Game } from './Game.tsx'
import { Home } from './Home.tsx'
import { Lobby } from './Lobby.tsx'

const meta: Meta = { title: 'Screens' }
export default meta
type Story = StoryObj

export const HomePage: Story = { render: () => <Home invitation={null} /> }
export const Invited: Story = { render: () => <Home invitation={{ code: 'ABCDE', token: null }} /> }
export const SoloLobby: Story = { render: () => <Lobby live={showMatch(null)} /> }
export const OnlineLobby: Story = { render: () => <Lobby live={showMatch(null, 'ABCDE')} /> }
export const ChoosingCapitals: Story = { render: () => <Game view={showMatch(1).view!} /> }
export const Playing: Story = { render: () => <Game view={showMatch(120).view!} /> }
export const End: Story = { render: () => <EndScreen view={showMatch(4000).view!} onHide={() => {}} /> }
