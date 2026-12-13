import { describe, expect, it } from 'vitest'
import { BcryptPasswordHasher } from '../../../src/infrastructure/auth/bcrypt-password-hasher.js'

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher()

  it('hashes a password and matches the original plain text', async () => {
    const hash = await hasher.hash('my-secret-password')

    expect(hash).not.toBe('my-secret-password')
    await expect(hasher.compare('my-secret-password', hash)).resolves.toBe(
      true,
    )
  })

  it('returns false when comparing a wrong password', async () => {
    const hash = await hasher.hash('my-secret-password')

    await expect(hasher.compare('wrong-password', hash)).resolves.toBe(false)
  })
})
