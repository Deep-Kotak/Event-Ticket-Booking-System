import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'

function AuthProbe() {
  const { user, token, logout } = useAuth()

  return (
    <div>
      <span>{user ? `${user.name} (${token})` : 'Logged out'}</span>
      <button type="button" onClick={logout}>
        Log out
      </button>
    </div>
  )
}

describe('AuthContext', () => {
  it('restores a valid stored session on load', () => {
    localStorage.setItem(
      'etb.session',
      JSON.stringify({
        token: 'saved-jwt',
        user: { id: 1, name: 'Asha', email: 'asha@example.com', role: 'USER' },
      }),
    )

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    expect(screen.getByText('Asha (saved-jwt)')).toBeTruthy()
  })

  it('clears the stored session on logout', () => {
    localStorage.setItem(
      'etb.session',
      JSON.stringify({
        token: 'saved-jwt',
        user: { id: 1, name: 'Asha', email: 'asha@example.com', role: 'USER' },
      }),
    )
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(screen.getByText('Logged out')).toBeTruthy()
    expect(localStorage.getItem('etb.session')).toBeNull()
  })
})
