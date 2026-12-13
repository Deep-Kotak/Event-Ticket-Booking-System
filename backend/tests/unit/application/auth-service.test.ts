import { describe, expect, it } from 'vitest'
import {
  EmailAlreadyRegistered,
  InvalidCredentials,
} from '../../../src/application/errors.js'
import { AuthService } from '../../../src/application/services/auth-service.js'
import { InMemoryUserRepository } from '../../support/in-memory-user-repository.js'
import { FakePasswordHasher } from '../../support/fake-password-hasher.js'
import { FakeTokenService } from '../../support/fake-token-service.js'

function createAuthService() {
  const userRepository = new InMemoryUserRepository()
  const passwordHasher = new FakePasswordHasher()
  const tokenService = new FakeTokenService()
  const authService = new AuthService(
    userRepository,
    passwordHasher,
    tokenService,
  )
  return { authService, userRepository, tokenService }
}

describe('AuthService.register', () => {
  it('creates a USER with a hashed password and returns no hash', async () => {
    const { authService, userRepository } = createAuthService()

    const user = await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    expect(user).toEqual({
      id: 1,
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    })
    expect('passwordHash' in user).toBe(false)
    const saved = await userRepository.findByEmail('alice@example.com')
    expect(saved?.passwordHash).toBe('hashed:password123')
  })

  it('normalizes the email', async () => {
    const { authService } = createAuthService()

    const user = await authService.register({
      name: 'Alice',
      email: '  Alice@Example.COM  ',
      password: 'password123',
    })

    expect(user.email).toBe('alice@example.com')
  })

  it('ignores a role in the input', async () => {
    const { authService } = createAuthService()

    const user = await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
      role: 'ADMIN',
    } as Parameters<typeof authService.register>[0])

    expect(user.role).toBe('USER')
  })

  it('rejects a duplicate email in any letter case', async () => {
    const { authService } = createAuthService()
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    await expect(
      authService.register({
        name: 'Alice Two',
        email: 'ALICE@Example.COM',
        password: 'password456',
      }),
    ).rejects.toThrow(EmailAlreadyRegistered)
  })
})

describe('AuthService.login', () => {
  it('returns a token and the public user', async () => {
    const { authService, tokenService } = createAuthService()
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    const result = await authService.login({
      email: 'alice@example.com',
      password: 'password123',
    })

    expect(result.user).toEqual({
      id: 1,
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    })
    expect('passwordHash' in result.user).toBe(false)
    expect(tokenService.verify(result.token)).toEqual({
      userId: 1,
      role: 'USER',
    })
  })

  it('normalizes the email', async () => {
    const { authService } = createAuthService()
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    const result = await authService.login({
      email: '  ALICE@Example.COM  ',
      password: 'password123',
    })

    expect(result.user.email).toBe('alice@example.com')
  })

  it.each([
    {
      label: 'unknown email',
      email: 'nobody@example.com',
      password: 'password123',
    },
    {
      label: 'wrong password',
      email: 'alice@example.com',
      password: 'wrong-password',
    },
  ])('rejects $label with InvalidCredentials', async ({ email, password }) => {
    const { authService } = createAuthService()
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    await expect(authService.login({ email, password })).rejects.toThrow(
      InvalidCredentials,
    )
  })
})
