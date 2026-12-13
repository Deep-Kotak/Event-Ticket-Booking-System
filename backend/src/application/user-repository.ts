export type Role = 'USER' | 'ADMIN'

export type UserRecord = {
  id: number
  name: string
  email: string
  passwordHash: string
  role: Role
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>
  create(data: {
    name: string
    email: string
    passwordHash: string
    role: Role
  }): Promise<UserRecord>
}
