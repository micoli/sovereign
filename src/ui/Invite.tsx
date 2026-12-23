import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { useI18n } from '../i18n/language.ts'
import { inviteLink, resumeLink } from '../net/codes.ts'
import { Key } from './Key.tsx'

export const Invite = ({ code, token }: { code: string; token: string }) => {
  const { t } = useI18n()
  const [personal, setPersonal] = useState(false)
  const [copied, setCopied] = useState(false)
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
      <button
        type="button"
        className="link"
        onClick={() => {
          setPersonal(!personal)
          setCopied(false)
        }}
      >
        {personal ? t.invite.title : t.invite.resume}
      </button>
    </div>
  )
}
