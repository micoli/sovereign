import type { Breadcrumb, Event } from '@sentry/react'

// An invitation carries the code of a game, and a resume link the token of a seat: whoever reads them can join, or take the seat.
export const withoutQuery = (url: string) => url.replace(/[?#].*$/, '')

const isUrl = (text: string) => /^(https?:)?\/\//.test(text) || text.startsWith('/')

const PARAMETERS = /\b(join|resume)=[^&\s"'#]+/g

// Every string a payload carries, whatever the field.
export const scrub = <T>(value: T, seen = new WeakSet<object>()): T => {
  if (typeof value === 'string') return (isUrl(value) ? withoutQuery(value) : value.replace(PARAMETERS, '$1=…')) as T
  if (typeof value !== 'object' || value === null || seen.has(value)) return value
  seen.add(value)
  const record = value as Record<string, unknown>
  for (const key of Object.keys(record)) record[key] = scrub(record[key], seen)
  return value
}

export const scrubEvent = <T extends Event>(event: T): T => scrub(event)
export const scrubBreadcrumb = (breadcrumb: Breadcrumb): Breadcrumb => scrub(breadcrumb)
