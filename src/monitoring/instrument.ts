const dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN

const start = async (dsn: string) => {
  const [Sentry, { scrubBreadcrumb, scrubEvent }] = await Promise.all([import('@sentry/react'), import('./scrub.ts')])
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, urlQueryParams: false, httpBodies: [] },
    beforeSend: scrubEvent,
    beforeSendTransaction: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  })
}

// Without an address to report to, nothing is even loaded.
if (dsn) void start(dsn)
