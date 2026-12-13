import { z } from 'zod'
import { BcryptPasswordHasher } from '../src/infrastructure/auth/bcrypt-password-hasher.js'
import { createPrismaClient } from '../src/infrastructure/prisma/prisma-client.js'
import { PrismaEventRepository } from '../src/infrastructure/prisma/prisma-event-repository.js'
import { PrismaUserRepository } from '../src/infrastructure/prisma/prisma-user-repository.js'
import { runSeed } from '../src/infrastructure/prisma/seed.js'
import { SystemClock } from '../src/infrastructure/system-clock.js'

const seedEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  ADMIN_EMAIL: z.string().email('ADMIN_EMAIL must be a valid email'),
  ADMIN_PASSWORD: z.string().min(1, 'ADMIN_PASSWORD is required'),
  ADMIN_NAME: z.string().min(1, 'ADMIN_NAME is required'),
  DEMO_USER_EMAIL: z
    .string()
    .email('DEMO_USER_EMAIL must be a valid email'),
  DEMO_USER_PASSWORD: z.string().min(1, 'DEMO_USER_PASSWORD is required'),
  DEMO_USER_NAME: z.string().min(1, 'DEMO_USER_NAME is required'),
})

function loadSeedEnv() {
  const result = seedEnvSchema.safeParse(process.env)
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ')
    throw new Error(`Invalid seed environment: ${issues}`)
  }
  return result.data
}

async function main() {
  const env = loadSeedEnv()
  const prisma = createPrismaClient(env.DATABASE_URL)
  try {
    const summary = await runSeed({
      userRepository: new PrismaUserRepository(prisma),
      eventRepository: new PrismaEventRepository(prisma),
      passwordHasher: new BcryptPasswordHasher(),
      clock: new SystemClock(),
      accounts: {
        admin: {
          name: env.ADMIN_NAME,
          email: env.ADMIN_EMAIL,
          password: env.ADMIN_PASSWORD,
        },
        demoUser: {
          name: env.DEMO_USER_NAME,
          email: env.DEMO_USER_EMAIL,
          password: env.DEMO_USER_PASSWORD,
        },
      },
    })
    console.log('Seed completed:', summary)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
