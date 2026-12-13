import { AuthService } from './application/services/auth-service.js'
import type { AppConfig } from './config.js'
import { BcryptPasswordHasher } from './infrastructure/auth/bcrypt-password-hasher.js'
import { JwtTokenService } from './infrastructure/auth/jwt-token-service.js'
import { createPrismaClient } from './infrastructure/prisma/prisma-client.js'
import { PrismaUserRepository } from './infrastructure/prisma/prisma-user-repository.js'

export function buildContainer(config: AppConfig) {
  const prisma = createPrismaClient(config.DATABASE_URL)
  const userRepository = new PrismaUserRepository(prisma)
  const passwordHasher = new BcryptPasswordHasher()
  const tokenService = new JwtTokenService(
    config.JWT_SECRET,
    config.JWT_EXPIRES_IN,
  )
  const authService = new AuthService(
    userRepository,
    passwordHasher,
    tokenService,
  )

  return { prisma, authService }
}
