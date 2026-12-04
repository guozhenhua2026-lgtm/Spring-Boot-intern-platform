const frontend = /前端|全栈|front.?end|full.?stack|javascript|typescript|react\b|vue\b/i
const backend = /后端|后台开发|服务端|全栈|软件开发|软件工程师|开发工程师|back.?end|full.?stack|software engineer|java\b|golang|python开发/i
const specialties = [
  [/mysql|sql\b|数据库|数据分析/i, ['mysql', 'sqlrun', 'pg']],
  [/redis|缓存/i, ['redis', 'rediscache']],
  [/java\b|spring/i, ['java', 'collections', 'springioc', 'jvm']],
  [/python/i, ['python', 'pythonbase']],
  [/并发|线程/i, ['threadpool', 'deadlock']],
  [/网络协议|tcp|dns/i, ['tcp', 'dns', 'network']],
  [/算法|数据结构/i, ['binary', 'hash', 'tree', 'dp']],
  [/linux|运维|容器/i, ['linux', 'os', 'docker']],
  [/javascript|typescript|前端|react\b|vue\b/i, ['jsbase', 'jsloop', 'render', 'css']]
]

export async function drawBankTurn(job, rounds, recent, total) {
  if (total !== 10 || ![2, 5, 7].includes(rounds.length)) return null
  const text = [job.jobTitle, job.description, ...(job.tags || [])].join(' ')
  const ids = new Set(specialties.filter(([pattern]) => pattern.test(text)).flatMap(([, keys]) => keys))
  if (!ids.size && !frontend.test(job.jobTitle) && !backend.test(job.jobTitle)) return null
  const { topics } = await import('../data/practice.js')
  let pool = topics.filter(topic => ids.has(topic.id))
  if (!pool.length) {
    pool = topics.filter(topic => (frontend.test(job.jobTitle) && topic.role === 'frontend')
      || (backend.test(job.jobTitle) && ['mysql', 'network', 'os', 'hash'].includes(topic.id)))
  }
  const used = new Set(rounds.map(turn => turn.question))
  const usedTopics = new Set(rounds.map(turn => turn.bankTopic))
  const choices = pool.map(topic => ({
    topic, questions: topic.questions.filter(q => !used.has(q.prompt) && !recent.includes(q.prompt)
      && q.prompt.length <= 125 && /[？?]/.test(q.prompt) && !/[\n`]/.test(q.prompt))
  })).filter(entry => entry.questions.length)
  if (!choices.length) return null
  const fresh = choices.filter(entry => !usedTopics.has(entry.topic.id))
  const pick = items => items[Math.floor(Math.random() * items.length)]
  const { topic, questions } = pick(fresh.length ? fresh : choices)
  const q = pick(questions)
  return { question: q.prompt, stage: '八股题库 · ' + topic.title, bankTopic: topic.id,
    questionId: q.id, total, source: 'BANK' }
}
