import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from './AuthContext'
import { RequireAuth } from './RequireAuth'

describe('RequireAuth', () => {
  it('redirects a logged-out user to /login', () => {
    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <AuthProvider>
          <Routes>
            <Route element={<RequireAuth />}>
              <Route path="/bookings" element={<h1>My Bookings</h1>} />
            </Route>
            <Route path="/login" element={<h1>Log in</h1>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeTruthy()
  })

  it('redirects a USER away from an admin-only route', () => {
    localStorage.setItem(
      'etb.session',
      JSON.stringify({
        token: 'user-jwt',
        user: { id: 2, name: 'Demo', email: 'demo@example.com', role: 'USER' },
      }),
    )

    render(
      <MemoryRouter initialEntries={['/admin/events']}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<h1>Events</h1>} />
            <Route element={<RequireAuth role="ADMIN" />}>
              <Route path="/admin/events" element={<h1>Admin Events</h1>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Events' })).toBeTruthy()
  })
})
