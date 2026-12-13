import { InMemoryEventRepository } from '../../support/in-memory-event-repository.js'
import { InMemoryUserRepository } from '../../support/in-memory-user-repository.js'
import { runEventRepositoryContract } from '../../support/contracts/event-repository-contract.js'
import { runUserRepositoryContract } from '../../support/contracts/user-repository-contract.js'

runUserRepositoryContract(() => new InMemoryUserRepository())
runEventRepositoryContract(() => new InMemoryEventRepository())
