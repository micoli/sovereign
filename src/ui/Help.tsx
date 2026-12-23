import { useState } from 'react'
import { useI18n } from '../i18n/language.ts'
import { Key } from './Key.tsx'

export const Help = ({ onDone }: { onDone: () => void }) => {
  const { t } = useI18n()
  const [step, setStep] = useState(0)
  const { steps } = t.help
  const last = step === steps.length - 1
  return (
    <div className="help">
      <strong>{step + 1}</strong>
      <h3>{steps[step].title}</h3>
      <p>{steps[step].text}</p>
      <div className="pegs" aria-hidden="true">
        {steps.map(({ title }, i) => (
          <i key={title} className={i === step ? 'on' : ''} />
        ))}
      </div>
      <Key tone="red" onClick={() => (last ? onDone() : setStep(step + 1))}>
        {last ? t.help.done : t.help.next}
      </Key>
    </div>
  )
}
