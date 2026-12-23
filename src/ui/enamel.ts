import type { CSSProperties } from 'react'
import { ENAMEL, inkOn, woodOn } from '../content/colors.ts'

// Colours of a player as CSS variables: the enamel, what is printed on it, and its wood.
export const enamel = (color: number, extra: Record<string, string | number> = {}) =>
  ({ '--c': ENAMEL[color], '--t': inkOn(color), '--w': woodOn(color), ...extra }) as CSSProperties
