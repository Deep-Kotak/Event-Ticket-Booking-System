import { Router } from 'express'
import type { EventService } from '../../application/services/event-service.js'
import type { TokenService } from '../../application/token-service.js'
import { EventController } from '../controllers/event-controller.js'
import { requireAdmin } from '../middleware/require-admin.js'
import { requireAuth } from '../middleware/require-auth.js'

export function createEventRouter(
  eventService: EventService,
  tokenService: TokenService,
): Router {
  const router = Router()
  const controller = new EventController(eventService)
  const authenticate = requireAuth(tokenService)

  router.get('/', authenticate, controller.list)
  router.get('/search', authenticate, controller.search)
  router.post('/', authenticate, requireAdmin, controller.create)
  router.put('/:id', authenticate, requireAdmin, controller.update)
  router.delete('/:id', authenticate, requireAdmin, controller.delete)
  router.post('/:id/add-seats', authenticate, requireAdmin, controller.addSeats)

  return router
}
