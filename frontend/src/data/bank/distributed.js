export const distributedTopics = [
  {
    id: 'cap',
    role: 'backend',
    title: 'CAP 与一致性',
    tags: ['CAP', 'BASE', '脑裂'],
    sourceName: 'JavaGuide · CAP 与 BASE',
    source: 'https://javaguide.cn/distributed-system/protocol/cap-and-base-theorem.html',
    questions: [
      { id: 'cap-why-p', prompt: 'CAP 里的分区容错为什么不能放弃？', explanation: '网络分区是客观发生的事实，不是设计选项。节点之间的消息可能延迟或丢失，系统必须在一致性和可用性之间做取舍。' },
      { id: 'cap-cp-ap', prompt: '发生分区时，CP 和 AP 系统的用户分别看到什么？', explanation: 'CP 会拒绝一部分读写以保证不返回旧数据，表现为超时或报错；AP 继续对外服务，但可能读到过期数据，等分区恢复后再收敛。' },
      { id: 'cap-base', prompt: 'BASE 和 ACID 是替代关系吗？', explanation: '不是。BASE 是分布式场景下对强一致的让步：基本可用、允许中间状态、最终收敛。它描述的是取舍方向，不是另一套事务规范。' },
      { id: 'cap-read-own', prompt: '最终一致的窗口里用户刚改完却看到旧值，怎么补救？', explanation: '读写分离时可以让关键操作后的短时间内读主库，或者前端先乐观展示本地结果，后端返回版本号做校验。' },
      { id: 'cap-clock', prompt: '分布式系统里为什么不能依赖各机器的本地时间排序？', explanation: '机器时钟存在漂移，校时还可能让时间跳变。用它判断事件先后会得出错误顺序，应该用版本号、逻辑时钟或集中发号。' },
      { id: 'cap-splitbrain', prompt: '脑裂是怎么产生的，怎么防？', explanation: '分区后两侧都以为自己是主节点，各自接受写入导致数据分叉。要靠多数派选举保证只有一侧能成为主，并配合令牌机制让旧主写入被拒绝。' },
      { id: 'cap-quorum', prompt: '读写都要求过半，为什么要这个约束？', explanation: '只有读写集合必然相交，才能保证读到的集合里至少包含最新写入的那份数据。少于过半就可能读到旧副本。' },
      { id: 'cap-registry', prompt: '服务注册中心更偏 CP 还是 AP，为什么？', explanation: '通常偏可用性：短暂看到已经下线的实例，比整个注册中心不可用导致无法调用要轻。客户端再配合本地缓存、重试和熔断兜底。' }
    ]
  },
  {
    id: 'dlock',
    role: 'backend',
    title: '分布式锁',
    tags: ['Redis 锁', '续期', ' fencing'],
    sourceName: 'JavaGuide · 分布式锁',
    source: 'https://javaguide.cn/distributed-system/distributed-lock-implementations.html',
    questions: [
      { id: 'dlock-props', prompt: '一把合格的分布式锁至少要满足哪几条性质？', explanation: '同一时刻只有一个持有者、不会因为客户端崩溃永久锁死、只能释放自己持有的锁。可重入和公平性是加分项，不是必需。' },
      { id: 'dlock-atomic', prompt: '设置锁为什么必须用一条原子命令完成加锁和设过期？', explanation: '分两步执行时，若在设过期前进程崩溃或断连，这把锁就永久存在，后续所有请求都被挡住。' },
      { id: 'dlock-release', prompt: '释放锁时为什么还要比对持有者标识？', explanation: '自己的锁可能已经超时并被别人获取，此时直接删除会把别人的锁删掉，等于同时有两个持有者。要用脚本把比对和删除做成原子操作。' },
      { id: 'dlock-expire', prompt: '锁设了过期时间，可业务执行超时了怎么办？', explanation: '常见做法是后台看门狗定期续期，只要持有者活着就延长。但续期期间若发生长时间停顿仍可能失效，所以业务侧还要幂等或带令牌校验。' },
      { id: 'dlock-redlock', prompt: '多节点加锁方案被质疑的地方是什么？', explanation: '它依赖各节点时钟不倒退，并且假设网络延迟可控。发生长时间停顿或延迟抖动时，仍可能出现两个客户端同时认为自己持锁，强一致场景要改用共识类系统。' },
      { id: 'dlock-zk', prompt: '用协调服务实现锁，原理和代价分别是什么？', explanation: '创建临时顺序节点，只有序号最小的那个持有锁，其余监听前一个节点。会话断开节点自动删除，不会死锁；代价是写操作要多数节点确认，吞吐低于缓存方案。' },
      { id: 'dlock-local', prompt: '本地锁和分布式锁能一起用吗？', explanation: '可以，而且常常应该：先在进程内用本地锁减少对远程锁的竞争，再拿分布式锁。注意加锁顺序必须统一，否则容易互相等待。' },
      { id: 'dlock-timeout', prompt: '锁的过期时间怎么定？', explanation: '参考业务执行时间的 P99 再留余量。太短会在业务没做完时被抢走，太长则持有者崩溃后恢复缓慢。不确定时用续期机制配合合理上限。' },
      { id: 'dlock-db', prompt: '为什么很少用数据库唯一索引来做分布式锁？', explanation: '插入和删除都要走事务，连接和行锁开销大，并发一高就成瓶颈。低频且要求强一致的场景可以接受，热点业务不合适。' }
    ]
  },
  {
    id: 'dtx',
    role: 'backend',
    title: '分布式事务',
    tags: ['2PC', 'TCC', '本地消息表'],
    sourceName: 'JavaGuide · 分布式事务',
    source: 'https://javaguide.cn/distributed-system/distributed-transaction.html',
    questions: [
      { id: 'dtx-2pc', prompt: '两阶段提交的主要缺点是什么？', explanation: '准备阶段各参与方就占住资源并加锁，协调者宕机时大家一直阻塞等待；协调者本身也是单点，整体吞吐受最慢参与者限制。' },
      { id: 'dtx-tcc', prompt: 'TCC 的三个阶段在业务上到底做什么？', explanation: '先预留资源把额度或库存冻结，全部成功后再确认扣减，任一步失败就释放预留。它把资源锁定下沉到业务层，因此不依赖数据库长事务。' },
      { id: 'dtx-tcc-hard', prompt: 'TCC 实现里最容易漏掉的三个坑是什么？', explanation: '空回滚（没执行过尝试却收到取消）、悬挂（取消先到、尝试后到）、以及重复调用。分别靠事务状态表、状态校验和幂等设计解决。' },
      { id: 'dtx-msgtable', prompt: '本地消息表方案是怎么做到不丢消息的？', explanation: '把业务改动和一条待发消息写进同一个本地事务，保证要么都成功要么都失败。再由后台任务轮询消息表投递，投递成功标记完成，失败重试。' },
      { id: 'dtx-saga', prompt: '长流程跨多个服务，为什么常用补偿型方案？', explanation: '每步都提供一个反向操作，失败时按逆序补偿。它不长时间持有资源，适合流程长、参与者多的业务，代价是中间状态对外可见。' },
      { id: 'dtx-compensate', prompt: '补偿操作设计上有什么硬要求？', explanation: '必须幂等、可重复执行，并且业务上真的可逆，比如退款而不是撤销已发货。不可逆的步骤要尽量放在流程最后。' },
      { id: 'dtx-strong', prompt: '为什么大多数业务不追求跨服务强一致？', explanation: '强一致要么占用资源长时间锁定，要么牺牲可用性，代价远高于收益。多数业务能接受短暂不一致，再用对账和补偿收敛。' },
      { id: 'dtx-reconcile', prompt: '对账系统在一致性方案里扮演什么角色？', explanation: '它是最后一道防线：定时比对双方流水，找出单边成功、金额不符等差异并冲正或告警。前面的机制都可能漏，对账兜住未知的漏。' },
      { id: 'dtx-choose', prompt: '什么情况选 TCC，什么情况选消息最终一致？', explanation: '流程短、要立刻看到结果、资源需要冻结的选 TCC；流程长、允许异步、只需最终收敛的选消息或补偿型方案。' }
    ]
  },
  {
    id: 'scenario',
    role: 'backend',
    title: '高并发场景设计',
    tags: ['秒杀', '短链', '分布式 ID'],
    sourceName: 'JavaGuide · 分布式 ID',
    source: 'https://javaguide.cn/distributed-system/distributed-id-design.html',
    questions: [
      { id: 'sc-shorturl', prompt: '短链服务要支撑读多写少，设计上关键点有哪些？', explanation: '写入时用发号器生成唯一数字再转成短字符串，落库并写缓存；读取走缓存直接跳转。还要防遍历（加随机盐或布隆过滤）和统计点击。' },
      { id: 'sc-seckill', prompt: '秒杀系统最需要防的是什么？', explanation: '瞬时流量压垮下游、超卖、以及重复下单。所以要在入口限流、把库存判断前置到缓存原子扣减、下单异步化，并对用户做幂等控制。' },
      { id: 'sc-oversell', prompt: '库存扣减怎么防超卖？', explanation: '用原子操作判断并扣减：缓存里用原子脚本或原子命令，数据库里用带库存大于零条件的更新。判断和扣减必须是一个不可分割的动作。' },
      { id: 'sc-rank', prompt: '实时排行榜怎么实现？', explanation: '用有序集合存成员和分数，天然支持按分数排序和取区间。分数相同时把时间戳编进分数或用二级排序，保证顺序稳定。' },
      { id: 'sc-uv', prompt: '统计海量用户去重数量，为什么不用普通集合？', explanation: '精确去重要把每个用户都存下来，内存随用户数线性增长。基数估算结构用固定的小内存给出近似值，误差可接受且能合并。' },
      { id: 'sc-id', prompt: '雪花算法生成的 ID 有什么风险？', explanation: '它依赖机器时间，时钟回拨可能生成重复 ID。要做回拨检测并等待或换序列，同时机器号必须在集群内唯一。' },
      { id: 'sc-id-segment', prompt: '号段模式相比每次取一个 ID 好在哪？', explanation: '一次从数据库取一段号缓存在内存，分配不访问数据库，吞吐高。重启会浪费未用完的号段，但换来的是可用性和性能。' },
      { id: 'sc-idempotent', prompt: '接口幂等一般怎么落地？', explanation: '用业务唯一号建唯一索引或去重表，重复请求插入失败即视为重复；或者服务端下发一次性令牌，提交时校验并删除。' },
      { id: 'sc-delay', prompt: '延迟任务（比如下单 30 分钟未支付关闭）有哪几种实现？', explanation: '用消息队列的延迟消息、用时间轮在内存里调度、或定时扫描数据库。数据量小用扫描最简单，量大且要求准时用延迟消息。' }
    ]
  }
]
