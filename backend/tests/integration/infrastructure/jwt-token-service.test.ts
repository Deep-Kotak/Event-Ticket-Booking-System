import jwt from 'jsonwebtoken'
import { describe, expect, it } from 'vitest'
import { JwtTokenService } from '../../../src/infrastructure/auth/jwt-token-service.js'

const TEST_SECRET = 'test-secret-that-is-at-least-32-characters-long'

describe('JwtTokenService', () => {
  const tokenService = new JwtTokenService(TEST_SECRET, '1h')

  it('issues a token and verifies it back to userId and role', () => {
    const token = tokenService.issue({ userId: 7, role: 'ADMIN' })

    expect(tokenService.verify(token)).toEqual({ userId: 7, role: 'ADMIN' })
  })

  it('returns null for a tampered token', () => {
    const token = tokenService.issue({ userId: 7, role: 'USER' })
    const tampered = `${token.slice(0, -1)}x`

    expect(tokenService.verify(tampered)).toBeNull()
  })

  it('returns null for an expired token', () => {
    const expired = jwt.sign({ role: 'USER' }, TEST_SECRET, {
      subject: '7',
      expiresIn: -10,
    })

    expect(tokenService.verify(expired)).toBeNull()
  })
})
