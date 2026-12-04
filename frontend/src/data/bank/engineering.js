export const engineeringTopics = [
  {
    id: 'pattern',
    role: 'backend',
    title: '设计模式',
    tags: ['单例', '策略', '责任链'],
    sourceName: 'Refactoring Guru · 设计模式',
    source: 'https://refactoringguru.cn/design-patterns/catalog',
    questions: [
      { id: 'pat-dcl', prompt: '双重检查的单例，为什么实例字段还要加 volatile？', explanation: '创建对象分分配内存、初始化、赋值三步，可能被重排成先赋值后初始化。此时另一个线程看到引用非空就直接用，会拿到未初始化完成的对象。' },
      { id: 'pat-enum', prompt: '枚举单例和静态内部类单例，各自挡住了什么？', explanation: '内部类靠类加载的线程安全与延迟初始化；枚举额外挡住了反射和反序列化创建新实例的路径，是写法最短也最稳的一种。' },
      { id: 'pat-strategy', prompt: '策略模式到底解决了什么问题，代价是什么？', explanation: '把一堆按类型分支的算法拆成可替换实现，新增类型不动调用方。代价是多了一层抽象和一批类，简单固定分支直接写判断更省事。' },
      { id: 'pat-chain', prompt: '用责任链处理请求，要注意什么？', explanation: '留意链的顺序、某个节点吞掉请求导致后续不执行、以及链过长带来的延迟。末尾要有一个明确的兜底处理，避免请求静默丢失。' },
      { id: 'pat-decorator-proxy', prompt: '装饰器和代理都在包装对象，区别在哪？', explanation: '装饰器是为了在保持接口的前提下叠加功能，可以层层嵌套；代理是为了控制访问，比如权限校验、延迟加载、远程调用，通常由框架生成。' },
      { id: 'pat-factory', prompt: '工厂方法相比在一个方法里用条件创建对象，好处是什么？', explanation: '新增产品时只加新类不改已有分支，符合对扩展开放、对修改关闭。但类的数量会增加，产品种类少时反而更啰嗦。' },
      { id: 'pat-template-strategy', prompt: '模板方法和策略模式都能应对变化，怎么选？', explanation: '流程骨架固定、只有个别步骤不同时用模板方法，靠继承填空；整个算法都可能替换时用策略，靠组合注入，避免继承层级膨胀。' },
      { id: 'pat-observer', prompt: '观察者模式和发布订阅，差别在哪？', explanation: '观察者里被观察者直接持有订阅者列表，双方知道彼此；发布订阅中间多一个调度者，发布者只管发事件，订阅者按主题接收，耦合更低。' },
      { id: 'pat-overuse', prompt: '为什么说不要为了用模式而用模式？', explanation: '每个模式都引入间接层和一组新类型，读代码的人要顺着跳几层才能看到实际逻辑。只在变化点已经出现或可预见时才值得抽象。' }
    ]
  },
  {
    id: 'apidesign',
    role: 'backend',
    title: '接口设计与治理',
    tags: ['REST', '幂等键', '超时重试'],
    sourceName: 'MDN · HTTP 请求方法',
    source: 'https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Methods',
    questions: [
      { id: 'api-put-post', prompt: '创建资源时用 POST 还是 PUT，判断依据是什么？', explanation: '由谁决定资源标识：客户端已经知道完整地址、重复提交结果一致，用 PUT；由服务端分配标识、每次提交都可能产生新资源，用 POST。' },
      { id: 'api-page', prompt: '分页用偏移量还是游标，差别在哪？', explanation: '偏移量实现简单但越往后越慢，且数据插入删除会导致翻页重复或漏项。游标基于上一页最后一条的位置，性能稳定，适合信息流。' },
      { id: 'api-status', prompt: 'HTTP 状态码和业务错误码为什么要并存？', explanation: '状态码表达传输层和资源语义，让网关、缓存、监控能统一处理；业务码表达领域内的具体失败原因，供前端做精细化提示。两者混用会让中间件无法判断。' },
      { id: 'api-version', prompt: '接口版本化放在路径里还是请求头里？', explanation: '放路径直观、便于日志排查和网关路由；放请求头更符合资源语义但调试和缓存都更麻烦。对外公开且长期维护的接口通常选路径。' },
      { id: 'api-idemkey', prompt: '幂等键应该怎么选，保留多久？', explanation: '选能唯一代表一次业务意图的标识，比如客户端生成的请求号或订单号，而不是时间戳。保留时间要覆盖重试窗口，通常几小时到一天。' },
      { id: 'api-timeout', prompt: '为什么每个下游调用都必须设超时？', explanation: '没有超时，一个慢依赖会耗尽调用方的线程和连接，故障顺着链路扩散成雪崩。超时要小于上游给自己的超时，留出处理余量。' },
      { id: 'api-retry', prompt: '重试为什么必须配合退避和抖动？', explanation: '固定间隔重试会让失败的服务在恢复瞬间被同一批请求再打垮。指数退避加随机抖动把请求摊开，同时要限制重试次数并只重试可恢复的错误。' },
      { id: 'api-batch', prompt: '设计批量接口要明确哪几件事？', explanation: '是否允许部分成功、返回结构如何对应每个元素、单次数量上限、以及是否保证顺序。含糊不清会让调用方无法判断失败后该整体重试还是逐条重试。' },
      { id: 'api-error', prompt: '错误响应里该写什么、不该写什么？', explanation: '要写能定位问题的信息：错误码、用户可读的说明、必要的请求标识。不要把堆栈、SQL、内部地址暴露出去，那既是安全问题也帮不上调用方。' }
    ]
  }
]
