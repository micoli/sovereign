import { type FormEvent, useEffect, useState } from 'react'
import { mapOf } from '../content/maps/index.ts'
import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { NAME_LENGTH } from '../match/constants.ts'
import { type JoinTarget, parseJoin } from '../net/codes.ts'
import { findResumables, hostGame, joinGame, playSolo, type Resumable, SOLO } from '../net/connect.ts'
import { loadName, saveName } from '../net/storage.ts'
import { useVersion } from '../pwa/version.ts'
import { connect, resume } from '../store/gameStore.ts'
import { Key } from './Key.tsx'
import { MapArt } from './MapArt.tsx'
import { Preferences } from './Preferences.tsx'

export const Home = ({ invitation }: { invitation: JoinTarget | null }) => {
  const { t } = useI18n()
  const [name, setName] = useState(loadName)
  const [code, setCode] = useState(invitation?.code ?? '')
  const [wrong, setWrong] = useState(false)
  const [resumables, setResumables] = useState<Resumable[]>([])
  const install = useVersion((state) => state.install)
  const called = name.trim() || t.home.namePlaceholder

  useEffect(() => {
    void findResumables().then(setResumables)
  }, [])

  const join = (event: FormEvent) => {
    event.preventDefault()
    const target = code === invitation?.code ? invitation : parseJoin(code)
    if (!target) return setWrong(true)
    connect(joinGame(target.code, called, target.token))
  }

  const joining = (
    <form className="join" onSubmit={join}>
      <input
        value={code}
        placeholder={t.home.code}
        aria-label={t.home.code}
        aria-invalid={wrong}
        autoCapitalize="characters"
        autoComplete="off"
        onChange={(event) => {
          setCode(event.target.value)
          setWrong(false)
        }}
      />
      <Key type="submit" tone={invitation ? 'red' : 'white'}>
        {t.home.join}
      </Key>
      {wrong && <p role="alert">{t.home.badCode}</p>}
    </form>
  )

  return (
    <main className="home">
      <header>
        <MapArt map={mapOf({})} mixed />
        <h1>{t.title}</h1>
        <p>{t.home.tagline}</p>
      </header>
      <section>
        {install && <Key onClick={install}>{t.home.update}</Key>}
        <label className="field">
          {t.home.name}
          <input
            value={name}
            maxLength={NAME_LENGTH}
            placeholder={t.home.namePlaceholder}
            autoComplete="nickname"
            onChange={(event) => {
              setName(event.target.value)
              saveName(event.target.value)
            }}
          />
        </label>
        {invitation && joining}
        {resumables.map((game) => (
          <Key key={game.code} tone="black" onClick={() => resume(game)}>
            {game.code === SOLO ? t.home.resumeSolo : fill(t.home.resume, { code: game.code })}
          </Key>
        ))}
        <Key tone={invitation ? 'yellow' : 'red'} onClick={() => connect(playSolo(called))}>
          {t.home.solo}
        </Key>
        <Key onClick={() => connect(hostGame(called))}>{t.home.host}</Key>
        {!invitation && joining}
        <Preferences />
      </section>
    </main>
  )
}
