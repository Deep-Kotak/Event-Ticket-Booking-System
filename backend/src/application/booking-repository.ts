export interface BookingRepository {
  existsForEvent(eventId: number): Promise<boolean>
}
