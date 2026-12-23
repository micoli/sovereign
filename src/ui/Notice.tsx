import { useI18n } from '../i18n/language.ts'
import { leave } from '../store/gameStore.ts'
import { Key } from './Key.tsx'

export const Notice = ({ title, hint }: { title: string; hint?: string }) => {
  const { t } = useI18n()
  return (
    <section className="notice" role="status">
      <div>
        <h1>{title}</h1>
        {hint && <p>{hint}</p>}
        <Key tone="black" onClick={leave}>
          {t.net.home}
        </Key>
      </div>
    </section>
  )
}
