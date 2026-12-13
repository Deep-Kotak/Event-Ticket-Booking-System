import type { Request, Response } from 'express'
import type { AuthService } from '../../application/services/auth-service.js'
import { loginSchema, registerSchema } from '../schemas/auth-schemas.js'

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = registerSchema.parse(req.body)
    const user = await this.authService.register(input)
    res.status(201).json({ user })
  }

  login = async (req: Request, res: Response): Promise<void> => {
    const input = loginSchema.parse(req.body)
    const result = await this.authService.login(input)
    res.status(200).json(result)
  }
}
