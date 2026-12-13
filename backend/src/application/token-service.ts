import type { Role } from './user-repository.js'

export type TokenPayload = {
  userId: number
  role: Role
}

export interface TokenService {
  issue(payload: TokenPayload): string
  verify(token: string): TokenPayload | null
}
