import { readLocal, readTab, writeLocal, writeTab } from './storage.ts'

interface LastSeat {
  code: string
  token: string
}

// Held until the tab closes, to tell the other tabs that somebody sits there. False when another tab does already.
const occupy = (token: string) =>
  new Promise<boolean>((resolve) => {
    if (!globalThis.navigator?.locks) return resolve(false)
    navigator.locks
      .request(`sovereign.seat.${token}`, { ifAvailable: true }, (lock) => {
        resolve(lock !== null)
        return lock ? new Promise<void>(() => {}) : undefined
      })
      .catch(() => resolve(false))
  })

// The token lives in the tab and survives a reload, so two tabs of one browser are two players.
export const tokenFor = (code: string, preferred: string | null = null) => {
  const token = preferred ?? readTab(`token.${code}`) ?? crypto.randomUUID()
  writeTab(`token.${code}`, token)
  return token
}

export const rememberSeat = (seat: LastSeat) => {
  writeLocal('seat', JSON.stringify(seat))
  void occupy(seat.token)
}

const lastSeat = (): LastSeat | null => {
  try {
    return JSON.parse(readLocal('seat') ?? 'null')
  } catch {
    return null
  }
}

// A new tab takes back the last seat of this browser, unless another tab still sits there.
export const adoptLastSeat = async () => {
  const seat = lastSeat()
  if (!seat || readTab(`token.${seat.code}`)) return
  if (await occupy(seat.token)) writeTab(`token.${seat.code}`, seat.token)
}
