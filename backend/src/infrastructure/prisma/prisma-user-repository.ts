import type { PrismaClient } from '../../../generated/prisma/client.js'
import { EmailAlreadyRegistered } from '../../application/errors.js'
import type {
  Role,
  UserRecord,
  UserRepository,
} from '../../application/user-repository.js'
import { isUniqueConstraintViolation } from './prisma-errors.js'

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { email } })
    return row ? toUserRecord(row) : null
  }

  async create(data: {
    name: string
    email: string
    passwordHash: string
    role: Role
  }): Promise<UserRecord> {
    try {
      const row = await this.prisma.user.create({ data })
      return toUserRecord(row)
    } catch (error) {
      if (isUniqueConstraintViolation(error, 'email')) {
        throw new EmailAlreadyRegistered(data.email)
      }
      throw error
    }
  }
}

function toUserRecord(row: {
  id: number
  name: string
  email: string
  passwordHash: string
  role: Role
}): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    role: row.role,
  }
}
