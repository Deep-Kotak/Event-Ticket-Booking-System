import type { BookingDto, MyBookingDto } from '../types/api'
import { apiRequest } from './client'

export async function bookTickets(
  token: string,
  eventId: number,
  tickets: number,
): Promise<BookingDto> {
  const response = await apiRequest<{ booking: BookingDto }>(
    `/api/events/${eventId}/book`,
    {
      method: 'POST',
      body: { tickets },
      token,
    },
  )
  return response.booking
}

export async function getMyBookings(token: string): Promise<MyBookingDto[]> {
  const response = await apiRequest<{ bookings: MyBookingDto[] }>(
    '/api/bookings/me',
    { token },
  )
  return response.bookings
}

export async function cancelBooking(
  token: string,
  id: number,
): Promise<BookingDto> {
  const response = await apiRequest<{ booking: BookingDto }>(
    `/api/bookings/${id}/cancel`,
    {
      method: 'POST',
      token,
    },
  )
  return response.booking
}
