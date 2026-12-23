import { expect, it } from 'vitest'
import { scrub } from './scrub.ts'

it('removes game codes and seat tokens from everything that is reported', () => {
  const event: Record<string, unknown> = {
    request: { url: 'https://x.io/sovereign/?join=ABCDE&resume=secret' },
    breadcrumbs: [{ data: { to: '/?join=ABCDE' } }, { message: 'opened join=ABCDE&resume=secret today' }],
    count: 3,
  }
  event.self = event
  expect(scrub(event)).toMatchObject({ request: { url: 'https://x.io/sovereign/' }, count: 3 })
  expect(JSON.stringify([event.request, event.breadcrumbs])).not.toMatch(/ABCDE|secret/)
})
