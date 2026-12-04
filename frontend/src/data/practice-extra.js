import { systemsTopics } from './bank/systems.js'
import { storageTopics } from './bank/storage.js'
import { languageTopics } from './bank/language.js'
import { algorithmsTopics } from './bank/algorithms.js'
import { engineeringTopics } from './bank/engineering.js'
import { frameworkTopics } from './bank/framework.js'
import { distributedTopics } from './bank/distributed.js'
import { frontendTopics } from './bank/frontend.js'
import { agentTopics } from './bank/agent.js'

// 按方向分组维护，新增题目时只改对应的分组文件
export const extraTopics = [
  ...systemsTopics,
  ...storageTopics,
  ...languageTopics,
  ...algorithmsTopics,
  ...engineeringTopics,
  ...frameworkTopics,
  ...distributedTopics,
  ...frontendTopics,
  ...agentTopics
]
