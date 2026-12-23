import { ENAMEL } from '../content/colors.ts'
import type { DecreeSymbol } from '../content/ruleset.ts'
import { useI18n } from '../i18n/language.ts'

const COLORS: Record<DecreeSymbol, string> = { port: ENAMEL[1], forge: ENAMEL[0], lighthouse: ENAMEL[3] }

const DRAWINGS: Record<DecreeSymbol, string> = {
  port: 'M46 12a8 8 0 1 1 8 0v8h14v10H54v42c10-2 17-9 19-19l-7 2 9-17 11 16-6-1C77 73 65 86 50 88 35 86 23 73 20 53l-6 1 11-16 9 17-7-2c2 10 9 17 19 19V30H32V20h14z',
  forge: 'M22 22h40v-6h12v30H62v-6H50v12h30c0 14-10 18-20 20v8h12v10H24V80h12v-8c-12-2-20-10-22-20h24V40H22z',
  lighthouse: 'M50 6l14 12v6h-4v10h4v8h-4l8 50H32l8-50h-4v-8h4V24h-4v-6zM8 18l22 8-22 8zM92 18l-22 8 22 8z',
}

export const DecreeCard = ({ symbol }: { symbol: DecreeSymbol }) => {
  const { t } = useI18n()
  return (
    <div className="decree" style={{ '--c': COLORS[symbol] } as React.CSSProperties}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d={DRAWINGS[symbol]} />
      </svg>
      <b>{t.decrees[symbol]}</b>
    </div>
  )
}
