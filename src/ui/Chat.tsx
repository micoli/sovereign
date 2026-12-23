import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/language.ts'
import { CHAT_LENGTH, EMOTES } from '../match/constants.ts'
import type { ChatLine } from '../match/types.ts'
import { act, useGame } from '../store/gameStore.ts'
import { Key } from './Key.tsx'
import { openDrawer } from './table.ts'

const NO_LINES: ChatLine[] = []

export const Chat = () => {
  const { t } = useI18n()
  const lines = useGame((state) => state.live?.chat ?? NO_LINES)
  const seats = useGame((state) => state.live?.seats)
  const [text, setText] = useState('')
  const end = useRef<HTMLLIElement>(null)
  const count = lines.length
  useEffect(() => {
    if (count > 0) end.current?.scrollIntoView({ block: 'end' })
  }, [count])
  const send = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    act({ kind: 'chat', text })
    setText('')
  }
  return (
    <div className="chat">
      <div className="emotes">
        {EMOTES.map((emote) => (
          <button
            key={emote}
            type="button"
            onClick={() => {
              act({ kind: 'emote', emote })
              openDrawer(null)
            }}
          >
            {t.emotes[emote]}
          </button>
        ))}
      </div>
      <ul className="lines">
        {count === 0 && <li className="none">{t.chat.empty}</li>}
        {lines.map((line) => (
          <li key={line.id}>
            <b>{seats?.find((seat) => seat.id === line.from)?.name ?? '?'}</b> {line.text}
          </li>
        ))}
        <li ref={end} />
      </ul>
      <form onSubmit={send}>
        <input
          value={text}
          maxLength={CHAT_LENGTH}
          placeholder={t.chat.placeholder}
          aria-label={t.chat.placeholder}
          onChange={(event) => setText(event.target.value)}
        />
        <Key type="submit" tone="red">
          {t.chat.send}
        </Key>
      </form>
    </div>
  )
}
