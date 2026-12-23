import { MAX_PLAYERS } from '../content/ruleset.ts'
import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { MAX_ROUNDS, TURN_SECONDS } from '../match/constants.ts'
import type { Snapshot } from '../match/types.ts'
import { act, leave, useGame } from '../store/gameStore.ts'
import { Choice } from './Choice.tsx'
import { ColorPicker } from './ColorPicker.tsx'
import { Key } from './Key.tsx'
import { SeatRow } from './SeatRow.tsx'
import { openDrawer } from './table.ts'

export const Lobby = ({ live }: { live: Snapshot }) => {
  const { t } = useI18n()
  const connection = useGame((state) => state.connection)
  const { settings, seats, selfId, host } = live
  const controls = connection?.session.controls
  const code = connection?.code
  const self = seats.find((seat) => seat.id === selfId)
  const players = seats.filter((seat) => seat.color !== null)
  const spectators = seats.filter((seat) => seat.color === null)
  const everyoneReady = players.length >= 2 && players.every((seat) => seat.bot || seat.ready || seat.id === host)
  return (
    <main className="lobby">
      <header>
        <h1>{code ?? t.lobby.solo}</h1>
        {code && <Key onClick={() => openDrawer('invite')}>{t.lobby.invite}</Key>}
      </header>
      <section>
        <h2>
          {t.lobby.players} {players.length}/{MAX_PLAYERS}
        </h2>
        <ul className="seats">
          {players.map((seat) => (
            <SeatRow key={seat.id} seat={seat} self={seat.id === selfId} host={seat.id === host} controls={controls} />
          ))}
        </ul>
        {controls && players.length < MAX_PLAYERS && (
          <button
            type="button"
            className="add"
            onClick={() => controls.addBot(players.findLast((seat) => seat.bot)?.bot?.difficulty ?? 'normal')}
          >
            + {t.lobby.addBot}
          </button>
        )}
        {spectators.length > 0 && (
          <p>
            {t.lobby.spectators} : {spectators.map((seat) => seat.name).join(', ')}
          </p>
        )}
        {self?.color != null && <ColorPicker seats={seats} own={self.color} />}
        <div className="settings">
          <Choice
            label={t.lobby.turnSeconds}
            disabled={!controls}
            value={settings.turnSeconds}
            options={TURN_SECONDS.map((value) => ({
              value,
              text: value === null ? t.lobby.noClock : fill(t.lobby.seconds, { count: value }),
            }))}
            onChange={(turnSeconds) => controls?.configure({ turnSeconds })}
          />
          <Choice
            label={t.lobby.rounds}
            disabled={!controls}
            value={settings.maxRounds}
            options={MAX_ROUNDS.map((value) => ({ value, text: value === null ? t.lobby.autoRounds : String(value) }))}
            onChange={(maxRounds) => controls?.configure({ maxRounds })}
          />
          <label className="choice">
            <span>{t.lobby.botSpeed}</span>
            <input
              type="checkbox"
              checked={settings.fastBots}
              disabled={!controls}
              onChange={(event) => controls?.configure({ fastBots: event.target.checked })}
            />
          </label>
        </div>
      </section>
      <footer>
        {!controls && <p>{t.lobby.waitingHost}</p>}
        {controls && !everyoneReady && <p>{t.lobby.needPlayers}</p>}
        <div className="keys">
          <Key tone="black" onClick={leave}>
            {t.lobby.leave}
          </Key>
          {controls ? (
            <Key tone="red" disabled={!everyoneReady} onClick={() => controls.start()}>
              {t.lobby.start}
            </Key>
          ) : (
            <Key tone="red" disabled={self?.color == null} onClick={() => act({ kind: 'ready', ready: !self?.ready })}>
              {self?.ready ? t.lobby.notReady : t.lobby.ready}
            </Key>
          )}
        </div>
      </footer>
    </main>
  )
}
