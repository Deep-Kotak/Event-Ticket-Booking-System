import bcrypt from 'bcrypt'
import type { PasswordHasher } from '../../application/password-hasher.js'

const BCRYPT_ROUNDS = 10

export class BcryptPasswordHasher implements PasswordHasher {
  async hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, BCRYPT_ROUNDS)
  }

  async compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash)
  }
}
