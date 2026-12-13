import type { Clock } from '../../src/application/clock.js'

export class FixedClock implements Clock {
  constructor(private readonly currentNow: Date) {}

  now(): Date {
    return this.currentNow
  }
}
