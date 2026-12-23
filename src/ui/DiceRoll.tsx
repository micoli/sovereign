import { fill } from '../i18n/fill.ts'
import { useI18n } from '../i18n/language.ts'
import { useGame } from '../store/gameStore.ts'
import { Die } from './Die.tsx'
import { enamel } from './enamel.ts'
import { usePlayers } from './usePlayers.ts'

// The last dice thrown, above the panel, with what they cost each side.
export const DiceRoll = () => {
  const { t } = useI18n()
  const roll = useGame((state) => state.roll)
  const rolling = useGame((state) => state.rolling)
  const players = usePlayers()
  if (!roll || !players[roll.player] || !players[roll.defender]) return null
  const beaten = (own: readonly number[], other: readonly number[], ties: boolean) =>
    own.map((value, i) => i < other.length && (ties ? value <= other[i] : value < other[i]))
  const sides = [
    { player: roll.player, dice: roll.attack, lost: beaten(roll.attack, roll.defense, true), losses: roll.attackerLosses },
    { player: roll.defender, dice: roll.defense, lost: beaten(roll.defense, roll.attack, false), losses: roll.defenderLosses },
  ]
  return (
    <div className={`dice ${rolling ? 'rolling' : ''} ${roll.rolls > 1 ? 'long' : ''}`} key={roll.id}>
      {sides.map(({ player, dice, lost, losses }) => (
        <div key={player} className="throw">
          <div className="hand">
            {dice.map((value, i) => (
              <Die key={i} value={value} lost={lost[i] && !rolling} style={enamel(players[player].color, { '--d': i })} />
            ))}
          </div>
          {losses > 0 && <span className="losses">{fill(t.game.losses, { name: players[player].name, count: losses })}</span>}
        </div>
      ))}
    </div>
  )
}
