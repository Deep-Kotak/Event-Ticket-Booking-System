import { Router } from 'express'
import type { AuthService } from '../../application/services/auth-service.js'
import { AuthController } from '../controllers/auth-controller.js'

export function createAuthRouter(authService: AuthService): Router {
  const router = Router()
  const controller = new AuthController(authService)

  router.post('/register', controller.register)
  router.post('/login', controller.login)

  return router
}
