export const systemsTopics = [
  {
    id: 'process',
    role: 'backend',
    title: '进程与线程',
    tags: ['进程', '线程', '协程'],
    sourceName: '小林coding · 操作系统',
    source: 'https://xiaolincoding.com/os/',
    questions: [
      { id: 'proc-share', prompt: '一个进程开了 8 个线程，某个线程把堆上的 2MB 数组改了一半，其他线程能看到吗？如果把变量改成线程私有，情况有什么不同？', explanation: '同一进程的线程共享堆、全局变量和已打开的文件，改动彼此可见。栈上的局部变量各自私有；要按线程隔离可以用线程本地存储，本质是每个线程各自持有一份副本。' },
      { id: 'proc-block', prompt: '线程在读套接字时阻塞了，这段时间 CPU 在做什么？', explanation: '线程被放入等待队列让出 CPU，调度器去跑其他就绪线程。数据到达后网卡中断唤醒等待队列，线程回到可运行状态，具体何时恢复取决于调度。' },
      { id: 'proc-coroutine', prompt: '协程在单线程里切换，为什么比线程切换便宜？', explanation: '协程切换发生在用户态，只保存少量寄存器和栈指针，不陷入内核、不切换页表、不刷新 TLB。线程切换要走内核调度路径，缓存局部性也会被打断。' },
      { id: 'proc-coroutine-block', prompt: '协程里调用了一个阻塞式的系统调用，同一线程上的其他协程会怎样？', explanation: '整个载体线程被内核挂起，跑在它上面的协程全部停住。所以协程库要求用非阻塞 IO 或把阻塞调用丢到线程池，否则并发优势直接消失。' },
      { id: 'proc-fork-cow', prompt: '先 fork 再立刻 exec，中间那段时间父进程的几 GB 堆内存会被完整复制吗？', explanation: '不会。典型实现用写时复制，父子共享只读的物理页，任一方写入才复制那一页。exec 会替换整个地址空间，之前的复制基本白做。' },
      { id: 'proc-crash', prompt: '多进程模型和多线程模型，一个执行单元崩溃时的影响范围有何不同？', explanation: '进程有独立地址空间，一个进程崩溃不影响其他进程，父进程还能重启它。线程共享地址空间，一个线程非法访存会直接终止整个进程。' },
      { id: 'proc-cost', prompt: '上下文切换的开销具体花在哪里？换进程比换线程多花什么？', explanation: '保存和恢复寄存器现场、切换内核栈、让缓存和分支预测器变冷。换进程还要切换页表，TLB 大面积失效，因此通常比同进程内换线程更贵。' },
      { id: 'proc-priority', prompt: '把关键任务的线程优先级调高，能保证它一定先执行吗？', explanation: '优先级只是调度权重，不是硬保证。普通调度策略下还受时间片、优先级反转和系统负载影响；需要确定性时要靠实时调度策略或同步原语。' }
    ]
  },
  {
    id: 'memory',
    role: 'backend',
    title: '虚拟内存与分页',
    tags: ['虚拟内存', '缺页', '页表'],
    sourceName: 'JavaGuide · 操作系统面试题',
    source: 'https://javaguide.cn/cs-basics/operating-system/operating-system-basic-questions-01.html',
    questions: [
      { id: 'mem-pagefault', prompt: '程序访问的地址明明存在，为什么数据可能还不在物理内存里？', explanation: '程序用的是虚拟地址，经页表映射到物理页框。页不在内存时会触发缺页异常，内核从磁盘或交换区换入后才真正访问。' },
      { id: 'mem-sameptr', prompt: '两个进程打印出同一个指针地址，指向的数据却完全不同，怎么解释？', explanation: '两个进程有各自的页表，同一个虚拟地址可以映射到不同的物理页框。地址相同只说明虚拟地址空间布局一致。' },
      { id: 'mem-oversell', prompt: '物理内存只有 16GB，几个进程加起来申请了 30GB 却跑得动，靠的是什么？', explanation: '虚拟内存允许超额承诺，按需调页，只有真正访问到的页才占物理内存。同时未用的页可以换出到磁盘，代价是缺页变多。' },
      { id: 'mem-thrash', prompt: '内存还没占满，却频繁缺页、系统变慢，最可能是什么问题？', explanation: '工作集大于可用页框，页刚换入就被换出，形成抖动。表现是缺页率高、CPU 大量时间耗在 IO 等待上，加内存或减少并发才能缓解。' },
      { id: 'mem-malloc', prompt: 'malloc 申请 1MB 和申请 1KB，内核介入的方式通常有何不同？', explanation: '大块分配常直接用 mmap 建立独立映射，释放时立刻归还内核；小块从堆里的空闲链表切分，可能复用已有空间而不进入内核。' },
      { id: 'mem-locality', prompt: '同样遍历一百万个元素，顺序访问为什么通常比随机跳着访问快得多？', explanation: '顺序访问命中缓存行、触发硬件预取、页表项也集中命中；随机访问大量缓存未命中和缺页，每次都要等内存甚至磁盘。' },
      { id: 'mem-overflow', prompt: '栈溢出和堆内存不足，在现象上怎么区分？', explanation: '栈溢出多由深递归或超大局部变量引起，表现为段错误或栈溢出异常；堆不足是分配失败、抛出内存溢出错误，通常伴随频繁 GC 或换页。' },
      { id: 'mem-dirty', prompt: '页表项里的访问位和脏位，各自被谁用来干什么？', explanation: '访问位供置换算法近似判断冷热；脏位标记页被改过，换出时必须写回磁盘，干净页可以直接丢弃。' }
    ]
  },
  {
    id: 'deadlock',
    role: 'backend',
    title: '锁与死锁',
    tags: ['死锁', '互斥', '自旋'],
    sourceName: '小林coding · 操作系统',
    source: 'https://xiaolincoding.com/os/',
    questions: [
      { id: 'lock-break', prompt: '死锁的四个必要条件里，工程上最常打破哪一个？', explanation: '循环等待。给所有锁定义全局获取顺序，所有代码按同一顺序加锁，环路就不可能形成，代价最小也最容易落地。' },
      { id: 'lock-trylock', prompt: '两个线程各持一把锁互相等待，改成带超时的 tryLock 为什么能避免永久卡死？', explanation: '获取失败就放弃并释放已持有的锁，等待环路被打断，最多退化成重试。代价是要处理重试和部分完成的状态。' },
      { id: 'lock-livelock', prompt: '死锁、活锁和饥饿，三者现象上怎么区分？', explanation: '死锁是谁都不动；活锁是都在动但反复退让、始终没有进展；饥饿是某个线程长期抢不到资源，别人一直在推进。' },
      { id: 'lock-optimistic', prompt: '乐观锁在冲突率高的场景为什么反而更慢？', explanation: '每次提交都可能因版本变化失败，计算白做还要重来。冲突率高时悲观锁排队反而更划算，减少无效重算。' },
      { id: 'lock-spin', prompt: '自旋锁适合什么场景？如果临界区执行很久会怎样？', explanation: '适合临界区极短、核数足够的场景，省掉线程挂起唤醒的代价。持锁时间长时其他线程空转烧 CPU，应该改用阻塞锁。' },
      { id: 'lock-reentrant', prompt: '可重入锁解决了什么问题，实现上需要记什么？', explanation: '同一线程重复获取已持有的锁不会自我死锁。实现要记录持有线程标识和重入计数，计数归零才真正释放。' },
      { id: 'lock-db-deadlock', prompt: '数据库死锁和程序内死锁，处理策略有何不同？', explanation: '数据库有死锁检测，发现环路主动回滚代价较小的事务，应用重试即可；程序内没有统一检测，通常靠加锁顺序、超时或锁级别设计预防。' },
      { id: 'lock-rw', prompt: '读写锁在读多写少的场景一定更快吗？', explanation: '取决于实现和写者是否会饿死。读者持续不断时写者可能长期拿不到锁，公平策略又会压低读吞吐，需要按实际读写比例压测。' }
    ]
  },
  {
    id: 'linux',
    role: 'backend',
    title: 'Linux 与线上排查',
    tags: ['负载', '排查', 'strace'],
    sourceName: '小林coding · 操作系统',
    source: 'https://xiaolincoding.com/os/',
    questions: [
      { id: 'linux-first', prompt: '一台线上机器突然变慢，你最先看哪几个指标？', explanation: '先看平均负载，再看 CPU 在用户态、内核态和 IO 等待上的分布，然后看内存与交换、磁盘 IO 延迟、网络重传。先定位是哪类资源饱和再往下钻。' },
      { id: 'linux-load-io', prompt: '负载到了 8，可 CPU 使用率很低，可能是什么原因？', explanation: '大量进程处于不可中断睡眠，通常卡在磁盘或网络文件系统 IO 上。这类等待计入平均负载但不消耗 CPU，要先查磁盘延迟和 dmesg。' },
      { id: 'linux-sy', prompt: 'top 里内核态占比很高，说明什么？', explanation: '系统调用过于频繁、内核锁竞争、网络软中断处理多，或大量小 IO。要结合上下文切换次数和系统调用统计判断方向。' },
      { id: 'linux-diskfull', prompt: '磁盘显示已满，可 du 统计出来的总量对不上，怎么查？', explanation: '有文件被删除但仍被进程持有句柄，空间不会释放。用 lsof 找 deleted 标记的文件，重启对应进程或清空其句柄即可回收。' },
      { id: 'linux-deleted', prompt: '一个日志文件被 rm 了，进程还在往里写，会发生什么？', explanation: '磁盘空间不释放，写入落到已无目录项的文件上，重启进程后才真正回收。日志应该用轮转加清空，而不是直接删除。' },
      { id: 'linux-strace', prompt: '想知道一个卡住的进程到底在等什么，用什么手段？', explanation: 'strace 看它停在哪个系统调用，或看 /proc 下的调用栈与等待通道，Java 场景用 jstack 或 arthas 直接看线程栈和锁持有关系。' },
      { id: 'linux-timewait', prompt: '大量 TIME_WAIT 连接一定是问题吗？什么情况下才需要处理？', explanation: '主动关闭方进入该状态是正常回收流程，能保证末次确认和旧报文不串。只有短连接量大到端口耗尽或内存吃紧时才需要连接复用或内核参数调整。' },
      { id: 'linux-cpu100', prompt: '线上 Java 进程 CPU 打满，怎么快速定位到具体代码？', explanation: '先按线程看 CPU 占用找出高耗线程号，转成十六进制后在 jstack 输出里匹配对应线程栈，多次采样重合的栈就是热点。' }
    ]
  },
  {
    id: 'http',
    role: 'backend',
    title: 'HTTP 协议',
    tags: ['状态码', '幂等', '长连接'],
    sourceName: 'MDN · HTTP 状态码',
    source: 'https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Status',
    questions: [
      { id: 'http-getpost', prompt: 'GET 和 POST 的本质区别在语义还是报文格式？', explanation: '规范约束的是语义：GET 安全且幂等、不应产生副作用，POST 不保证。报文能否带体、长度多少是实现和网关的限制，不是协议定义的差别。' },
      { id: 'http-putpatch', prompt: 'PUT 和 PATCH 在幂等性上有什么差别？', explanation: 'PUT 用完整表示替换资源，重复执行结果一致，天然幂等；PATCH 做局部修改，是否幂等取决于补丁操作本身的定义，增量修改就不幂等。' },
      { id: 'http-301302', prompt: '301 和 302 除了缓存行为，还有什么实际差别？', explanation: '301 表示永久迁移，浏览器和搜索引擎会缓存并转移权重；302 是临时跳转，后续仍访问原地址。用错会让人改不回来或权重流失。' },
      { id: 'http-304', prompt: '服务端是靠什么判断该回 304 而不是完整内容的？', explanation: '客户端带上 ETag 或最后修改时间去询问，服务端比对未变化就回 304 且不带响应体。协商缓存省的是带宽，不是请求次数。' },
      { id: 'http-401403', prompt: '401 和 403 分别在什么情况下返回？', explanation: '401 是未认证或凭证无效，语义上要求先登录；403 是身份已确认但没有该资源的权限，重复登录也没用。' },
      { id: 'http-h2', prompt: 'HTTP/2 的多路复用解决了 HTTP/1.1 的什么问题？', explanation: '1.1 一个连接上请求要排队，队头阻塞明显，浏览器只能开多条连接绕过。2 用二进制分帧在同一条连接上并发交错传输，并压缩头部。' },
      { id: 'http-chunked', prompt: '响应体长度事先不确定时，分块传输解决了什么问题？', explanation: '可以边生成边发送，不必先缓冲整个响应算出长度。每块自带长度，最后以零长度块结束，适合流式输出和大文件代理。' },
      { id: 'http-samesite', prompt: 'Cookie 的 SameSite 属性防的是什么？', explanation: '限制跨站请求自动携带 Cookie，降低跨站请求伪造的成功率。设为严格模式时，从外部链接跳进来首次请求也不带 Cookie。' },
      { id: 'http-keepalive', prompt: 'HTTP 的 Keep-Alive 和 TCP 的 keepalive 是一回事吗？', explanation: '不是。前者是应用层的连接复用约定，让多个请求共用一条连接；后者是传输层的探活机制，长时间空闲后发探测包判断对端是否还在。' },
      { id: 'http-502504', prompt: '502 和 504 分别是谁出了问题？', explanation: '502 是网关从上游收到无法解析的响应或根本连不上；504 是网关等上游响应超时。两者都指向上游服务或其网络，不是客户端。' }
    ]
  },
  {
    id: 'tls',
    role: 'backend',
    title: 'HTTPS 与加密',
    tags: ['TLS', '证书', '加密'],
    sourceName: 'MDN · 传输层安全',
    source: 'https://developer.mozilla.org/zh-CN/docs/Web/Security/Transport_Layer_Security',
    questions: [
      { id: 'tls-whyboth', prompt: 'HTTPS 为什么非对称和对称加密都要用？', explanation: '非对称加密解决密钥协商和身份认证，但速度慢；对称加密用协商出的会话密钥传输数据，兼顾安全与性能。' },
      { id: 'tls-certchain', prompt: '浏览器验证证书时，具体检查了哪几件事？', explanation: '域名是否匹配、是否在有效期内、签名链能否逐级追到受信根证书、以及吊销状态。任何一项不满足就告警。' },
      { id: 'tls-13', prompt: 'TLS 1.3 握手比 1.2 快在哪里？', explanation: '把密钥协商简化为一轮往返，删除静态 RSA 等不安全套件，会话恢复可做到零往返。减少的是往返次数和协商内容，不是加密强度。' },
      { id: 'tls-sni', prompt: 'TLS 加密后，中间人还能看出你在访问哪个域名吗？', explanation: '传统握手里服务器名称指示是明文，能看出域名但看不到路径和内容。加密客户端问候可以把这部分也加密，但部署依赖 DNS 支持。' },
      { id: 'tls-mitm', prompt: '抓包工具装上自己的根证书就能解开 HTTPS，原理是什么？', explanation: '它充当中间人，用自己签发的证书分别与客户端和服务端建立两条独立 TLS 连接，客户端因为信任该根证书而接受伪造证书。' },
      { id: 'tls-pfs', prompt: '前向保密解决了什么风险？', explanation: '每次会话用临时密钥协商，服务端长期私钥以后泄露也解不开历史流量。使用静态 RSA 密钥交换的旧套件不具备这个性质。' },
      { id: 'tls-hsts', prompt: 'HSTS 能防什么？配置不当会带来什么后果？', explanation: '强制浏览器后续只用 HTTPS 访问，防降级劫持。若误设超长时间且证书出问题，用户会在一段时间内完全打不开站点。' },
      { id: 'tls-ticket', prompt: '会话票据和会话 ID 两种恢复方式，状态存在哪里？', explanation: '会话 ID 由服务端保存会话状态；会话票据把状态加密后交给客户端保管，服务端无状态，适合多机部署但要保护好票据密钥。' }
    ]
  }
]
