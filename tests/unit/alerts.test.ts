import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { _resetAlerts, sendAlert } from '@/lib/alerts'

const fetchMock = vi.fn()

beforeEach(() => {
  _resetAlerts()
  fetchMock.mockReset().mockResolvedValue({ ok: true })
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('ALERT_WEBHOOK_URL', 'https://hooks.example/abc')
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('sendAlert', () => {
  it('does nothing without a webhook URL', async () => {
    vi.stubEnv('ALERT_WEBHOOK_URL', '')
    await expect(sendAlert('x')).resolves.toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts a Slack/Discord-compatible message', async () => {
    await expect(sendAlert('Payment failed', { tran_id: 'T1', empty: '' })).resolves.toBe(true)
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body)
    expect(body.text).toContain('Payment failed')
    expect(body.text).toContain('tran_id: T1')
    expect(body.text).not.toContain('empty')
    expect(body.content).toBe(body.text)
  })

  it('deduplicates the same alert within the window and caps the total', async () => {
    await sendAlert('same')
    await sendAlert('same')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    for (let i = 0; i < 30; i++) await sendAlert(`distinct ${i}`)
    expect(fetchMock).toHaveBeenCalledTimes(20)
  })

  it('never throws when the webhook is down', async () => {
    fetchMock.mockRejectedValue(new Error('down'))
    await expect(sendAlert('boom')).resolves.toBe(false)
  })
})
