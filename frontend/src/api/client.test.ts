import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest, setSessionExpiredHandler } from './client'

describe('apiRequest', () => {
  afterEach(() => {
    setSessionExpiredHandler(null)
    vi.unstubAllGlobals()
  })

  it('sends the Bearer header when a token is given', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await apiRequest('/api/events', { token: 'jwt-token-123' })

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/events',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-token-123',
        }),
      }),
    )
  })

  it('throws ApiError with code and details for an error response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input',
            details: [{ field: 'email', message: 'Invalid email' }],
          },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    const error = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { email: 'bad' },
    }).catch((err: unknown) => err)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid input',
      details: [{ field: 'email', message: 'Invalid email' }],
    })
  })

  it('calls the session-expired handler on 401 when a token was sent', async () => {
    const onExpired = vi.fn()
    setSessionExpiredHandler(onExpired)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: 'UNAUTHORIZED', message: 'Token expired' },
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )

    await expect(
      apiRequest('/api/bookings/me', { token: 'expired-token' }),
    ).rejects.toBeInstanceOf(ApiError)
    expect(onExpired).toHaveBeenCalledTimes(1)
  })

  it('does not call the session-expired handler on 401 without a token', async () => {
    const onExpired = vi.fn()
    setSessionExpiredHandler(onExpired)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' },
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )

    await expect(
      apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email: 'a@b.com', password: 'wrong' },
      }),
    ).rejects.toBeInstanceOf(ApiError)
    expect(onExpired).not.toHaveBeenCalled()
  })
})
