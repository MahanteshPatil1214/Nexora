import { describe, expect, it } from 'vitest'
import { getApiError, getFieldErrors } from './errors.js'

function apiError(status, data) {
  return { response: { status, data } }
}

describe('getApiError', () => {
  it('returns the backend message for 429 rate-limit responses', () => {
    expect(
      getApiError(
        apiError(429, {
          message: 'Too many failed sign-in attempts. Please try again in 15 minutes.',
        }),
      ),
    ).toBe('Too many failed sign-in attempts. Please try again in 15 minutes.')
  })

  it('prefers field errors and has dedicated messages for common statuses', () => {
    expect(
      getApiError(apiError(400, { message: 'Validation failed', fieldErrors: { title: 'Title is required' } })),
    ).toBe('Title is required')
    expect(getApiError(apiError(403, {}))).toBe('You do not have permission to perform this action.')
    expect(getApiError(apiError(403, { message: 'Forbidden' }))).toBe('Forbidden')
    expect(getApiError(apiError(413, {}))).toBe('The file is too large. The maximum size is 5 MB.')
    expect(getApiError(apiError(500, {}))).toBe('The server ran into a problem. Please try again.')
  })

  it('returns network and timeout fallbacks when there is no response', () => {
    expect(getApiError({ code: 'ECONNABORTED' })).toBe('The server took too long to respond. Please try again.')
    expect(getApiError(new Error('Network Error'))).toBe(
      'Unable to reach the server. Check your connection and try again.',
    )
  })

  it('extracts field errors for forms', () => {
    expect(getFieldErrors(apiError(400, { fieldErrors: { email: 'Invalid email' } }))).toEqual({
      email: 'Invalid email',
    })
    expect(getFieldErrors(new Error('no response'))).toEqual({})
  })
})
