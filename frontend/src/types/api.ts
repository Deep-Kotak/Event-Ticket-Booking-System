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

export type Category = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE'

export type EventDto = {
  id: number
  code: string
  name: string
  venue: string
  category: Category
  startsAt: string
  ticketPricePaise: number
  seatsAvailable: number
}

export type EventInput = {
  code: string
  name: string
  venue: string
  category: Category
  startsAt: string
  ticketPricePaise: number
  seatsAvailable: number
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export type BookingDto = {
  id: number
  userId: number
  eventId: number
  tickets: number
  totalPricePaise: number
  status: BookingStatus
  bookedAt: string
}

export type MyBookingDto = {
  id: number
  eventId: number
  tickets: number
  totalPricePaise: number
  status: BookingStatus
  bookedAt: string
  event: {
    code: string
    name: string
    startsAt: string
  }
}
