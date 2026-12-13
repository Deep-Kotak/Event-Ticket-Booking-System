import { createApp } from './app.js'
import { loadConfig } from './config.js'
import { buildContainer } from './container.js'

const config = loadConfig()
const container = buildContainer(config)
const app = createApp({ authService: container.authService })

app.listen(config.PORT, () => {
  console.log(`Server listening on port ${config.PORT}`)
})
