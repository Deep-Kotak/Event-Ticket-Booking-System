export type Role = 'USER' | 'ADMIN'

export type User = {
  id: number
  name: string
  email: string
  role: Role
}

export type FieldError = {
  field: string
  message: string
}

export type ApiErrorBody = {
  error: {
    code: string
    message: string
    details?: FieldError[]
  }
}

export type LoginResponse = {
  token: string
  user: User
}
