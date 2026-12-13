import { describe, expect, it } from 'vitest'
import { EmailAlreadyRegistered } from '../../../src/application/errors.js'
import type { UserRepository } from '../../../src/application/user-repository.js'

export function runUserRepositoryContract(
  createRepository: () => Promise<UserRepository> | UserRepository,
): void {
  describe('UserRepository contract', () => {
    it('saves a user and finds it by email', async () => {
      const repository = await createRepository()

      const created = await repository.create({
        name: 'Alice',
        email: 'alice@example.com',
        passwordHash: 'hashed:secret',
        role: 'USER',
      })
      const found = await repository.findByEmail('alice@example.com')

      expect(created.id).toBeTypeOf('number')
      expect(found).toEqual(created)
    })

    it('returns null when finding an unknown email', async () => {
      const repository = await createRepository()

      const found = await repository.findByEmail('nobody@example.com')

      expect(found).toBeNull()
    })

    it('rejects a duplicate email with EmailAlreadyRegistered', async () => {
      const repository = await createRepository()
      await repository.create({
        name: 'Alice',
        email: 'alice@example.com',
        passwordHash: 'hashed:secret',
        role: 'USER',
      })

      await expect(
        repository.create({
          name: 'Alice Two',
          email: 'alice@example.com',
          passwordHash: 'hashed:other',
          role: 'USER',
        }),
      ).rejects.toThrow(EmailAlreadyRegistered)
    })
  })
}
