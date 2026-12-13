import { InMemoryUserRepository } from '../../support/in-memory-user-repository.js'
import { runUserRepositoryContract } from '../../support/contracts/user-repository-contract.js'

runUserRepositoryContract(() => new InMemoryUserRepository())
