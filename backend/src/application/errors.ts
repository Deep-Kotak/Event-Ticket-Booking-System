import { DomainError } from '../domain/errors.js'

export class EmailAlreadyRegistered extends DomainError {
  constructor(email: string) {
    super('EMAIL_ALREADY_REGISTERED', `Email ${email} is already registered`)
  }
}

export class InvalidCredentials extends DomainError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Invalid email or password')
  }
}
