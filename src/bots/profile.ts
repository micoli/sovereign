export const DIFFICULTIES = ['easy', 'normal', 'hard'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export const TEMPERS = ['expansive', 'careful', 'vengeful'] as const
export type Temper = (typeof TEMPERS)[number]

export interface BotProfile {
  difficulty: Difficulty
  temper: Temper
}

export interface Tuning {
  // Lowest chance of conquest at which an assault is worth starting.
  boldness: number
  // Share of random noise in every judgement.
  noise: number
  // Most assaults in a turn.
  assaults: number
  // Weights against a mere territory: completing a region, breaking one, taking a capital.
  region: number
  denial: number
  capital: number
  // What each army expected to be lost costs.
  thrift: number
  // Added to the boldness once a territory has been conquered this turn.
  restraint: number
  // Reinforces any border and never transfers.
  careless: boolean
  // Judges the odds again after each roll instead of fighting to exhaustion.
  stepwise: boolean
  // Share of the armies that follow a conquest when both sides stay exposed.
  follow: number
  // How much the last aggressor is preferred as a target.
  grudge: number
  // Share of the reinforcements kept to guard the own capital when it is threatened.
  guard: number
}

const BASE = { grudge: 1, region: 1.2, denial: 0.8, capital: 1, thrift: 0, restraint: 0, follow: 0.8, careless: false, stepwise: false }

const BY_DIFFICULTY: Record<Difficulty, Tuning> = {
  easy: { ...BASE, boldness: 0.45, noise: 1, assaults: 3, guard: 0, careless: true },
  normal: { ...BASE, boldness: 0.55, noise: 0.5, assaults: 4, guard: 0.25 },
  // Regions, denial and restraint come from a random search against normal bots.
  hard: {
    ...BASE,
    region: 0.8,
    denial: 0.75,
    thrift: 0.1,
    restraint: 0.05,
    follow: 0.95,
    boldness: 0.72,
    noise: 0,
    assaults: 24,
    guard: 0.4,
    stepwise: true,
  },
}

export const tuningOf = ({ difficulty, temper }: BotProfile): Tuning => {
  const base = BY_DIFFICULTY[difficulty]
  if (temper === 'expansive') return { ...base, boldness: base.boldness - 0.07, assaults: base.assaults + 1 }
  if (temper === 'careful') return { ...base, boldness: base.boldness + 0.1, guard: base.guard + 0.15 }
  return { ...base, grudge: 1.6 }
}
