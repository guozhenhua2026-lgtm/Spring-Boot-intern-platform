// 二级分类：每个专题归属一个小类，页面上先选前端 / 后端，再选小类
export const tracks = [
  { id: 'os', label: '操作系统', role: 'backend' },
  { id: 'net', label: '计算机网络', role: 'backend' },
  { id: 'db', label: '数据库与缓存', role: 'backend' },
  { id: 'lang', label: '语言基础', role: 'backend' },
  { id: 'concur', label: '并发与 JVM', role: 'backend' },
  { id: 'algo', label: '算法与数据结构', role: 'backend' },
  { id: 'eng', label: '工程与框架', role: 'backend' },
  { id: 'dist', label: '分布式与高并发', role: 'backend' },
  { id: 'js', label: 'JavaScript', role: 'frontend' },
  { id: 'browser', label: '浏览器与样式', role: 'frontend' },
  { id: 'tooling', label: '工程化与安全', role: 'frontend' },
  { id: 'llm', label: '大模型基础', role: 'ai' },
  { id: 'rag', label: 'RAG 与向量检索', role: 'ai' },
  { id: 'agent', label: 'Agent 设计', role: 'ai' },
  { id: 'aiops', label: '落地与安全', role: 'ai' }
]

// 专题 id → 小类 id
export const trackOf = {
  os: 'os',
  process: 'os',
  memory: 'os',
  deadlock: 'os',
  linux: 'os',

  network: 'net',
  tcp: 'net',
  dns: 'net',
  http: 'net',
  tls: 'net',
  cache: 'net',

  mysql: 'db',
  pg: 'db',
  sqlrun: 'db',
  mlock: 'db',
  redis: 'db',
  redisdata: 'db',
  rediscache: 'db',

  javabasic: 'lang',
  javaoop: 'lang',
  javaexception: 'lang',
  javastream: 'lang',
  javaioreflect: 'lang',
  collections: 'lang',
  pythonbase: 'lang',
  python: 'lang',

  java: 'concur',
  threadpool: 'concur',
  jvm: 'concur',

  binary: 'algo',
  hash: 'algo',
  sort: 'algo',
  list: 'algo',
  tree: 'algo',
  dp: 'algo',

  git: 'eng',
  docker: 'eng',
  pattern: 'eng',
  apidesign: 'eng',
  springioc: 'eng',
  springtx: 'eng',
  mq: 'eng',

  cap: 'dist',
  dlock: 'dist',
  dtx: 'dist',
  scenario: 'dist',

  jsbase: 'js',
  jsloop: 'js',
  promise: 'js',

  render: 'browser',
  css: 'browser',

  febuild: 'tooling',
  websec: 'tooling',

  llmbase: 'llm',
  llmprompt: 'llm',
  ragpipe: 'rag',
  embedvec: 'rag',
  agentloop: 'agent',
  agentmem: 'agent',
  agentruntime: 'agent',
  agenttools: 'agent',
  agentmulti: 'agent',
  agenteval: 'agent',
  llmops: 'aiops',
  llmsafe: 'aiops'
}
