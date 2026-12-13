import type { Clock } from '../../application/clock.js'
import type { EventRepository } from '../../application/event-repository.js'
import type { PasswordHasher } from '../../application/password-hasher.js'
import type { Role, UserRepository } from '../../application/user-repository.js'

export type SeedAccount = {
  name: string
  email: string
  password: string
}

export type SeedDependencies = {
  userRepository: UserRepository
  eventRepository: EventRepository
  passwordHasher: PasswordHasher
  clock: Clock
  accounts: {
    admin: SeedAccount
    demoUser: SeedAccount
  }
}

export type SeedSummary = {
  usersCreated: number
  eventsCreated: number
}

export async function runSeed(deps: SeedDependencies): Promise<SeedSummary> {
  const usersCreated = await seedAccounts(deps)
  return { usersCreated, eventsCreated: 0 }
}

async function seedAccounts(deps: SeedDependencies): Promise<number> {
  const entries: { account: SeedAccount; role: Role }[] = [
    { account: deps.accounts.admin, role: 'ADMIN' },
    { account: deps.accounts.demoUser, role: 'USER' },
  ]
  let created = 0
  for (const { account, role } of entries) {
    const email = account.email.trim().toLowerCase()
    const existing = await deps.userRepository.findByEmail(email)
    if (existing) {
      continue
    }
    const passwordHash = await deps.passwordHasher.hash(account.password)
    await deps.userRepository.create({
      name: account.name,
      email,
      passwordHash,
      role,
    })
    created += 1
  }
  return created
}
