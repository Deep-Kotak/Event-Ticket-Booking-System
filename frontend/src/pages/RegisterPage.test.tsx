import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as authApi from '../api/auth-api'
import { ApiError } from '../api/client'
import { AuthProvider } from '../auth/AuthContext'
import { RegisterPage } from './RegisterPage'

vi.mock('../api/auth-api', () => ({
  login: vi.fn(),
  register: vi.fn(),
}))

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows VALIDATION_ERROR details next to the matching fields', async () => {
    vi.mocked(authApi.register).mockRejectedValueOnce(
      new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', [
        { field: 'email', message: 'Invalid email' },
        { field: 'password', message: 'Password must be at least 8 characters' },
      ]),
    )
    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Asha' },
    })
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'bad-email' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'short' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Register' }))

    expect(await screen.findByText('Invalid email')).toBeTruthy()
    expect(
      screen.getByText('Password must be at least 8 characters'),
    ).toBeTruthy()
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe(
      'true',
    )
    expect(screen.getByLabelText('Password').getAttribute('aria-invalid')).toBe(
      'true',
    )
  })
})
