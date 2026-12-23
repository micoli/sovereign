import { useEffect } from 'react'
import { type Drawer, openDrawer, useDrawer } from './table.ts'

const DRAWERS: Record<string, Drawer> = { d: 'decrees', s: 'scores', c: 'chat', m: 'menu', h: 'help' }
// Each key presses the button of the panel that carries this mark.
const PRESSES: Record<string, string> = { Enter: 'confirm', Escape: 'cancel', a: 'once', t: 'transfer', e: 'end', x: 'trade' }

export const useShortcuts = () => {
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.ctrlKey || event.metaKey || event.altKey || target.matches('input, textarea, select')) return
      if (useDrawer.getState().drawer) return
      if (event.key === 'Enter' && target.matches('button')) return
      const mark = PRESSES[event.key]
      if (mark) return document.querySelector<HTMLButtonElement>(`.panel [data-key="${mark}"]`)?.click()
      const drawer = DRAWERS[event.key]
      if (drawer) openDrawer(drawer)
    }
    addEventListener('keydown', listen)
    return () => removeEventListener('keydown', listen)
  }, [])
}
