import type { Category, EventDto, EventInput } from '../types/api'
import { apiRequest } from './client'

export type EventSearchFilters = {
  name?: string
  venue?: string
  category?: Category
  startsFrom?: string
  startsTo?: string
  minPricePaise?: number
  maxPricePaise?: number
}

export async function listEvents(token: string): Promise<EventDto[]> {
  const response = await apiRequest<{ events: EventDto[] }>('/api/events', {
    token,
  })
  return response.events
}

export async function searchEvents(
  token: string,
  filters: EventSearchFilters,
): Promise<EventDto[]> {
  const params = new URLSearchParams()

  if (filters.name?.trim()) {
    params.set('name', filters.name.trim())
  }
  if (filters.venue?.trim()) {
    params.set('venue', filters.venue.trim())
  }
  if (filters.category) {
    params.set('category', filters.category)
  }
  if (filters.startsFrom) {
    params.set('startsFrom', filters.startsFrom)
  }
  if (filters.startsTo) {
    params.set('startsTo', filters.startsTo)
  }
  if (filters.minPricePaise !== undefined) {
    params.set('minPricePaise', String(filters.minPricePaise))
  }
  if (filters.maxPricePaise !== undefined) {
    params.set('maxPricePaise', String(filters.maxPricePaise))
  }

  const query = params.toString()
  const path = query ? `/api/events/search?${query}` : '/api/events/search'
  const response = await apiRequest<{ events: EventDto[] }>(path, { token })
  return response.events
}

export async function createEvent(
  token: string,
  input: EventInput,
): Promise<EventDto> {
  const response = await apiRequest<{ event: EventDto }>('/api/events', {
    method: 'POST',
    body: input,
    token,
  })
  return response.event
}

export async function updateEvent(
  token: string,
  id: number,
  input: EventInput,
): Promise<EventDto> {
  const response = await apiRequest<{ event: EventDto }>(`/api/events/${id}`, {
    method: 'PUT',
    body: input,
    token,
  })
  return response.event
}

export function deleteEvent(token: string, id: number): Promise<void> {
  return apiRequest<void>(`/api/events/${id}`, {
    method: 'DELETE',
    token,
  })
}

export async function addSeats(
  token: string,
  id: number,
  seats: number,
): Promise<EventDto> {
  const response = await apiRequest<{ event: EventDto }>(
    `/api/events/${id}/add-seats`,
    {
      method: 'POST',
      body: { seats },
      token,
    },
  )
  return response.event
}
