import jwt from 'jsonwebtoken'
import type {
  TokenPayload,
  TokenService,
} from '../../application/token-service.js'
import type { Role } from '../../application/user-repository.js'

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  issue(payload: TokenPayload): string {
    return jwt.sign({ role: payload.role }, this.secret, {
      subject: String(payload.userId),
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    })
  }

  verify(token: string): TokenPayload | null {
    try {
      const decoded = jwt.verify(token, this.secret)
      if (typeof decoded === 'string' || !decoded.sub) {
        return null
      }
      const userId = Number(decoded.sub)
      const role = decoded.role as Role | undefined
      if (!Number.isInteger(userId) || (role !== 'USER' && role !== 'ADMIN')) {
        return null
      }
      return { userId, role }
    } catch {
      return null
    }
  }
}
