export const frameworkTopics = [
  {
    id: 'springioc',
    role: 'backend',
    title: 'Spring IoC 与 Bean',
    tags: ['依赖注入', '循环依赖', '生命周期'],
    sourceName: 'JavaGuide · Spring 常见问题',
    source: 'https://javaguide.cn/system-design/framework/spring/spring-knowledge-and-questions-summary.html',
    questions: [
      { id: 'ioc-what', prompt: '控制反转具体反转了什么？', explanation: '对象的创建和依赖装配从业务代码手里移到容器。业务类只声明需要什么，由容器决定实例化时机、注入哪个实现，替换实现时不用改调用方。' },
      { id: 'ioc-ctor', prompt: '构造器注入和字段注入你更倾向哪个，为什么？', explanation: '构造器注入能保证依赖在对象创建时就齐备、字段可以声明为不可变、单测直接 new 即可，还能在启动阶段暴露循环依赖。字段注入省事但依赖关系被藏起来。' },
      { id: 'ioc-lifecycle', prompt: '一个单例 Bean 从创建到销毁，关键节点有哪些？', explanation: '实例化、填充属性、回调各类 Aware 接口、执行初始化前置处理、初始化方法、生成代理、投入使用，容器关闭时执行销毁回调。' },
      { id: 'ioc-circular', prompt: '单例之间的循环依赖是靠什么机制解决的？', explanation: '靠提前暴露引用：对象实例化后、初始化完成前，把它（或生产它的工厂）放进缓存，依赖方先拿到这个半成品引用，等双方都创建完再补全。' },
      { id: 'ioc-ctor-circular', prompt: '为什么构造器注入的循环依赖解决不了？', explanation: '构造器注入要求依赖在实例化时就已就绪，而循环中两个对象都还没创建出来，没有可以提前暴露的引用，只能报错让人改设计。' },
      { id: 'ioc-factorybean', prompt: '容器本身和创建对象的工厂，两者怎么区分？', explanation: '一个是 IoC 容器负责管理 Bean；另一个是特殊的 Bean，取它的时候得到的是它生产出来的对象，取它自身要在名字前加取地址符号。' },
      { id: 'ioc-autowired', prompt: '按类型注入和按名称注入，分别适合什么场景？', explanation: '按类型方便但有多个候选时会歧义，需要再加限定符；按名称在实现类明确时更直接。团队里最好统一一种风格，避免同名不同类的隐性依赖。' },
      { id: 'ioc-singleton-thread', prompt: '单例 Bean 是线程安全的吗？', explanation: '容器只保证只有一个实例，跟线程安全无关。Bean 里如果有可变状态字段，多个请求线程会互相干扰，要么改成无状态，要么自己加同步或改用线程局部变量。' },
      { id: 'ioc-scope', prompt: 'Bean 的作用域有哪几种，各自的生命周期由谁管？', explanation: '单例和原型最常用，前者跟随容器、后者每次获取都新建且容器不再管理其销毁；Web 环境还有请求、会话等级别，随请求或会话结束而销毁。' },
      { id: 'ioc-prototype-destroy', prompt: '原型 Bean 配置的销毁方法为什么不会被调用？', explanation: '容器只负责创建，不保存引用也不跟踪使用情况，无法判断何时该销毁。需要清理的资源应由使用方自己释放。' }
    ]
  },
  {
    id: 'springtx',
    role: 'backend',
    title: 'Spring AOP 与事务',
    tags: ['动态代理', '事务失效', '传播'],
    sourceName: 'JavaGuide · Spring 事务',
    source: 'https://javaguide.cn/system-design/framework/spring/spring-transaction.html',
    questions: [
      { id: 'tx-proxy', prompt: 'Spring 的切面能力底层是哪种代理，怎么选？', explanation: '目标类实现了接口时可以用 JDK 动态代理，基于接口生成代理类；没有接口则用 CGLIB 生成子类。Boot 默认统一走 CGLIB，避免接口缺失时的差异。' },
      { id: 'tx-selfcall', prompt: '同一个类里 A 方法调用本类的 B 方法，B 上的事务注解为什么不生效？', explanation: '事务是通过代理对象织入的，this 调用绕过了代理，直接执行原始方法。要么把方法拆到另一个 Bean，要么注入自身代理再调用。' },
      { id: 'tx-fail', prompt: '除了自调用，事务失效还有哪些常见原因？', explanation: '方法不是 public 导致代理拦不到、异常被内部捕获没抛出、抛出受检异常默认不回滚、数据库引擎不支持事务、以及在子线程里执行导致事务上下文丢失。' },
      { id: 'tx-propagation', prompt: '加入已有事务和另起新事务，行为差别在哪？', explanation: '默认传播会加入调用方的事务，一起提交或回滚；另起新事务会挂起外层，独立提交，因此内层失败不回滚外层，但外层回滚也不影响已提交的内层。' },
      { id: 'tx-big', prompt: '为什么说大事务是隐患？', explanation: '事务期间占着数据库连接和行锁，undo 日志持续增长，回滚代价随操作量膨胀，还容易把主从延迟放大。应把远程调用和耗时计算挪到事务外。' },
      { id: 'tx-readonly', prompt: '标了只读事务，实际起作用的是什么？', explanation: '一方面是给驱动和数据库一个提示，省掉不必要的写准备；另一方面部分实现会在只读事务里拒绝写操作，起到误用防护。它不影响查询结果的隔离性。' },
      { id: 'tx-distributed', prompt: '跨服务的写操作为什么不能靠本地事务注解搞定？', explanation: '本地事务只管一个数据库连接，跨服务时另一个服务已经提交的改动无法一起回滚。需要分布式事务方案或最终一致的补偿设计。' },
      { id: 'tx-msg', prompt: '事务提交了但消息没发出去，或者消息发了事务却回滚了，怎么防？', explanation: '前者可用本地消息表：业务和消息记录在同一事务里写入，再由后台轮询投递；后者用事务消息先发半消息，等本地事务结果再确认，失败由回查补偿。' },
      { id: 'tx-rollbackonly', prompt: '内层方法把事务标记为只能回滚却不抛异常，外层会怎样？', explanation: '外层如果继续执行并提交，会直接抛出回滚异常，提示事务已被标记回滚。所以要么让它抛出去，要么外层主动处理这个状态。' }
    ]
  },
  {
    id: 'mq',
    role: 'backend',
    title: '消息队列',
    tags: ['可靠性', '顺序', '积压'],
    sourceName: 'JavaGuide · Kafka 常见问题',
    source: 'https://javaguide.cn/high-performance/message-queue/kafka-questions-01.html',
    questions: [
      { id: 'mq-why', prompt: '引入消息队列，除了削峰还能解决什么，代价是什么？', explanation: '解耦上下游、把非关键链路异步化、用缓冲吸收突发流量。代价是系统复杂度上升：要处理重复、乱序、丢失、积压，还要多维护一套中间件。' },
      { id: 'mq-lose-where', prompt: '一条消息可能在哪几个环节丢？', explanation: '生产者发出但没到达服务端、服务端收到但没落盘就宕机、消费者拿到但处理失败就提交了位点。三个环节要分别做确认、持久化和手动提交。' },
      { id: 'mq-reliable', prompt: '要保证消息不丢，生产端和消费端各做什么？', explanation: '生产端开启发送确认并对失败重试，必要时用同步发送；消费端关闭自动提交，业务处理成功后再提交位点，失败则重试或进入死信队列。' },
      { id: 'mq-idempotent', prompt: '消息重复几乎无法避免，消费端怎么做幂等？', explanation: '给业务加唯一约束或幂等键，比如用订单号建唯一索引、用去重表记录已处理的消息标识、或用状态机限制重复流转。重复投递时第二次直接跳过。' },
      { id: 'mq-order', prompt: '怎么保证同一业务的消息按顺序被消费？', explanation: '把同一业务键路由到同一分区或队列，并由单线程消费该分区。跨分区无法保证全局顺序，追求全局有序会牺牲并行度。' },
      { id: 'mq-backlog', prompt: '线上消息积压了几百万条，处理思路是什么？', explanation: '先定位是消费变慢还是生产突增，修掉慢的原因。再临时扩分区和消费者并行消费，或先把消息转存到容量更大的存储再慢慢补，必要时对非核心消息降级丢弃。' },
      { id: 'mq-kafka-fast', prompt: 'Kafka 吞吐高的关键设计有哪些？', explanation: '追加写顺序落盘、利用页缓存、零拷贝发送、批量加压缩减少网络开销，以及按分区并行读写。这些都是围绕顺序 IO 和减少数据复制做的。' },
      { id: 'mq-commit', prompt: '位点先提交还是先处理，两种顺序各自的风险？', explanation: '先提交后处理，进程崩溃就丢消息；先处理后提交，崩溃会重复消费。业务能幂等时选后者，不能丢时也必须选后者并做去重。' },
      { id: 'mq-transaction', prompt: '事务消息解决的是什么问题？', explanation: '让本地数据库操作和发消息具备原子性：先发半消息，本地事务成功再确认投递，失败则回滚；状态不明时由服务端回查本地事务结果。' },
      { id: 'mq-choose', prompt: 'Kafka、RocketMQ、RabbitMQ 怎么选？', explanation: '看吞吐、延迟和功能侧重：日志与大数据管道偏 Kafka 的高吞吐；需要事务消息、顺序消息、延时消息的电商场景偏 RocketMQ；路由规则复杂、量不大的业务消息偏 RabbitMQ。' }
    ]
  }
]
