import { extraTopics } from './practice-extra.js'
import cases from './bank/case-index.json' with { type: 'json' }
import lockScenarios from './bank/lock-scenarios.json' with { type: 'json' }
import { trackOf } from './tracks.js'
import { aiQuestionExpansion } from './bank/ai-expansion.js'
export { tracks } from './tracks.js'

export const roles = [
  {
    "id": "all",
    "label": "全部"
  },
  {
    "id": "backend",
    "label": "后端"
  },
  {
    "id": "frontend",
    "label": "前端"
  },
  {
    "id": "ai",
    "label": "AI Agent"
  }
]

const baseTopics = [
  {
    "id": "os",
    "role": "backend",
    "title": "操作系统",
    "tags": [
      "线程",
      "系统调用",
      "调度"
    ],
    "sourceName": "JavaGuide · 操作系统面试题",
    "source": "https://javaguide.cn/cs-basics/operating-system/operating-system-basic-questions-01.html",
    "questions": [
      {
        "id": "os-isolation",
        "prompt": "同一进程里的两个线程能直接看到哪些数据？哪些执行状态要分开保存？",
        "explanation": "线程共享进程的地址空间和已打开的文件。各线程有自己的栈、寄存器现场和程序计数器，因此能在同一段代码的不同位置暂停或恢复。"
      },
      {
        "id": "os-syscall",
        "prompt": "读取磁盘文件为什么需要系统调用？进入内核一定会换一个线程吗？",
        "explanation": "内核负责权限检查、文件系统与设备访问。系统调用让当前线程进入内核态；只有发生阻塞或调度等情况时才可能切换到其他线程。"
      },
      {
        "id": "os-blocked",
        "prompt": "一个线程等套接字数据时，为什么没有一直占着 CPU？",
        "explanation": "阻塞读取在数据未就绪时把线程放入等待队列。数据到达后内核将其唤醒为可运行状态，何时继续执行取决于调度。"
      },
      {
        "id": "os-switch",
        "prompt": "线程过多时，吞吐量为什么可能下降？",
        "explanation": "调度切换需要保存和恢复执行现场，还可能扰乱缓存局部性。CPU 密集任务在线程数远超可用核心时，额外开销可能超过并行收益。"
      },
      {
        "id": "os-pipe",
        "prompt": "两个进程要持续交换大块数据，共享内存和管道各有什么代价？",
        "explanation": "管道提供字节流与阻塞读写语义，通常要经过内核缓冲区。共享内存让双方访问同一块映射，但数据布局、同步和生命周期需要协商。"
      },
      {
        "id": "os-fork",
        "prompt": "程序先 fork，再由子进程 exec。两步各改变了什么？",
        "explanation": "fork 创建子进程，典型系统用写时复制共享初始内存页。成功的 exec 替换调用进程的程序映像，进程标识保持不变。"
      },
      {
        "id": "os-wait",
        "prompt": "子进程结束后为什么还会有僵尸进程？",
        "explanation": "内核保留退出码等少量信息供父进程读取。父进程调用 wait 系列接口收集退出状态后，这些记录才能释放。"
      },
      {
        "id": "os-quantum",
        "prompt": "时间片缩短，交互响应和吞吐量分别可能怎样变化？",
        "explanation": "就绪任务获得运行机会的等待时间可能缩短。时间片过短会增加切换频率，减少真正执行用户任务的时间。"
      }
    ]
  },
  {
    "id": "network",
    "role": "backend",
    "title": "计算机网络",
    "tags": [
      "HTTP",
      "TLS",
      "连接复用"
    ],
    "sourceName": "JavaGuide · 计算机网络面试题",
    "source": "https://javaguide.cn/cs-basics/network/other-network-questions.html",
    "questions": [
      {
        "id": "network-url",
        "prompt": "在地址栏输入一个 HTTPS 地址，首次打开页面要经过哪些主要步骤？",
        "explanation": "检查本地缓存，解析域名，建立传输连接并完成 TLS 协商，然后发送 HTTP 请求。浏览器解析响应，再获取渲染所需的子资源。"
      },
      {
        "id": "network-tls",
        "prompt": "HTTPS 如何让客户端确认自己连到目标站点？",
        "explanation": "客户端验证证书链、有效期和域名匹配，并在握手中验证服务端持有相应私钥。验证通过后，协商出的会话密钥用于保护应用数据。"
      },
      {
        "id": "network-session",
        "prompt": "服务端把登录态保存在 Session 中，为什么请求仍然常带 Cookie？",
        "explanation": "Cookie 可以携带会话标识，服务端用它找到对应的登录状态。服务端保存会话数据，浏览器只需按作用域发送标识。"
      },
      {
        "id": "network-h2",
        "prompt": "HTTP/2 怎样让多个请求共享一条连接？",
        "explanation": "消息被拆成带流标识的帧，各流的帧可以交错传输，接收端按流重组。这样可以并发传输多个响应。"
      },
      {
        "id": "network-loss",
        "prompt": "HTTP/2 已经多路复用，丢包时为什么仍可能影响多个请求？",
        "explanation": "同一 TCP 连接向上层提供有序字节流。缺少一个片段时，后面的字节要等待重传，即使它们属于其他 HTTP 流。"
      },
      {
        "id": "network-quic",
        "prompt": "HTTP/3 在一条连接上传输多条流时，如何缓解上述等待？",
        "explanation": "QUIC 按流维护有序交付。一个流缺失的数据通常不会挡住其他流已经完整到达的数据；流仍共享连接级拥塞控制。"
      },
      {
        "id": "network-idempotent",
        "prompt": "客户端发送请求后超时，为什么能否安全重试取决于接口语义？",
        "explanation": "超时只能说明没及时收到响应，服务端可能已经提交。幂等操作重复执行后具有相同的预期效果；创建订单等操作可用请求标识去重。"
      },
      {
        "id": "network-upgrade",
        "prompt": "聊天页面要接收服务器主动推送，WebSocket 和轮询有什么区别？",
        "explanation": "WebSocket 建立后支持双向传输，服务端可以主动发送消息。轮询由客户端重复发起请求，延迟和空请求开销受轮询间隔影响。"
      }
    ]
  },
  {
    "id": "cache",
    "role": "backend",
    "title": "HTTP 缓存",
    "tags": [
      "ETag",
      "协商缓存",
      "Vary"
    ],
    "sourceName": "MDN · HTTP caching",
    "source": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching",
    "questions": [
      {
        "id": "cache-fresh",
        "prompt": "响应头有 max-age=600，是否意味着此后十分钟每次打开页面都要请求服务器？",
        "explanation": "允许缓存复用且响应仍然新鲜时，可以直接使用已有副本。实际行为还受请求指令、缓存键和重新加载方式影响。"
      },
      {
        "id": "cache-revalidate",
        "prompt": "接口希望浏览器保留副本，但每次使用前确认版本，应如何设置？",
        "explanation": "使用 Cache-Control: no-cache。缓存可以保存响应，但复用前要向源站验证；配合 ETag 可以在内容未变化时只返回 304。"
      },
      {
        "id": "cache-nostore",
        "prompt": "一个响应带有 no-store，之前已经缓存的同 URL 副本会被清除吗？",
        "explanation": "该指令要求不存储这次请求或响应。它不会主动删除此前已存入各级缓存的旧副本。"
      },
      {
        "id": "cache-etag",
        "prompt": "前端收到 304，为什么仍能展示完整页面？",
        "explanation": "客户端持有已有响应体，验证请求携带 If-None-Match 等条件。服务端确认当前表示仍匹配后返回 304，客户端复用原响应体。"
      },
      {
        "id": "cache-vary",
        "prompt": "同一 URL 根据 Accept-Language 返回不同语言。共享缓存怎样避免串语言？",
        "explanation": "响应加入 Vary: Accept-Language，使缓存选择副本时同时比较这一请求头。语言版本因此形成不同的缓存变体。"
      },
      {
        "id": "cache-private",
        "prompt": "用户个人首页允许浏览器缓存，但不能由共享代理复用，选什么指令？",
        "explanation": "设置 Cache-Control: private，并按业务选择有效期或验证要求。private 限制共享缓存存储该响应，浏览器仍可按其他指令缓存。"
      },
      {
        "id": "cache-hash",
        "prompt": "为什么静态脚本常把内容哈希放在文件名中？",
        "explanation": "内容发生变化时 URL 也改变。旧 URL 可以使用很长的缓存期限，新 HTML 引用新 URL 后即可获取新脚本。"
      },
      {
        "id": "cache-time",
        "prompt": "Last-Modified 和 ETag 都可以验证缓存，更新很频繁时前者有何局限？",
        "explanation": "HTTP 日期通常只有秒级精度，同一秒的多次修改难以区分。ETag 是由服务端为表示提供的验证标记，可以独立于修改时间。"
      }
    ]
  },
  {
    "id": "mysql",
    "role": "backend",
    "title": "MySQL 索引",
    "tags": [
      "B+ 树",
      "回表",
      "联合索引"
    ],
    "sourceName": "JavaGuide · MySQL 索引详解",
    "source": "https://javaguide.cn/database/mysql/mysql-index.html",
    "questions": [
      {
        "id": "mysql-btree",
        "prompt": "在磁盘页大小相同的条件下，B+ 树非叶节点只存键与指针有什么好处？",
        "explanation": "一个页可以容纳更多分支，同样数量的记录可能用更少的树层级表示。查找路径上需要访问的页也随之减少。"
      },
      {
        "id": "mysql-range",
        "prompt": "要连续读取某个时间区间的记录，B+ 树怎样利用叶子页？",
        "explanation": "先沿索引定位区间起点，再顺着有序叶子页扫描直到上界。无需为区间内每一项重新从树根查找。"
      },
      {
        "id": "mysql-hash",
        "prompt": "索引只保存哈希桶，为什么很难直接用它回答价格在 50 到 80 之间的查询？",
        "explanation": "散列值保留相等关系的定位能力，但通常不保留原值顺序。相邻价格可能散落在完全不同的桶中。"
      },
      {
        "id": "mysql-cluster",
        "prompt": "InnoDB 按主键组织表时，二级索引的叶子记录如何定位完整行？",
        "explanation": "二级索引记录包含主键值。查询若需要索引外的列，可用这个主键再查聚簇索引取得完整行，即回表。"
      },
      {
        "id": "mysql-cover",
        "prompt": "订单表的二级索引是 (user_id, created_at)，查询只返回这两列，为什么可能省一次查找？",
        "explanation": "查询需要的字段都在该索引中，形成覆盖索引，通常可以直接返回，无须为取得其他列而回表。"
      },
      {
        "id": "mysql-prefix",
        "prompt": "在索引 (city, salary) 上只给出 salary 范围，为什么不能直接定位到一段连续区间？",
        "explanation": "键先按城市排序，同一城市内才按薪资排序。跨不同城市的目标薪资散布在多个区间，不能当作单个最左前缀范围。"
      },
      {
        "id": "mysql-push",
        "prompt": "索引下推怎样减少回表次数？",
        "explanation": "访问二级索引时，存储引擎先在索引记录上判断可由索引列求值的剩余条件，只有通过的记录才查完整行。"
      },
      {
        "id": "mysql-cost",
        "prompt": "给一张高频写入表增加五个索引，为什么可能拖慢更新？",
        "explanation": "新增、删除或修改索引键时要维护额外的树页，还会消耗缓存和磁盘空间。实际收益应结合查询计划、读写比例与选择性判断。"
      }
    ]
  },
  {
    "id": "redis",
    "role": "backend",
    "title": "Redis 与缓存设计",
    "tags": [
      "数据类型",
      "缓存一致性",
      "过期时间"
    ],
    "sourceName": "JavaGuide · Redis 面试题",
    "source": "https://javaguide.cn/database/redis/redis-questions-01.html",
    "questions": [
      {
        "id": "redis-local",
        "prompt": "同一服务有十个实例，各自保存本地热点缓存，会遇到哪些一致性问题？",
        "explanation": "每个实例有独立副本，更新和淘汰时间可能不同。共享 Redis 能集中管理缓存，但也引入网络往返与服务可用性依赖。"
      },
      {
        "id": "redis-rank",
        "prompt": "排行榜要求按积分排序并随时查询名次，选哪种 Redis 类型？",
        "explanation": "用有序集合，成员表示用户，分数表示积分。更新分数后可按排名取区间；并列分数需另外约定业务上的排名规则。"
      },
      {
        "id": "redis-set",
        "prompt": "用户关注关系要去重，并求两个人共同关注的账号，哪种结构合适？",
        "explanation": "集合天然去重，可以做交集。大集合的交集可能较耗时，应留意数据规模以及计算对实例的影响。"
      },
      {
        "id": "redis-hash",
        "prompt": "用户资料有几十个字段，通常只改昵称。保存为一个 JSON 字符串和一个 Hash 各有什么代价？",
        "explanation": "字符串适合整对象读写，但改一个字段通常要重写序列化内容。Hash 可以按字段操作，实际空间成本受编码和字段大小影响。"
      },
      {
        "id": "redis-aside",
        "prompt": "用旁路缓存读取商品详情时，缓存未命中后应该如何回填？",
        "explanation": "从数据库读出结果，再写入缓存并设置合理有效期。并发请求可能同时回源，热点键需要考虑合并请求或限制回源并发。"
      },
      {
        "id": "redis-delete",
        "prompt": "为什么数据库更新成功、随后删除缓存，仍不能保证每一刻都读到新值？",
        "explanation": "并发读可能先读到旧数据库值，等写操作删除缓存后才回填旧值。过期时间限制影响窗口，要求强一致时要重新设计读写协议。"
      },
      {
        "id": "redis-lock",
        "prompt": "使用有过期时间的锁时，为什么释放前要核对持有者标识？",
        "explanation": "旧持有者可能在锁到期后才执行释放，此时锁已属于另一个客户端。比较标识与删除需要在服务端原子完成。"
      },
      {
        "id": "redis-delay",
        "prompt": "怎样用有序集合实现“到点才能处理”的任务队列？",
        "explanation": "把到期时间作为分数，查找分数不大于当前时间的成员。多个消费者要原子认领，还要按业务设计失败重试与幂等处理。"
      }
    ]
  },
  {
    "id": "java",
    "role": "backend",
    "title": "Java 并发",
    "tags": [
      "线程",
      "监视器",
      "死锁"
    ],
    "sourceName": "JavaGuide · Java 并发面试题",
    "source": "https://javaguide.cn/java/concurrent/java-concurrent-questions-01.html",
    "questions": [
      {
        "id": "java-start",
        "prompt": "直接调用 Thread.run() 和调用 start()，代码在哪个线程执行？",
        "explanation": "直接调用 run 是当前线程的普通方法调用。start 使新线程进入可调度状态，随后由新线程执行 run。"
      },
      {
        "id": "java-wait",
        "prompt": "进入 synchronized 后调用 sleep 和 wait，其他线程获得同一把锁的机会有何不同？",
        "explanation": "sleep 不释放已持有的监视器。wait 要求持有该对象监视器，它在等待时释放该监视器，返回之前还要重新获得它。"
      },
      {
        "id": "java-loop",
        "prompt": "条件等待被唤醒后，为什么常用 while 重新判断条件？",
        "explanation": "可能发生虚假唤醒，也可能在重新获得锁前被其他线程改变了共享条件。循环重新检查谓词才能决定能否继续。"
      },
      {
        "id": "java-notify",
        "prompt": "一个线程在同步块里调用 notifyAll，等待线程会立刻并行执行该同步块吗？",
        "explanation": "被唤醒的线程需要竞争同一监视器。通知者要先释放它，随后同一时间只能有一个线程持有该监视器。"
      },
      {
        "id": "java-deadlock",
        "prompt": "两个线程分别持有 A、B 锁，又都请求对方的锁，如何从设计上打破循环？",
        "explanation": "为锁设定统一顺序并要求所有路径遵循该顺序，可破坏循环等待条件。定位问题时应查看各线程等待和持有的锁。"
      },
      {
        "id": "java-single",
        "prompt": "单核机器上两个 Java 线程都在推进，这能证明它们并行执行吗？",
        "explanation": "不能。在单个执行核心上，调度可以通过交替运行实现并发；并行要求任务在同一时刻实际执行。"
      },
      {
        "id": "java-state",
        "prompt": "线程等待进入另一个线程持有的 synchronized 块，和调用无超时的 Object.wait()，分别是什么状态？",
        "explanation": "前者通常是 BLOCKED，正在等待监视器锁。后者处于 WAITING，等待通知或中断等事件，返回前仍需竞争锁。"
      },
      {
        "id": "java-count",
        "prompt": "两个线程都对同一个普通 int 执行加一，为何最终值可能少一次？",
        "explanation": "读、加、写是多个步骤。两个线程可能读到同一个旧值并分别写回相同的新值，可用互斥或原子增量保护这一操作。"
      }
    ]
  },
  {
    "id": "binary",
    "role": "backend",
    "title": "二分查找",
    "tags": [
      "有序数组",
      "边界",
      "复杂度"
    ],
    "sourceName": "Hello 算法 · 二分查找",
    "source": "https://github.com/krahets/hello-algo/blob/main/docs/chapter_searching/binary_search.md",
    "questions": [
      {
        "id": "binary-sorted",
        "prompt": "二分查找每次能放心舍弃一半元素，依赖什么条件？",
        "explanation": "比较结果要能把候选区域分成满足与不满足条件的连续部分。对普通值查找，通常要求数组按相同的比较规则有序。"
      },
      {
        "id": "binary-interval",
        "prompt": "候选区间写成 [l,r) 时，为什么初始 r 可以等于数组长度？",
        "explanation": "右端不包含在区间中，因此长度本身可以作为哨兵。l 等于 r 时区间为空，只要在 l 小于 r 时才访问中点。"
      },
      {
        "id": "binary-mid",
        "prompt": "在固定宽度整数语言里，为何常写 mid = l + (r-l)/2？",
        "explanation": "在下标非负且差值可表示时，先求差能避免直接计算 l+r 的加法溢出。整数除法给出偏左的中点。"
      },
      {
        "id": "binary-lower",
        "prompt": "要找第一个大于等于目标值的位置，发现 a[mid] 等于目标时能立即返回吗？",
        "explanation": "左侧可能还有相等元素。对半开区间应令 r=mid 继续收缩，最终 l 是第一个满足谓词的位置。"
      },
      {
        "id": "binary-empty",
        "prompt": "用半开区间查找插入位置，空数组应当返回什么？",
        "explanation": "初始 l 和 r 都是 0，循环不会执行。唯一合法插入位置是 0，也等于数组长度。"
      },
      {
        "id": "binary-stuck",
        "prompt": "闭区间只剩相邻两个元素，取偏左中点，又把左端更新为 mid，可能发生什么？",
        "explanation": "mid 等于原左端时区间不缩小，循环可能永远停在原处。更新方式必须和区间不变量配套，保证每轮严格缩小。"
      },
      {
        "id": "binary-cost",
        "prompt": "有序数组从一千项增长到一百万项，折半查找的比较次数大约增加多少？",
        "explanation": "规模扩大约一千倍，即接近 2 的十次方。最坏比较次数大约增加十次，时间复杂度为对数级。"
      },
      {
        "id": "binary-list",
        "prompt": "有序单链表也能比较大小，为什么通常得不到数组二分的时间优势？",
        "explanation": "链表访问中间元素需要沿指针移动。即使比较次数是对数级，寻找中点所需的遍历仍可能累计到线性时间。"
      }
    ]
  },
  {
    "id": "hash",
    "role": "backend",
    "title": "哈希表",
    "tags": [
      "冲突",
      "负载因子",
      "开放寻址"
    ],
    "sourceName": "Hello 算法 · 哈希冲突",
    "source": "https://github.com/krahets/hello-algo/blob/main/docs/chapter_hashing/hash_collision.md",
    "questions": [
      {
        "id": "hash-collision",
        "prompt": "不同的键落入同一个桶，是哈希表出错了吗？",
        "explanation": "有限数量的桶会映射大量可能的键，冲突属于正常情况。查找必须比较键本身，并按冲突处理策略继续定位。"
      },
      {
        "id": "hash-chain",
        "prompt": "使用拉链法时，增加一个与现有键同桶的新键，会覆盖原值吗？",
        "explanation": "键不同便作为桶内另一条记录保存；只有相同键才按映射语义更新其值。桶内检索成本取决于链长及组织方式。"
      },
      {
        "id": "hash-factor",
        "prompt": "同样 800 个键分别存入 1000 和 100 个桶，负载因子各是多少？",
        "explanation": "键数除以桶数，分别为 0.8 和 8。拉链法允许负载因子大于 1，此时平均每个桶要容纳更多记录。"
      },
      {
        "id": "hash-linear",
        "prompt": "开放寻址中连续几个槽都被占用时，线性探测怎样继续找键？",
        "explanation": "按固定步长逐个检查，必要时回绕。键相等即命中，遇到从未占用的槽可判定不存在，探测应有终止条件。"
      },
      {
        "id": "hash-tombstone",
        "prompt": "为什么线性探测表删除元素时，不能总把它直接改成“从未使用”？",
        "explanation": "后面的冲突键可能依赖这条探测路径。误设空槽会让查找提前结束；可用删除标记或重新整理受影响的探测簇。"
      },
      {
        "id": "hash-cluster",
        "prompt": "连续槽位越挤越长，为什么会使线性探测进一步变慢？",
        "explanation": "映射到这一区域的新键也会探测到簇末尾，使簇继续增长。成功与失败查找都可能走过较长的连续区间。"
      },
      {
        "id": "hash-resize",
        "prompt": "扩容后只复制原桶数组，能否继续按新容量计算索引查找？",
        "explanation": "多数映射规则会随容量改变桶位置。扩容时必须按新规则重新分布记录，否则查找可能在错误的桶中结束。"
      },
      {
        "id": "hash-worst",
        "prompt": "哈希表“查找 O(1)”在什么条件下成立？最差可能是多少？",
        "explanation": "常数时间通常指哈希分布良好、负载受控时的平均成本。大量键集中到一条链时，链式查找可退化为 O(n)。"
      }
    ]
  },
  {
    "id": "tcp",
    "role": "backend",
    "title": "TCP 可靠传输",
    "tags": [
      "握手",
      "流量控制",
      "有序交付"
    ],
    "sourceName": "IETF · RFC 9293",
    "source": "https://www.rfc-editor.org/rfc/rfc9293.html",
    "questions": [
      {
        "id": "tcp-1",
        "prompt": "发送端连续写两次，接收端为什么可能只读到一段数据？",
        "explanation": "TCP 提供有序字节流，读写调用没有一一对应关系。应用可以用长度前缀或分隔符来恢复消息边界。"
      },
      {
        "id": "tcp-2",
        "prompt": "确认号是 1201，表示接收方已经收到哪些字节？",
        "explanation": "采用累积确认时，表示序号小于 1201 的数据已经连续收到，下一个期望序号是 1201。"
      },
      {
        "id": "tcp-3",
        "prompt": "为什么一个不携带数据的 SYN 也要占用一个序号？",
        "explanation": "SYN 用序号空间表示建立连接的事件，接收方用初始序号加一明确确认它。FIN 也占用一个序号。"
      },
      {
        "id": "tcp-4",
        "prompt": "三次握手的最后一个 ACK 确认了什么？",
        "explanation": "它确认对端的初始序号，使对端知道自己的 SYN 已被收到。双方随后能按协商的序号状态传送数据。"
      },
      {
        "id": "tcp-5",
        "prompt": "接收窗口变为零，发送端为什么还需要探测？",
        "explanation": "接收方恢复窗口时发出的更新可能丢失。零窗口探测让对端重新报告窗口，避免双方无限等待。"
      },
      {
        "id": "tcp-6",
        "prompt": "收到 FIN 后，接收方是否还能发送剩余响应？",
        "explanation": "可以，FIN 关闭发送方的一个传输方向。另一个方向可以继续传输，直到它也发送 FIN。"
      },
      {
        "id": "tcp-7",
        "prompt": "同一个 TCP 数据段因超时被发送两次，应用会读到两份吗？",
        "explanation": "接收端依据序号识别重复或重叠的数据，只把已按序组装且未交付的字节交给应用。"
      },
      {
        "id": "tcp-8",
        "prompt": "发送端收到 ACK，能否据此判断对端已经把订单写入数据库？",
        "explanation": "ACK 只确认字节已被对端 TCP 接收。业务处理完成需要应用层响应或其他可核验的提交记录。"
      },
      {
        "id": "tcp-9",
        "prompt": "为什么主动关闭的一端一般会经历 TIME-WAIT？",
        "explanation": "它可以在收到重发的 FIN 时再次发出最终 ACK，同时让网络中与旧连接有关的重复报文有时间消失。"
      },
      {
        "id": "tcp-10",
        "prompt": "接收窗口和拥塞窗口分别限制什么？",
        "explanation": "前者反映对端接收缓冲能力，后者约束向网络注入的数据量。实际可发送的在途数据同时受到这两个上限影响。"
      }
    ]
  },
  {
    "id": "dns",
    "role": "backend",
    "title": "DNS 解析",
    "tags": [
      "域名",
      "TTL",
      "递归解析"
    ],
    "sourceName": "IETF · RFC 1034",
    "source": "https://www.rfc-editor.org/rfc/rfc1034.html",
    "questions": [
      {
        "id": "dns-1",
        "prompt": "浏览器第一次访问陌生域名，本机通常会把查询交给谁？",
        "explanation": "存根解析器通常把请求交给配置的递归解析器。后者检查缓存，必要时继续向其他域名服务器查询。"
      },
      {
        "id": "dns-2",
        "prompt": "递归查询和迭代查询在责任分配上有何区别？",
        "explanation": "支持递归的服务器替请求方完成后续解析。迭代应答可以给出下一步应查询的服务器，由请求方继续查询。"
      },
      {
        "id": "dns-3",
        "prompt": "根服务器通常怎样回答某个 .com 子域的地址查询？",
        "explanation": "它通常返回指向 .com 权威服务器的委派信息，解析器再沿域名层级寻找目标区域的权威服务器。"
      },
      {
        "id": "dns-4",
        "prompt": "修改域名记录后，有人立即看到新地址，有人仍访问旧地址，为什么？",
        "explanation": "不同解析器缓存该记录的时间不同。有效期内的缓存仍可提供旧答复，后续重新查询才会观察到新值。"
      },
      {
        "id": "dns-5",
        "prompt": "提前降低 TTL 是否能立即缩短已经缓存的旧记录的剩余寿命？",
        "explanation": "已经签发给缓存的记录按原来的 TTL 计时。计划切换前应提前发布较短 TTL，并给旧缓存留出过期时间。"
      },
      {
        "id": "dns-6",
        "prompt": "域名树中的“域”和由一组权威服务器负责的“区”有何区别？",
        "explanation": "域包含指定节点下的整个子树。区覆盖行政管理的一部分，已委派给其他权威服务器的子区通常独立管理。"
      },
      {
        "id": "dns-7",
        "prompt": "CNAME 指向另一个名称时，解析器如何得到最终地址？",
        "explanation": "先取得别名的规范名称，再继续查询该名称的地址记录。解析器须处理重定向链并防止循环。"
      },
      {
        "id": "dns-8",
        "prompt": "为什么委派应答有时会附带域名服务器的 IP 地址？",
        "explanation": "若名称服务器自己的名字位于被委派子域中，查询其地址可能陷入循环。父区提供 glue 地址帮助解析器开始下一步查询。"
      },
      {
        "id": "dns-9",
        "prompt": "权威服务器与缓存服务器对同一条记录的答复依据有什么差别？",
        "explanation": "权威服务器维护对应区域的数据；缓存服务器可复用之前获取且仍有效的答复。同一程序可以同时承担两种角色。"
      },
      {
        "id": "dns-10",
        "prompt": "主机地址记录和 MX 记录各解决什么问题？",
        "explanation": "地址记录给出主机的网络地址。MX 为域指定邮件交换主机及优先次序，发送邮件时仍需解析交换主机的地址。"
      }
    ]
  },
  {
    "id": "pg",
    "role": "backend",
    "title": "事务与隔离级别",
    "tags": [
      "快照",
      "MVCC",
      "序列化"
    ],
    "sourceName": "PostgreSQL · Transaction Isolation",
    "source": "https://www.postgresql.org/docs/current/transaction-iso.html",
    "questions": [
      {
        "id": "pg-1",
        "prompt": "一个事务读到了另一个尚未提交的修改，这属于哪种异常？",
        "explanation": "这是脏读。如果写事务回滚，读事务使用的值实际上从未成为已提交状态。"
      },
      {
        "id": "pg-2",
        "prompt": "在 PostgreSQL 默认隔离级别下，同一事务中两次查询同一行为何可能不同？",
        "explanation": "Read Committed 的普通查询各自在语句开始时建立快照。两条语句之间提交的并发更新对第二次查询可见。"
      },
      {
        "id": "pg-3",
        "prompt": "若本事务刚更新一行，下一条普通查询能看到自己的未提交修改吗？",
        "explanation": "能。隔离级别规定事务相互可见的边界；本事务通常能够读到自己此前语句产生的修改。"
      },
      {
        "id": "pg-4",
        "prompt": "不可重复读和幻读的观察对象有什么差异？",
        "explanation": "不可重复读关注已有行的值发生变化；幻读关注满足同一筛选条件的行集合发生变化。"
      },
      {
        "id": "pg-5",
        "prompt": "PostgreSQL 的 Repeatable Read 快照一般从哪一步开始固定？",
        "explanation": "事务中第一条非事务控制语句建立快照。后续普通查询沿用这一快照，同时能看到自己的修改。"
      },
      {
        "id": "pg-6",
        "prompt": "设置 Read Uncommitted 后，PostgreSQL 为什么仍读不到未提交数据？",
        "explanation": "PostgreSQL 将这个级别按 Read Committed 实现。SQL 标准规定的是最低隔离保证，实现可以提供更强的保证。"
      },
      {
        "id": "pg-7",
        "prompt": "两个值班医生各自看到还有另一人值班，然后各自下班。为何两个快照内检查都能通过？",
        "explanation": "两个事务基于各自快照读到旧条件，却更新不同的行。快照隔离下可能出现写偏差，最终破坏跨行约束。"
      },
      {
        "id": "pg-8",
        "prompt": "Serializable 是要求所有事务排队执行吗？",
        "explanation": "它要求已提交事务产生的效果等价于某一种串行顺序。实现可以并发执行，并在无法保证这种顺序时中止其中一个事务。"
      },
      {
        "id": "pg-9",
        "prompt": "收到序列化失败后，为什么只重试最后一条 UPDATE 可能不够？",
        "explanation": "前面的读取和业务判断基于失效的执行前提。应从事务边界重试，让所有决策使用新快照，并处理外部副作用。"
      },
      {
        "id": "pg-10",
        "prompt": "用数据库序列取号后回滚，为什么编号会出现空洞？",
        "explanation": "PostgreSQL 的序列变更对其他事务立即可见，取出的编号不会因普通事务回滚而归还。序列不适合承诺连续无缺口。"
      }
    ]
  },
  {
    "id": "jsloop",
    "role": "frontend",
    "title": "JavaScript 事件循环",
    "tags": [
      "调用栈",
      "任务队列",
      "微任务"
    ],
    "sourceName": "MDN · JavaScript execution model",
    "source": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop",
    "questions": [
      {
        "id": "jsloop-1",
        "prompt": "同一页面中一个同步循环运行两秒，点击回调为什么迟迟不执行？",
        "explanation": "当前任务会运行到完成，事件回调只能排队等待。应拆分长任务，或把适合的计算交给 Worker。"
      },
      {
        "id": "jsloop-2",
        "prompt": "在普通浏览器脚本中先安排零延时定时器，再安排已解决 Promise 的回调，哪一个通常先执行？",
        "explanation": "当前同步代码结束后先处理微任务，再选取后续任务。已解决 Promise 的回调属于微任务，定时器回调属于后续任务。"
      },
      {
        "id": "jsloop-3",
        "prompt": "回调里的局部变量为何能在创建它的外层函数返回后继续使用？",
        "explanation": "函数闭包保存对其词法环境的访问。只要回调仍可达，需要的绑定就可以保持存活。"
      },
      {
        "id": "jsloop-4",
        "prompt": "执行栈中递归调用越来越深，什么资源会先遇到限制？",
        "explanation": "每层未返回调用通常需要栈帧。深度过大可能触发栈溢出；用显式栈或迭代可以避免依赖调用栈深度。"
      },
      {
        "id": "jsloop-5",
        "prompt": "单线程浏览器脚本如何在网络请求期间仍然响应输入？",
        "explanation": "宿主负责异步 I/O，脚本发起请求后让出执行权。结果就绪时安排后续回调，期间事件循环可处理其他任务。"
      },
      {
        "id": "jsloop-6",
        "prompt": "不断在微任务中再排入微任务，为什么动画可能卡住？",
        "explanation": "浏览器通常在进入下一项任务或获得渲染机会之前清空微任务队列。微任务不断补充会延迟这一边界。"
      },
      {
        "id": "jsloop-7",
        "prompt": "计时器设置为 10 毫秒，为什么实测可能在 80 毫秒后才触发？",
        "explanation": "延迟表示回调最早可以被调度的时间。当前任务、其他待处理任务和宿主限流等因素会推迟执行。"
      },
      {
        "id": "jsloop-8",
        "prompt": "为什么不能从 Web Worker 直接改页面 DOM？",
        "explanation": "Worker 有独立执行上下文，常规 DOM 属于页面环境。Worker 可计算结果，通过消息交给页面更新视图。"
      },
      {
        "id": "jsloop-9",
        "prompt": "async 函数执行到第一个 await 前，里面的代码何时运行？",
        "explanation": "调用函数时先同步运行，直到遇到 await 或返回。await 后的续体将在相应 Promise 完成后排为微任务。"
      },
      {
        "id": "jsloop-10",
        "prompt": "两个异步操作都先读一个值、等待后再写回，单线程为何也会丢更新？",
        "explanation": "同步片段各自运行到完成，但 await 将操作拆成多段，续体可交错。应串行化更新或在提交时核验版本。"
      }
    ]
  },
  {
    "id": "python",
    "role": "backend",
    "title": "Python 容器",
    "tags": [
      "列表",
      "字典",
      "集合"
    ],
    "sourceName": "Python 教程 · 数据结构",
    "source": "https://docs.python.org/3/tutorial/datastructures.html",
    "questions": [
      {
        "id": "python-1",
        "prompt": "为什么用 list.pop(0) 实现大队列容易成为瓶颈？",
        "explanation": "删除首元素需要移动后续引用。双端队列 deque 支持从两端高效添加和移除，更适合先进先出场景。"
      },
      {
        "id": "python-2",
        "prompt": "调用列表的 sort() 后，把返回值赋给原变量会得到什么？",
        "explanation": "sort 原地重排并返回 None。若希望保留原列表并获得一个新列表，可使用 sorted。"
      },
      {
        "id": "python-3",
        "prompt": "列表推导式和生成器表达式在处理大型输入时怎样取舍？",
        "explanation": "列表推导式立即生成完整列表，支持反复访问。生成器按需产生元素，通常占用较少内存，但一次迭代会消耗它。"
      },
      {
        "id": "python-4",
        "prompt": "为什么包含列表的元组通常不能做字典键？",
        "explanation": "用于字典键的对象需要可哈希。元组的哈希依赖各成员，只要成员中有不可哈希的列表，该元组就不能作为键。"
      },
      {
        "id": "python-5",
        "prompt": "要去重又保留第一次出现的顺序，直接转成 set 会有什么问题？",
        "explanation": "集合不承诺原输入顺序。对可哈希元素，可用记录已见元素的集合辅助遍历，或按字典的插入顺序取键。"
      },
      {
        "id": "python-6",
        "prompt": "删除字典元素的同时遍历其视图，有什么风险？",
        "explanation": "改变字典大小会干扰正在进行的迭代，可能触发运行时错误。可以先收集待删键，或构建一个新的结果字典。"
      },
      {
        "id": "python-7",
        "prompt": "用 a=[[0]*3]*2 创建矩阵，为什么改动第一行会影响第二行？",
        "explanation": "外层重复复制的是同一内部列表的引用。应在每次外层迭代中独立创建一行，例如用列表推导式。"
      },
      {
        "id": "python-8",
        "prompt": "list.append([1,2]) 和 list.extend([1,2]) 对长度影响相同吗？",
        "explanation": "append 将整个列表作为一个新元素，长度增加一；extend 迭代参数，把其中两个元素分别追加。"
      },
      {
        "id": "python-9",
        "prompt": "字典 d.get(k) 返回 None，能确定 k 不存在吗？",
        "explanation": "不能，已有键也可能存储 None。可用 k in d 检查键存在性，或传入独特的默认哨兵。"
      },
      {
        "id": "python-10",
        "prompt": "同时遍历两份长度可能不同的数据，默认 zip 对多出来的元素怎样处理？",
        "explanation": "默认在最短输入耗尽时停止。若长度必须一致，可以用支持 strict=True 的 zip 检测不一致，或提前验证长度。"
      }
    ]
  },
  {
    "id": "collections",
    "role": "backend",
    "title": "Java 集合选型",
    "tags": [
      "List",
      "Map",
      "Set"
    ],
    "sourceName": "Dev.java · Collections Framework",
    "source": "https://dev.java/learn/api/collections-framework/",
    "questions": [
      {
        "id": "collections-1",
        "prompt": "API 要求去除重复值并保持插入顺序，你会选哪类 Set？",
        "explanation": "LinkedHashSet 在维护集合唯一性的同时记录遍历顺序。HashSet 的普通遍历顺序不能作为业务约定。"
      },
      {
        "id": "collections-2",
        "prompt": "重写对象的 equals 后，为何把它作为 HashMap 键时通常还要重写 hashCode？",
        "explanation": "相等对象必须有相同哈希值，否则查找可能到达不同桶。相同哈希值本身不要求对象一定相等。"
      },
      {
        "id": "collections-3",
        "prompt": "作为键的字段在放入 HashMap 后被修改，再用同一对象查找为何也可能失败？",
        "explanation": "若字段参与哈希计算，查找会按照新哈希定位，而原条目仍在旧的位置。应使用稳定的键或先移除再更新。"
      },
      {
        "id": "collections-4",
        "prompt": "希望持续取得最小截止时间任务，PriorityQueue 的迭代结果也一定有序吗？",
        "explanation": "队首按其比较规则提供最小元素，但迭代顺序没有全局排序保证。要依次按优先级取出，应重复 poll。"
      },
      {
        "id": "collections-5",
        "prompt": "如何高效查找按键排序时大于等于某个阈值的首条记录？",
        "explanation": "TreeMap 实现 NavigableMap，可以使用 ceilingEntry 等操作查找边界。比较器必须反映业务需要的顺序。"
      },
      {
        "id": "collections-6",
        "prompt": "ArrayList 的尾部追加为什么通常描述为摊销常数时间？",
        "explanation": "容量足够时只需写入一个位置。偶尔扩容会复制已有元素，按增长策略将成本分摊到一系列追加操作。"
      },
      {
        "id": "collections-7",
        "prompt": "Collections.unmodifiableList 包装一个列表后，原列表被修改，包装视图会看到变化吗？",
        "explanation": "会。包装限制通过该视图执行修改，底层列表仍由原引用持有。需要独立快照时应复制数据。"
      },
      {
        "id": "collections-8",
        "prompt": "Map 中 get(key) 得到 null，如何区分值为空和键不存在？",
        "explanation": "对允许空值的 Map 可使用 containsKey 判断是否存在映射。有些实现禁止空值，处理前应确认实现约定。"
      },
      {
        "id": "collections-9",
        "prompt": "用 TreeSet 的比较器只比较年龄，两名同龄对象都能放入吗？",
        "explanation": "若比较结果为零，TreeSet 按排序意义把它们视为同一个元素。若要同时保留，应增加能够区分对象的排序字段。"
      },
      {
        "id": "collections-10",
        "prompt": "遍历普通集合时发现一项要删，为什么优先用迭代器提供的删除方法？",
        "explanation": "对支持 remove 的迭代器，它能同步维护遍历状态。绕过迭代器直接结构性修改集合可能导致快速失败异常。"
      }
    ]
  },
  {
    "id": "promise",
    "role": "frontend",
    "title": "Promise 与异步组合",
    "tags": [
      "并发",
      "错误传播",
      "异步"
    ],
    "sourceName": "MDN · Using promises",
    "source": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises",
    "questions": [
      {
        "id": "promise-1",
        "prompt": "在 then 回调中返回另一个 Promise，后续 then 何时得到结果？",
        "explanation": "链上的新 Promise 会采用所返回 Promise 的最终状态，所以下游等待它完成。若忘记 return，下游可能提前执行并收到 undefined。"
      },
      {
        "id": "promise-2",
        "prompt": "Promise.all 中一个任务失败，其他网络请求会自动取消吗？",
        "explanation": "聚合 Promise 会拒绝，但其他正在运行的操作仍可能继续。取消需要底层 API 支持，并显式传递取消信号。"
      },
      {
        "id": "promise-3",
        "prompt": "批量加载十张图，希望逐张记录成功和失败，适合哪种组合方式？",
        "explanation": "Promise.allSettled 等待所有输入结束，按输入顺序返回每项的状态和结果或原因，便于分别展示。"
      },
      {
        "id": "promise-4",
        "prompt": "Promise.any 和 Promise.race 处理第一个失败结果有何不同？",
        "explanation": "race 采用最先结束的输入状态。any 等待首个成功，只有所有输入都拒绝时才以 AggregateError 拒绝。"
      },
      {
        "id": "promise-5",
        "prompt": "catch 内记录日志后正常返回，后续链为什么走成功分支？",
        "explanation": "错误处理回调的正常返回会使新 Promise 兑现。若错误仍应传播，需要抛出异常或返回拒绝状态。"
      },
      {
        "id": "promise-6",
        "prompt": "finally 中不返回值，会抹掉前面已经成功的值吗？",
        "explanation": "正常完成的 finally 通常传递原状态和值。若它抛出异常或返回拒绝的 Promise，新失败会覆盖原结果。"
      },
      {
        "id": "promise-7",
        "prompt": "为什么对数组执行 forEach(async ...) 后，外层函数可能提前结束？",
        "explanation": "forEach 不等待回调返回的 Promise。串行执行可用 for...of 配合 await，并发处理可构造 Promise 数组再等待。"
      },
      {
        "id": "promise-8",
        "prompt": "Promise 构造器的 executor 是同步运行还是排微任务运行？",
        "explanation": "调用构造器时立即同步执行 executor。注册的 then 回调仍异步运行，即使 Promise 此时已经兑现。"
      },
      {
        "id": "promise-9",
        "prompt": "已经 fulfilled 的 Promise 过一会儿才注册 then，还能收到结果吗？",
        "explanation": "能。Promise 保留最终状态，之后注册的处理函数仍会异步接到相同值。"
      },
      {
        "id": "promise-10",
        "prompt": "想限制同时运行的下载数，只在最后使用 Promise.all 能达到目的吗？",
        "explanation": "不能。若已调用全部下载函数，请求可能全部启动。需要在启动前维护任务队列，由固定数量的执行者取下一项。"
      }
    ]
  },
  {
    "id": "git",
    "role": "backend",
    "title": "Git 分支与合并",
    "tags": [
      "版本控制",
      "冲突",
      "合并策略"
    ],
    "sourceName": "Git · git-merge",
    "source": "https://git-scm.com/docs/git-merge",
    "questions": [
      {
        "id": "git-1",
        "prompt": "快进合并为什么通常没有额外的合并提交？",
        "explanation": "当前分支头是目标提交的祖先，只需将分支引用前移到目标即可包含所有变更。"
      },
      {
        "id": "git-2",
        "prompt": "三方合并所说的“三方”各是什么？",
        "explanation": "它比较两个分支头与其共同祖先，综合两边相对于祖先的变化，从而确定结果或报告冲突。"
      },
      {
        "id": "git-3",
        "prompt": "同一文件被两个人修改，Git 一定会报告冲突吗？",
        "explanation": "不同位置的修改通常能自动合并。双方对同一区域作不兼容改动或删除与修改冲突时，才可能需要人工处理。"
      },
      {
        "id": "git-4",
        "prompt": "在快进可行时使用 --no-ff，会如何改变提交历史？",
        "explanation": "Git 仍创建合并提交，使这次分支整合在历史图中留下明确节点，便于追溯分支边界。"
      },
      {
        "id": "git-5",
        "prompt": "团队要求合并分支时不能自动生成合并提交，应使用什么检查？",
        "explanation": "使用 --ff-only，只允许快进。如果两边都产生了独立提交，它会停止，要求先处理分叉。"
      },
      {
        "id": "git-6",
        "prompt": "解决合并冲突时只删除文件中的冲突标记就够了吗？",
        "explanation": "应确认目标内容正确，将解决后的文件加入暂存区，然后继续合并或提交，并验证组合后的行为。"
      },
      {
        "id": "git-7",
        "prompt": "使用 --squash 导入功能分支，产生的提交与普通合并有何不同？",
        "explanation": "它准备合并后的工作区和暂存区，由用户再提交。新提交通常只有当前分支头一个父节点，不记录普通合并的祖先关系。"
      },
      {
        "id": "git-8",
        "prompt": "开始合并前为何最好先处理尚未提交的重要修改？",
        "explanation": "本地修改可能阻碍合并或增加中止时恢复现场的难度。先提交或妥善暂存能让后续恢复边界更明确。"
      },
      {
        "id": "git-9",
        "prompt": "能否用 --no-commit 拦住所有合并，让自己检查后再更新分支？",
        "explanation": "快进不创建合并提交，因此单用 --no-commit 无法拦住快进。需要保留检查机会时可结合 --no-ff。"
      },
      {
        "id": "git-10",
        "prompt": "合并无文本冲突，为什么仍应跑一次测试？",
        "explanation": "自动合并主要解决内容层面的兼容。两个分支可能分别改变同一接口的语义，即使修改位置不同，组合起来仍可能出现逻辑错误。"
      }
    ]
  },
  {
    "id": "docker",
    "role": "backend",
    "title": "Docker 构建与缓存",
    "tags": [
      "镜像层",
      "Dockerfile",
      "缓存失效"
    ],
    "sourceName": "Docker Docs · Build cache invalidation",
    "source": "https://docs.docker.com/build/cache/invalidation/",
    "questions": [
      {
        "id": "docker-1",
        "prompt": "Dockerfile 中间的一条指令发生变化，通常怎样影响后面的构建步骤？",
        "explanation": "匹配不到缓存的步骤需要重新执行，依赖其结果的后续步骤也需要重新构建。独立阶段的可复用结果另行判断。"
      },
      {
        "id": "docker-2",
        "prompt": "只改应用源码，安装依赖的步骤也重新执行，怎样调整 COPY 的顺序？",
        "explanation": "先复制锁文件和依赖描述，安装依赖，再复制变化频繁的源码。源码变化就不会影响安装步骤的前置层。"
      },
      {
        "id": "docker-3",
        "prompt": "两次执行完全相同的 RUN 指令，远端软件仓库更新一定会触发重建吗？",
        "explanation": "通常不会。缓存匹配不会主动检查 RUN 曾访问的远端内容是否更新，应采用适当的版本固定和重新构建策略。"
      },
      {
        "id": "docker-4",
        "prompt": "只修改被复制文件的 mtime，内容和其他相关元数据相同，会触发 COPY 的缓存失效吗？",
        "explanation": "构建缓存校验不使用文件的修改时间本身。仅改变 mtime 通常不会使该步骤重新执行。"
      },
      {
        "id": "docker-5",
        "prompt": "为什么把整个代码库在第一步 COPY 进去容易降低缓存命中率？",
        "explanation": "任何参与该复制的相关文件变化都可能改变该步骤的校验结果。后续依赖该层的稳定步骤也会被迫重做。"
      },
      {
        "id": "docker-6",
        "prompt": "更换 BuildKit 的构建密钥内容后，依赖该密钥的 RUN 一定重跑吗？",
        "explanation": "密钥值本身不参与该层的缓存失效判断。需要主动重跑时可结合受控的构建参数变化。"
      },
      {
        "id": "docker-7",
        "prompt": "更换构建密钥的挂载路径和更换其值，对缓存键的影响相同吗？",
        "explanation": "密钥标识和挂载路径等属性会参与缓存判断。保密的值本身不用于该判断。"
      },
      {
        "id": "docker-8",
        "prompt": "只想强制重新执行多阶段构建中的一个依赖安装阶段，可以用什么方式？",
        "explanation": "给目标阶段命名，使用支持的 --no-cache-filter 指定阶段。对该阶段结果有依赖的后续步骤仍可能需要更新。"
      },
      {
        "id": "docker-9",
        "prompt": "构建总是很慢，怎样判断哪个变化最早打断了缓存复用？",
        "explanation": "查看构建输出中第一个没有使用缓存的步骤，再检查该步骤指令、输入文件和父层变化。从下游耗时步骤逆推容易误判原因。"
      },
      {
        "id": "docker-10",
        "prompt": "为什么把几乎不变的大步骤放在频繁变化的小步骤前面常能加速构建？",
        "explanation": "前提是依赖关系允许调整顺序。稳定步骤的输入保持一致时可复用缓存，重建范围会集中在后面的变化部分。"
      }
    ]
  }
]

// 每个专题补上二级分类，页面先按 role 选前后端，再按 track 选小类
export const topics = [...baseTopics, ...extraTopics].map((topic) => ({
  ...topic,
  questions: [...topic.questions, ...(topic.id === 'dlock' ? lockScenarios : []), ...(cases[topic.id] || []), ...(aiQuestionExpansion[topic.id] || [])],
  track: trackOf[topic.id] || ''
}))
