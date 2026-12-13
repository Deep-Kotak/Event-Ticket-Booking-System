import type {
  TokenPayload,
  TokenService,
} from '../../src/application/token-service.js'

export class FakeTokenService implements TokenService {
  private readonly issued = new Map<string, TokenPayload>()

  issue(payload: TokenPayload): string {
    const token = `fake-token:${payload.userId}:${payload.role}`
    this.issued.set(token, payload)
    return token
  }

  verify(token: string): TokenPayload | null {
    return this.issued.get(token) ?? null
  }
}
