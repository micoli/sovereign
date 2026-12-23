import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/language.ts'
import { Key } from './Key.tsx'

const ARMED_MS = 3000

// Asks for a second press before doing something that interrupts the game.
export const ConfirmKey = ({ label, onConfirm }: { label: string; onConfirm: () => void }) => {
  const { t } = useI18n()
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), ARMED_MS)
    return () => clearTimeout(timer)
  }, [armed])
  return (
    <Key tone={armed ? 'red' : 'black'} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? t.menu.sure : label}
    </Key>
  )
}
