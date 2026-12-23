const CODE_LENGTH = 5
// No 0/O or 1/I, which are easy to misread when a code is read out loud.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export interface JoinTarget {
  code: string
  // Takes back the seat of a player who changed device.
  token: string | null
}

export const generateCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(CODE_LENGTH)), (byte) => ALPHABET[byte % ALPHABET.length]).join('')

export const isCode = (value: string) => value.length === CODE_LENGTH && [...value].every((character) => ALPHABET.includes(character))

// Accepts a bare code, an invitation link or a resume link.
export const parseJoin = (input: string): JoinTarget | null => {
  const text = input.trim()
  const bare = text.toUpperCase()
  if (isCode(bare)) return { code: bare, token: null }
  if (!URL.canParse(text)) return null
  const params = new URL(text).searchParams
  const code = params.get('join')?.toUpperCase() ?? ''
  return isCode(code) ? { code, token: params.get('resume') } : null
}

const linkTo = (params: Record<string, string>) => {
  const url = new URL(import.meta.env.BASE_URL, location.origin)
  url.search = new URLSearchParams(params).toString()
  return url.toString()
}

export const inviteLink = (code: string) => linkTo({ join: code })
export const resumeLink = (code: string, token: string) => linkTo({ join: code, resume: token })
