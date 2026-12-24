import type { SavedGame } from '@micoli/p2p-game'
import type { GameProtocol } from '../match/protocol.ts'

type Saved = SavedGame<GameProtocol>

const shifted = (saved: Saved, by: number): Saved => ({ ...saved, replica: { ...saved.replica, epoch: saved.replica.epoch + by } })

// A resumed host runs one epoch after its save, as does a guest that took over: the highest wins, and a tie leaves two hosts.
export const aheadOfSuccessor = (saved: Saved) => shifted(saved, 1)
export const behindSuccessor = (saved: Saved) => shifted(saved, -1)
