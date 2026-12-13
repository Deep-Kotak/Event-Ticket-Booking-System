import { EmailAlreadyRegistered } from '../../src/application/errors.js'
import type {
  Role,
  UserRecord,
  UserRepository,
} from '../../src/application/user-repository.js'

export class InMemoryUserRepository implements UserRepository {
  private readonly users: UserRecord[] = []
  private nextId = 1

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((user) => user.email === email) ?? null
  }

  async create(data: {
    name: string
    email: string
    passwordHash: string
    role: Role
  }): Promise<UserRecord> {
    if (this.users.some((user) => user.email === data.email)) {
      throw new EmailAlreadyRegistered(data.email)
    }
    const record: UserRecord = {
      id: this.nextId++,
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role,
    }
    this.users.push(record)
    return record
  }
}
