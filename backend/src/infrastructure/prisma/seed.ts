import type { Clock } from '../../application/clock.js'
import type { EventRepository } from '../../application/event-repository.js'
import type { PasswordHasher } from '../../application/password-hasher.js'
import type { Role, UserRepository } from '../../application/user-repository.js'
import { Event, type Category } from '../../domain/event.js'

export type SeedAccount = {
  name: string
  email: string
  password: string
}

export type SeedDependencies = {
  userRepository: UserRepository
  eventRepository: EventRepository
  passwordHasher: PasswordHasher
  clock: Clock
  accounts: {
    admin: SeedAccount
    demoUser: SeedAccount
  }
}

export type SeedSummary = {
  usersCreated: number
  eventsCreated: number
}

type SampleEventTemplate = {
  code: string
  name: string
  venue: string
  category: Category
  daysAhead: number
  ticketPricePaise: number
  seatsAvailable: number
}

const SAMPLE_EVENTS: readonly SampleEventTemplate[] = [
  {
    code: 'CONC-SOLSTICE-01',
    name: 'Moonlight Acoustic Night',
    venue: 'Horizon Amphitheatre, Bengaluru',
    category: 'CONCERT',
    daysAhead: 5,
    ticketPricePaise: 149900,
    seatsAvailable: 120,
  },
  {
    code: 'CONF-CLOUD-02',
    name: 'Distributed Systems Summit',
    venue: 'Emerald Convention Centre, Hyderabad',
    category: 'CONFERENCE',
    daysAhead: 10,
    ticketPricePaise: 299900,
    seatsAvailable: 80,
  },
  {
    code: 'SPRT-CUP-03',
    name: 'Metro Floodlight Premier Cup',
    venue: 'Crescent Stadium, Mumbai',
    category: 'SPORTS',
    daysAhead: 14,
    ticketPricePaise: 79900,
    seatsAvailable: 200,
  },
  {
    code: 'THTR-STAGE-04',
    name: 'The Glass Lantern',
    venue: 'Sapphire Playhouse, Pune',
    category: 'THEATRE',
    daysAhead: 18,
    ticketPricePaise: 59900,
    seatsAvailable: 60,
  },
  {
    code: 'CONC-SYMPH-05',
    name: 'Autumn Strings Ensemble',
    venue: 'Civic Music Hall, Chennai',
    category: 'CONCERT',
    daysAhead: 24,
    ticketPricePaise: 199900,
    seatsAvailable: 0,
  },
  {
    code: 'CONF-DEV-06',
    name: 'Craftsmanship & Testing Forum',
    venue: 'Northgate Auditorium, New Delhi',
    category: 'CONFERENCE',
    daysAhead: 28,
    ticketPricePaise: 249900,
    seatsAvailable: 95,
  },
]

const IST_OFFSET_MS = 330 * 60_000

function eveningIstDate(now: Date, daysAhead: number): Date {
  const istNow = new Date(now.getTime() + IST_OFFSET_MS)
  return new Date(
    Date.UTC(
      istNow.getUTCFullYear(),
      istNow.getUTCMonth(),
      istNow.getUTCDate() + daysAhead,
      13,
      30,
      0,
      0,
    ),
  )
}

export async function runSeed(deps: SeedDependencies): Promise<SeedSummary> {
  const usersCreated = await seedAccounts(deps)
  const eventsCreated = await seedEvents(deps)
  return { usersCreated, eventsCreated }
}

async function seedAccounts(deps: SeedDependencies): Promise<number> {
  const entries: { account: SeedAccount; role: Role }[] = [
    { account: deps.accounts.admin, role: 'ADMIN' },
    { account: deps.accounts.demoUser, role: 'USER' },
  ]
  let created = 0
  for (const { account, role } of entries) {
    const email = account.email.trim().toLowerCase()
    const existing = await deps.userRepository.findByEmail(email)
    if (existing) {
      continue
    }
    const passwordHash = await deps.passwordHasher.hash(account.password)
    await deps.userRepository.create({
      name: account.name,
      email,
      passwordHash,
      role,
    })
    created += 1
  }
  return created
}

async function seedEvents(deps: SeedDependencies): Promise<number> {
  const now = deps.clock.now()
  let created = 0
  for (const template of SAMPLE_EVENTS) {
    const existing = await deps.eventRepository.findByCode(template.code)
    if (existing) {
      continue
    }
    const event = Event.create(
      {
        code: template.code,
        name: template.name,
        venue: template.venue,
        category: template.category,
        startsAt: eveningIstDate(now, template.daysAhead),
        ticketPricePaise: template.ticketPricePaise,
        seatsAvailable: template.seatsAvailable,
      },
      now,
    )
    await deps.eventRepository.create(event)
    created += 1
  }
  return created
}
