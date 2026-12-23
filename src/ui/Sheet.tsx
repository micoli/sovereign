import { type ReactNode, useEffect, useRef } from 'react'
import { useI18n } from '../i18n/language.ts'
import { Icon } from './Icon.tsx'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
}

// A drawer from the bottom on a phone, a box in the middle on larger screens.
export const Sheet = ({ title, onClose, children }: SheetProps) => {
  const { t } = useI18n()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape already closes a modal dialog
    <dialog
      className="sheet"
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="sheet-body">
        <header>
          <h2>{title}</h2>
          <button type="button" className="round-key" aria-label={t.close} onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
