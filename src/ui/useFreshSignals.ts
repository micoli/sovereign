import { useEffect, useRef } from 'react'
import type { Signal } from '../match/types.ts'
import { useGame } from '../store/gameStore.ts'

const NONE: Signal[] = []

// Calls back for each emote or ping that arrives, but not for those sent before this player came.
export const useFreshSignals = (onSignal: (signal: Signal) => void) => {
  const signals = useGame((state) => state.live?.signals ?? NONE)
  const seen = useRef(signals.at(-1)?.id ?? 0)
  const callback = useRef(onSignal)
  callback.current = onSignal
  useEffect(() => {
    for (const signal of signals) if (signal.id > seen.current) callback.current(signal)
    seen.current = signals.at(-1)?.id ?? seen.current
  }, [signals])
}
