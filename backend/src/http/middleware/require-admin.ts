import type { NextFunction, Request, Response } from 'express'
import { AdminRequired } from '../../application/errors.js'
import { getAuth } from './require-auth.js'

export function requireAdmin(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  const { role } = getAuth(res)
  if (role !== 'ADMIN') {
    throw new AdminRequired()
  }
  next()
}
