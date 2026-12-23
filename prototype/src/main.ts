// PROTOTYPE: two art directions of the same game screen, switchable via `?variant=`.
import './base.css'
import { assault, endTurn, game, tap } from './game'
import { mountSwitcher } from './switcher'

export interface Variant {
  board: import('./stage').Stage
  update(): void
}

const app = document.querySelector<HTMLElement>('#app')!
const key = new URLSearchParams(location.search).get('variant') === 'B' ? 'B' : 'A'
document.documentElement.dataset.variant = key

const { mount } = key === 'A' ? await import('./lacquer') : await import('./print')
const variant: Variant = await mount(app)

const actions: Record<string, () => void> = {
  assault: () => assault(false),
  total: () => assault(true),
  end: endTurn,
  cancel: () => tap(null),
  decrees: () => { game.decreesOpen = !game.decreesOpen },
}

app.addEventListener('click', (event) => {
  const action = (event.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act
  if (!action) return
  actions[action]()
  variant.update()
})
variant.board.onTap = (id) => {
  tap(id)
  variant.update()
}
variant.update()
mountSwitcher(key)
