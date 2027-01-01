import { beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import api, { REFRESH_TOKEN_KEY, TOKEN_KEY, USER_KEY } from './client.js'

function authHeader(config) {
  return config.headers?.Authorization ?? config.headers?.get?.('Authorization')
}

function response(config, data, status = 200) {
  return { data, status, statusText: 'OK', headers: {}, config, request: {} }
}

function unauthorized(config) {
  return new axios.AxiosError(
    'Request failed with status code 401',
    'ERR_BAD_REQUEST',
    config,
    null,
    {
      status: 401,
      statusText: 'Unauthorized',
      headers: {},
      config,
      data: { message: 'Unauthorized' },
    },
  )
}

function storeSession() {
  localStorage.setItem(TOKEN_KEY, 'old-token')
  localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh-1')
  localStorage.setItem(USER_KEY, JSON.stringify({ email: 'old@example.com', role: 'REQUESTER' }))
}

function refreshedData() {
  return {
    token: 'new-token',
    refreshToken: 'refresh-2',
    user: { email: 'new@example.com', role: 'REQUESTER' },
  }
}

describe('api client', () => {
  beforeEach(() => {
    localStorage.clear()
    api.defaults.adapter = undefined
  })

  it('refreshes an expired access token, retries the request and stores rotated tokens', async () => {
    storeSession()
    const refreshCall = vi.spyOn(axios, 'post').mockResolvedValue({ data: refreshedData() })
    const seenAuth = []
    api.defaults.adapter = async (config) => {
      const auth = authHeader(config)
      seenAuth.push(auth)
      if (auth === 'Bearer old-token') throw unauthorized(config)
      return response(config, { ok: true })
    }
    const refreshedEvents = []
    const listener = (event) => refreshedEvents.push(event.detail)
    window.addEventListener('nexora:session-refreshed', listener)

    try {
      const result = await api.get('/auth/me')

      expect(result.data).toEqual({ ok: true })
      expect(refreshCall).toHaveBeenCalledTimes(1)
      expect(refreshCall).toHaveBeenCalledWith('/api/auth/refresh', { refreshToken: 'refresh-1' })
      expect(seenAuth).toEqual(['Bearer old-token', 'Bearer new-token'])
      expect(localStorage.getItem(TOKEN_KEY)).toBe('new-token')
      expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('refresh-2')
      expect(JSON.parse(localStorage.getItem(USER_KEY))).toEqual({
        email: 'new@example.com',
        role: 'REQUESTER',
      })
      expect(refreshedEvents).toHaveLength(1)
      expect(refreshedEvents[0].token).toBe('new-token')
    } finally {
      window.removeEventListener('nexora:session-refreshed', listener)
    }
  })

  it('shares one refresh request across concurrent 401 responses', async () => {
    storeSession()
    let resolveRefresh
    const pendingRefresh = new Promise((resolve) => {
      resolveRefresh = resolve
    })
    const refreshCall = vi.spyOn(axios, 'post').mockReturnValue(pendingRefresh)
    let oldTokenRequests = 0
    const retried = []
    api.defaults.adapter = async (config) => {
      const auth = authHeader(config)
      if (auth === 'Bearer old-token') {
        oldTokenRequests++
        throw unauthorized(config)
      }
      retried.push(`${config.url} ${auth}`)
      return response(config, { url: config.url })
    }

    const requests = [api.get('/requests'), api.get('/users')]
    await vi.waitFor(() => expect(oldTokenRequests).toBe(2))
    // Let both response interceptors reach the shared refresh promise before
    // resolving it.
    await new Promise((resolve) => setTimeout(resolve, 0))
    resolveRefresh({ data: refreshedData() })

    const [requestsResult, usersResult] = await Promise.all(requests)

    expect(requestsResult.data).toEqual({ url: '/requests' })
    expect(usersResult.data).toEqual({ url: '/users' })
    expect(refreshCall).toHaveBeenCalledTimes(1)
    expect(retried.sort()).toEqual(['/requests Bearer new-token', '/users Bearer new-token'])
  })

  it('clears the stored session when the refresh token is rejected', async () => {
    storeSession()
    vi.spyOn(axios, 'post').mockRejectedValue(new Error('refresh failed'))
    api.defaults.adapter = async (config) => {
      throw unauthorized(config)
    }

    await expect(api.get('/auth/me')).rejects.toMatchObject({ response: { status: 401 } })

    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
    expect(localStorage.getItem(USER_KEY)).toBeNull()
  })

  it('clears the session without calling refresh when no refresh token exists', async () => {
    localStorage.setItem(TOKEN_KEY, 'old-token')
    const refreshCall = vi.spyOn(axios, 'post')
    api.defaults.adapter = async (config) => {
      throw unauthorized(config)
    }

    await expect(api.get('/auth/me')).rejects.toMatchObject({ response: { status: 401 } })

    expect(refreshCall).not.toHaveBeenCalled()
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('does not try to refresh on failed login or pass through 429 messages', async () => {
    const refreshCall = vi.spyOn(axios, 'post')
    api.defaults.adapter = async (config) => {
      throw new axios.AxiosError(
        'Request failed with status code 429',
        'ERR_BAD_REQUEST',
        config,
        null,
        {
          status: 429,
          statusText: 'Too Many Requests',
          headers: { 'retry-after': '60' },
          config,
          data: { status: 429, message: 'Too many authentication requests. Please try again later.' },
        },
      )
    }

    await expect(api.post('/auth/login', { email: 'a@example.com', password: 'x' })).rejects.toMatchObject({
      response: {
        status: 429,
        data: { message: 'Too many authentication requests. Please try again later.' },
      },
    })

    expect(refreshCall).not.toHaveBeenCalled()
  })
})
