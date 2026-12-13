import { EmailAlreadyRegistered, InvalidCredentials } from '../errors.js'
import type { PasswordHasher } from '../password-hasher.js'
import type { TokenService } from '../token-service.js'
import type { Role, UserRecord, UserRepository } from '../user-repository.js'

export type PublicUser = {
  id: number
  name: string
  email: string
  role: Role
}

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async register(input: {
    name: string
    email: string
    password: string
  }): Promise<PublicUser> {
    const email = normalizeEmail(input.email)
    const existing = await this.userRepository.findByEmail(email)
    if (existing) {
      throw new EmailAlreadyRegistered(email)
    }
    const passwordHash = await this.passwordHasher.hash(input.password)
    const user = await this.userRepository.create({
      name: input.name,
      email,
      passwordHash,
      role: 'USER',
    })
    return toPublicUser(user)
  }

  async login(input: {
    email: string
    password: string
  }): Promise<{ token: string; user: PublicUser }> {
    const user = await this.userRepository.findByEmail(
      normalizeEmail(input.email),
    )
    if (!user) {
      throw new InvalidCredentials()
    }
    const matches = await this.passwordHasher.compare(
      input.password,
      user.passwordHash,
    )
    if (!matches) {
      throw new InvalidCredentials()
    }
    const token = this.tokenService.issue({ userId: user.id, role: user.role })
    return { token, user: toPublicUser(user) }
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  }
}
