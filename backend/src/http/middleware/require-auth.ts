import type { NextFunction, Request, Response } from 'express'
import { AuthenticationRequired } from '../../application/errors.js'
import type {
  TokenPayload,
  TokenService,
} from '../../application/token-service.js'

export function requireAuth(tokenService: TokenService) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.header('authorization')
    if (!header || !header.startsWith('Bearer ')) {
      throw new AuthenticationRequired()
    }
    const token = header.slice('Bearer '.length).trim()
    const payload = token ? tokenService.verify(token) : null
    if (!payload) {
      throw new AuthenticationRequired()
    }
    res.locals.auth = payload
    next()
  }
}

export function getAuth(res: Response): TokenPayload {
  return res.locals.auth as TokenPayload
}
