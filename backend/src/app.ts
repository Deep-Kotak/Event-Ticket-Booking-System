import express, { type Express } from 'express'
import type { AuthService } from './application/services/auth-service.js'
import { errorHandler } from './http/middleware/error-handler.js'
import { createAuthRouter } from './http/routes/auth-routes.js'

export function createApp(dependencies: { authService: AuthService }): Express {
  const app = express()

  app.use(express.json())
  app.use('/api/auth', createAuthRouter(dependencies.authService))
  app.use(errorHandler)

  return app
}
