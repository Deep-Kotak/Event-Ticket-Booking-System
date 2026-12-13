import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../../src/app.js'
import type { AuthService } from '../../../src/application/services/auth-service.js'
import { loadConfig } from '../../../src/config.js'
import { buildContainer } from '../../../src/container.js'
import { resetDatabase } from '../../support/reset-database.js'

const config = loadConfig()
const container = buildContainer(config)
const app = createApp({ authService: container.authService })

beforeEach(async () => {
  await resetDatabase(container.prisma)
})

afterAll(async () => {
  await container.prisma.$disconnect()
})

describe('POST /api/auth/register', () => {
  it('returns 201 with user and no password hash anywhere in the body', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      user: {
        id: 1,
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
      },
    })
    expect(JSON.stringify(response.body)).not.toContain('passwordHash')
    expect(JSON.stringify(response.body)).not.toContain('password123')
  })

  it('returns 400 VALIDATION_ERROR with details naming the invalid fields', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'not-an-email',
      password: 'short',
    })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
    const fields = response.body.error.details.map(
      (detail: { field: string }) => detail.field,
    )
    expect(fields).toContain('email')
    expect(fields).toContain('password')
  })

  it('returns 409 EMAIL_ALREADY_REGISTERED for a duplicate email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'alice@example.com',
      password: 'password456',
    })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('EMAIL_ALREADY_REGISTERED')
    expect(response.body.error.details).toBeUndefined()
  })

  it('returns 400 VALIDATION_ERROR for a malformed JSON body', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{bad json')

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
    expect(response.body.error.details).toEqual([
      { field: 'body', message: 'Must be valid JSON' },
    ])
  })

  it('returns 500 INTERNAL_ERROR with a generic message on unexpected errors', async () => {
    const failingAuthService = {
      register: async () => {
        throw new Error('database connection leaked password')
      },
      login: async () => {
        throw new Error('unexpected')
      },
    } as unknown as AuthService
    const stubApp = createApp({ authService: failingAuthService })

    const response = await request(stubApp).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    expect(response.status).toBe(500)
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong',
      },
    })
  })
})

describe('POST /api/auth/login', () => {
  it('returns 200 with a token and the user', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    const response = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    })

    expect(response.status).toBe(200)
    expect(response.body.token).toBeTypeOf('string')
    expect(response.body.user).toEqual({
      id: 1,
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    })
  })

  it('returns 401 INVALID_CREDENTIALS for a wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })

    const response = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrong-password',
    })

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS')
    expect(response.body.error.details).toBeUndefined()
  })
})
