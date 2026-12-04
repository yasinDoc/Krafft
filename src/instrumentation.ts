import type { Instrumentation } from 'next'

/**
 * Every uncaught server error (pages, actions, route handlers) is logged as
 * structured JSON (picked up by Vercel logs / a log drain) and, if
 * ALERT_WEBHOOK_URL is set, posted to Slack/Discord (rate-limited).
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const err = error as Error & { digest?: string }
  const entry = {
    level: 'error',
    msg: err.message,
    digest: err.digest,
    path: request.path,
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
    stack: err.stack?.split('\n').slice(0, 6).join('\n'),
  }
  console.error(JSON.stringify(entry))

  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { sendAlert } = await import('@/lib/alerts')
    await sendAlert(
      'Server error',
      { message: err.message, route: `${request.method} ${context.routePath}`, digest: err.digest },
      { key: `${context.routePath}:${err.message}` },
    )
  }
}
