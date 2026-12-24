import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { useI18n } from '../i18n/language.ts'
import { inviteLink, resumeLink } from '../net/codes.ts'
import { Key } from './Key.tsx'

interface InviteProps {
  code: string
  // Null for the host, whose seat cannot move while they run the game.
  token: string | null
}

export const Invite = ({ code, token }: InviteProps) => {
  const { t } = useI18n()
  const [wanted, setWanted] = useState(false)
  const [copied, setCopied] = useState(false)
  const personal = wanted && token !== null
  const link = personal ? resumeLink(code, token) : inviteLink(code)
  const copy = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
  }
  return (
    <div className="invite">
      <p>{personal ? t.invite.resumeHint : t.invite.hint}</p>
      {!personal && <strong className="code">{code}</strong>}
      <QRCodeSVG value={link} size={176} bgColor="#ffffff" fgColor="#262024" />
      <Key tone="red" onClick={() => void copy()}>
        {copied ? t.invite.copied : t.invite.copy}
      </Key>
      {token !== null && (
        <button
          type="button"
          className="link"
          onClick={() => {
            setWanted(!personal)
            setCopied(false)
          }}
        >
          {personal ? t.invite.title : t.invite.resume}
        </button>
      )}
    </div>
  )
}
