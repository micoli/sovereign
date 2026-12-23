import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/language.ts'
import type { Signal } from '../match/types.ts'
import { useFreshSignals } from './useFreshSignals.ts'

const SHOWN_MS = 2600

type EmoteSignal = Extract<Signal, { kind: 'emote' }>

export const EmoteBubble = ({ seat }: { seat: string }) => {
  const { t } = useI18n()
  const [shown, setShown] = useState<EmoteSignal | null>(null)
  useFreshSignals((signal) => {
    if (signal.kind === 'emote' && signal.from === seat) setShown(signal)
  })
  useEffect(() => {
    if (!shown) return
    const timer = setTimeout(() => setShown(null), SHOWN_MS)
    return () => clearTimeout(timer)
  }, [shown])
  if (!shown) return null
  return (
    <span className="bubble" key={shown.id}>
      {t.emotes[shown.emote]}
    </span>
  )
}
