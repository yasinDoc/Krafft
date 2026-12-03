import type { Instrumentation } from 'next'

/**
 * Structured logging for every uncaught server error (pages, actions, route
 * handlers). Vercel/your log drain picks these up. To add Sentry later, call
 * Sentry.captureRequestError here.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const err = error as Error & { digest?: string }
  console.error(
    JSON.stringify({
      level: 'error',
      msg: err.message,
      digest: err.digest,
      path: request.path,
      method: request.method,
      routePath: context.routePath,
      routeType: context.routeType,
      stack: err.stack?.split('\n').slice(0, 6).join('\n'),
    }),
  )
}
