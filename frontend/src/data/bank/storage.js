export const storageTopics = [
  {
    id: 'sqlrun',
    role: 'backend',
    title: 'SQL 执行与优化',
    tags: ['执行计划', '索引失效', '慢查询'],
    sourceName: 'JavaGuide · MySQL 基础',
    source: 'https://javaguide.cn/database/mysql/how-sql-executed-in-mysql.html',
    questions: [
      { id: 'sql-layers', prompt: '一条查询语句从连上 MySQL 到返回结果，中间经过哪几层？', explanation: '连接层做鉴权和会话管理，解析器生成语法树，优化器选出执行计划，执行器按计划调用存储引擎接口逐页取数据并返回客户端。' },
      { id: 'sql-function', prompt: 'where 里对索引列套了函数或用字符串形式传数字，为什么索引就用不上了？', explanation: '索引按列的原始值有序组织，列被加工后无法用同一个顺序去定位起点。隐式类型转换等价于给列套了转换函数，所以同样失效。' },
      { id: 'sql-leftmost', prompt: '联合索引是 (a, b, c)，只查 b 和 c 为什么用不上这个索引？', explanation: '索引先按 a 排、再按 b 排，缺少最左列就无法确定从哪里开始扫描。想利用它必须带上 a，或者为这组查询单独建索引。' },
      { id: 'sql-explain-type', prompt: 'explain 里 type 是 index 和 all，实际代价差在哪里？', explanation: 'index 扫描整棵二级索引树，页更小、可能直接覆盖所需列；all 扫聚簇索引的整张表，要读全部行数据，通常更慢。' },
      { id: 'sql-filesort', prompt: '执行计划出现 filesort 就一定很慢吗？', explanation: '说明排序无法借助索引顺序，要额外排序。数据量小、能在内存里排完时影响有限；行数大且超出排序缓冲区落到磁盘才真正拖慢。' },
      { id: 'sql-deeppage', prompt: 'limit 100000, 20 为什么会慢，怎么改？', explanation: '要先读出前十万行再丢掉。可以改成按主键游标翻页，或者先用覆盖索引查出目标主键再回表取这 20 行。' },
      { id: 'sql-backtable', prompt: '回表是什么，什么情况下可以避免？', explanation: '从二级索引拿到主键后再去聚簇索引取整行。如果查询的列全在索引里，就能直接返回，不需要多一次查找，也就是覆盖索引。' },
      { id: 'sql-selectstar', prompt: '为什么普遍不建议写 select *？', explanation: '多传了用不到的列、加大网络和内存开销，还容易破坏覆盖索引、让原本能走索引的查询变回表，字段变更时也可能带出敏感列。' },
      { id: 'sql-slowlog', prompt: '慢查询日志拿到后，你按什么顺序分析？', explanation: '先按扫描行数和耗时排序找出最值得优化的几条，再对它们看执行计划：是否走对索引、预估行数与实际差多少、有没有额外排序和临时表。' },
      { id: 'sql-indexcount', prompt: '索引是不是越多越好？', explanation: '不是。每个索引都要在写入时维护，增加写放大和存储占用，还会拉高优化器的选择成本。只保留实际查询用得到、选择性足够高的索引。' }
    ]
  },
  {
    id: 'mlock',
    role: 'backend',
    title: 'MySQL 锁与 MVCC',
    tags: ['行锁', '间隙锁', 'MVCC'],
    sourceName: 'JavaGuide · MySQL 基础',
    source: 'https://javaguide.cn/database/mysql/how-sql-executed-in-mysql.html',
    questions: [
      { id: 'mlock-noindex', prompt: 'InnoDB 的行锁加在索引上，那 where 条件没走索引时会锁住什么？', explanation: '没有索引就无法定位到具体行，扫描过的所有行都会被加锁，效果接近锁表。并发写会直接排队，这是很多更新变慢的根源。' },
      { id: 'mlock-gap', prompt: '间隙锁解决的是什么问题？', explanation: '阻止其他事务往某个区间里插入新行，从而避免同一事务两次范围查询出现多出来的行。它只在可重复读隔离级别下生效。' },
      { id: 'mlock-snapshot', prompt: '快照读和当前读有什么不同？', explanation: '快照读依据事务开始时的一致性视图读历史版本，不加锁；当前读读最新已提交版本并加锁，更新、删除和加锁查询都属于当前读。' },
      { id: 'mlock-mvcc', prompt: 'MVCC 是靠哪几样东西配合实现的？', explanation: '行上的隐藏事务编号、undo 日志串起的版本链、以及读时生成的可见性视图。判断哪个版本对自己可见，就沿着版本链回退到合适的那一版。' },
      { id: 'mlock-phantom', prompt: '可重复读能完全避免幻读吗？', explanation: '纯快照读靠 MVCC 不会看到新插入的行；但一旦做当前读就会看到并加间隙锁。同一事务里混用两种读法，仍可能出现前后不一致。' },
      { id: 'mlock-readview', prompt: '读已提交和可重复读，可见性视图的生成时机差别在哪？', explanation: '读已提交每条语句都生成一个新视图，所以能看到别人刚提交的数据；可重复读在事务第一次快照读时生成并复用，视图固定不变。' },
      { id: 'mlock-deadlock', prompt: '线上出现数据库死锁，你从哪里查、怎么改？', explanation: '先看引擎状态里最近一次死锁的详细信息，拿到两个事务的 SQL 和加锁顺序。修法通常是统一访问顺序、缩短事务、或给更新条件补上索引。' },
      { id: 'mlock-pessimistic', prompt: '悲观锁和乐观锁在数据库层分别怎么实现？', explanation: '悲观锁用加锁读把行锁住再改；乐观锁用版本号或条件更新，更新时校验版本，影响行数为零就说明被改过，由应用重试。' },
      { id: 'mlock-longtx', prompt: '长事务除了占连接，还会带来什么代价？', explanation: '旧版本无法被清理导致 undo 膨胀、版本链变长拖慢查询，持有的锁和间隙锁也会阻塞别人，主从延迟时还容易放大不一致窗口。' }
    ]
  },
  {
    id: 'redisdata',
    role: 'backend',
    title: 'Redis 数据结构与持久化',
    tags: ['数据结构', 'RDB', 'AOF'],
    sourceName: 'JavaGuide · Redis 面试题',
    source: 'https://javaguide.cn/database/redis/redis-questions-01.html',
    questions: [
      { id: 'redis-fast', prompt: 'Redis 命令执行是单线程的，为什么还这么快？', explanation: '数据在内存里，命令本身是 O(1) 或 O(log n) 量级，配合 IO 多路复用处理大量连接，又省掉了多线程的锁和切换开销。网络读写可以用多线程，命令执行仍然串行。' },
      { id: 'redis-zset', prompt: '有序集合要同时支持按分数排序和按成员查分数，底层用了什么结构？', explanation: '跳表负责按分数有序和范围查询，哈希表负责用成员快速定位分数。插入时两边同步更新，用空间换两类操作都够快。' },
      { id: 'redis-compact', prompt: '小哈希表为什么比大哈希表省内存？', explanation: '元素少且值不大时会用紧凑的连续编码，省掉每个键值对的指针和元数据。超过阈值转成真正的哈希表，读写变快但内存占用上升。' },
      { id: 'redis-rdb-aof', prompt: 'RDB 和 AOF 各自的代价是什么，怎么选？', explanation: 'RDB 是某一刻的快照，文件小、恢复快，但两次快照之间的数据会丢；AOF 记录每条写命令，丢得少但文件大、恢复慢。多数生产环境两者都开。' },
      { id: 'redis-rewrite', prompt: 'AOF 重写是在解决什么问题？', explanation: '同一个键被反复修改会积累大量冗余命令，重写根据当前数据生成最小命令集，缩小文件并加快重启恢复。' },
      { id: 'redis-expire', prompt: '过期的键是到点就被删掉吗？', explanation: '不是。采用惰性删除加定期抽样：访问时发现过期才删，另有定时任务随机抽查。因此可能残留一段时间，内存统计会略高于实际有效数据。' },
      { id: 'redis-evict', prompt: '内存达到上限后，不同淘汰策略的差别在哪？', explanation: '不淘汰会直接报错；按全体键或仅带过期时间的键，再选最近最少使用、最少使用或随机。纯缓存场景常用全体键的近似 LRU。' },
      { id: 'redis-bigkey', prompt: '为什么大 key 危险？', explanation: '单次读写会长时间占住执行线程，网络传输也会形成尖峰；删除大 key 同样耗时，可能在主线程上造成秒级卡顿。要拆分或异步清理。' },
      { id: 'redis-replica', prompt: '主从复制的完整同步和部分同步分别做什么？', explanation: '首次或差距过大时，主库生成快照发给从库再补发期间命令；短暂断连后按复制偏移量只补缺失部分，避免每次都全量传输。' },
      { id: 'redis-fork', prompt: '生成快照时 fork 子进程，为什么不会把整份内存复制一遍？', explanation: '父子进程共享物理页，只有写入才复制被改的页。所以写入越频繁，额外内存越多，快照期间的内存峰值要预留余量。' }
    ]
  },
  {
    id: 'rediscache',
    role: 'backend',
    title: '缓存问题与一致性',
    tags: ['穿透', '击穿', '双写一致'],
    sourceName: 'JavaGuide · Redis 面试题',
    source: 'https://javaguide.cn/database/redis/redis-questions-01.html',
    questions: [
      { id: 'cache-three', prompt: '穿透、击穿、雪崩三个词，分别对应什么场景？', explanation: '穿透是查根本不存在的数据，每次都打到库；击穿是单个热点键刚失效，瞬间并发全回源；雪崩是大量键同时失效或缓存实例故障，整体压到数据库。' },
      { id: 'cache-bloom', prompt: '布隆过滤器为什么能挡住穿透，它有什么局限？', explanation: '它用多个哈希位判断元素是否存在，说不存在就一定不存在，可以提前拒绝。但存在误判，且标准实现不支持删除，需要计数版或定期重建。' },
      { id: 'cache-null', prompt: '缓存空值防穿透，要注意什么？', explanation: '必须设较短的过期时间，否则大量随机不存在的键会长期占内存。更稳妥的是配合布隆过滤器或参数校验，从源头减少无效查询。' },
      { id: 'cache-rebuild', prompt: '热点键失效后重建缓存，互斥锁和逻辑过期怎么选？', explanation: '互斥锁只让一个请求回源，一致性好但其他请求要等；逻辑过期让旧值先顶着、异步刷新，可用性高但有短暂旧数据。看业务能否容忍脏读。' },
      { id: 'cache-delete', prompt: '更新数据时为什么倾向删缓存而不是更新缓存？', explanation: '并发更新时后写的缓存可能覆盖成旧值，而且有些缓存值是多表拼出来的，更新成本高。删除让下次读自然回源，逻辑简单且不容易写脏。' },
      { id: 'cache-doubledel', prompt: '延迟双删想解决什么问题，能彻底解决吗？', explanation: '缓解主从延迟期间旧值被重新读回缓存的窗口，做法是更新库后删一次、稍等再删一次。它只能缩小窗口，兜底还是靠过期时间和最终一致。' },
      { id: 'cache-randexpire', prompt: '给缓存过期时间加随机偏移，是为了防什么？', explanation: '避免大批键在同一时刻集中失效，把回源压力摊开。这是雪崩最常见也最廉价的预防手段。' },
      { id: 'cache-consistency', prompt: '缓存和数据库能做成强一致吗？', explanation: '低成本方案做不到。通常接受最终一致，用先库后删加过期兜底；真正要求强一致的关键读应从数据库取，或走带版本号的校验。' },
      { id: 'cache-hotkey', prompt: '怎么发现并处理热 key？', explanation: '按单键统计访问量找异常尖峰。处理上可以叠加本地缓存、把一个键拆成多个分散到不同节点、读写分离或对该键单独限流。' }
    ]
  }
]
