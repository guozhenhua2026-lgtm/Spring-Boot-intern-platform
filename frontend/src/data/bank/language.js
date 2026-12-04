export const languageTopics = [
  {
    id: 'javabasic',
    role: 'backend',
    title: 'Java 基础与集合',
    tags: ['equals', 'HashMap', '泛型'],
    sourceName: 'JavaGuide · Java 基础',
    source: 'https://javaguide.cn/java/basis/java-basic-questions-01.html',
    questions: [
      { id: 'java-eq', prompt: '两个内容相同的字符串，用等号比较有时为真有时为假，为什么？', explanation: '等号比的是引用。字面量会进常量池被复用，所以可能指向同一对象；new 出来的或运行时拼接的则各自独立。比较内容应该用 equals。' },
      { id: 'java-overload', prompt: '重载和重写，哪个在编译期就定下来了？', explanation: '重载按编译期的静态类型选方法，运行时即便实际类型不同也调用已选定的那个；重写按运行时实际类型动态分派。' },
      { id: 'java-hashmap-power2', prompt: 'HashMap 的容量为什么一定要是 2 的幂？', explanation: '定位下标时可以用按位与代替取模，位运算更快；且容量为 2 的幂时低位掩码能均匀利用哈希值。扩容时元素要么留在原位、要么移动一个旧容量，不必重新计算。' },
      { id: 'java-hashmap-tree', prompt: '链表长度超过阈值就转红黑树，为什么阈值定在 8？', explanation: '链表查询是线性，转树后是 O(log n)，冲突严重时差距明显。按理想哈希分布，长度到 8 的概率已经极低，阈值定在这里可以避免频繁转换的开销。' },
      { id: 'java-hashmap-thread', prompt: 'HashMap 并发写会出什么问题，新版本还会死循环吗？', explanation: '并发扩容可能互相覆盖导致丢数据、size 统计不准。旧实现头插法在并发扩容时可能形成环，新版本改尾插基本消除了环，但仍会读到不一致的中间状态。' },
      { id: 'java-arraylist', prompt: 'ArrayList 什么时候分配数组、扩容扩多少？', explanation: '首次添加才分配默认容量，之后按约 1.5 倍增长并复制到新数组。知道规模时用带容量的构造器可以避免多次复制。' },
      { id: 'java-interface-abstract', prompt: '接口和抽象类都能定义方法，什么时候该用哪个？', explanation: '接口表达能力，可以多实现，适合跨继承体系的契约；抽象类用于共享字段和部分实现，只能单继承。需要复用状态时选抽象类。' },
      { id: 'java-string-loop', prompt: '为什么循环里用加号拼字符串会被提醒改成 StringBuilder？', explanation: '每次加号都会产生新对象并复制已有内容，循环 n 次就是平方级复制。用可变缓冲对象追加，只有最后转成字符串一次。' },
      { id: 'java-generic-erase', prompt: '泛型擦除会带来哪些实际限制？', explanation: '运行时拿不到类型参数，所以不能创建泛型数组、不能用类型参数做 instanceof，静态成员也不能引用类型参数。需要类型信息时只能靠显式传 Class 对象。' },
      { id: 'java-final-ref', prompt: '用 final 修饰一个对象引用，是不能改引用还是不能改对象内容？', explanation: '只保证引用指向不变，对象内部字段依然可以修改。要内容不可变必须让字段本身不可变并封闭所有修改入口。' }
    ]
  },
  {
    id: 'jvm',
    role: 'backend',
    title: 'JVM 内存与 GC',
    tags: ['堆', '垃圾回收', '类加载'],
    sourceName: 'JavaGuide · JVM 垃圾回收',
    source: 'https://javaguide.cn/java/jvm/jvm-garbage-collection.html',
    questions: [
      { id: 'jvm-alloc', prompt: 'new 出来的对象一定分配在堆上吗？', explanation: '通常优先在新生代的 Eden 区分配。如果逃逸分析证明对象不会逃出方法，可能被标量替换或直接在栈上分配，减少堆压力和回收频率。' },
      { id: 'jvm-survivor', prompt: '新生代为什么要分 Eden 和两个 Survivor？', explanation: '新生代对象存活率低，用复制算法最划算，而复制算法需要一块空闲区来接收存活对象。两个 Survivor 轮换，对象每熬过一次回收年龄加一，到阈值晋升老年代。' },
      { id: 'jvm-bigobject', prompt: '大对象直接进老年代会带来什么副作用？', explanation: '短命的大对象占住老年代空间，容易提前触发老年代回收甚至整堆回收。可以调大晋升阈值、减少临时大数组，或者改用可复用的缓冲。' },
      { id: 'jvm-g1', prompt: 'G1 相比 CMS，核心差别是什么？', explanation: 'G1 把堆切成多个区域，按回收收益排优先级，可以设定目标停顿时间；CMS 是标记清除，存在内存碎片且并发失败时要退化。' },
      { id: 'jvm-fullgc', prompt: '哪些情况会触发整堆回收？', explanation: '老年代空间不足、元空间耗尽、晋升时没有连续空间、显式请求回收等。频繁整堆回收通常意味着内存泄漏或堆配置偏小。' },
      { id: 'jvm-parents', prompt: '双亲委派解决的是什么问题？', explanation: '加载类时先交给上级加载器，逐层向上，上级找不到才自己加载。这样核心类不会被自定义的同名类替换，同一个类也不会被不同加载器重复加载。' },
      { id: 'jvm-unload', prompt: '一个类在什么条件下才可能被卸载？', explanation: '它的加载器可被回收、没有实例、没有其他引用、也没有子类。条件非常苛刻，实际只在自定义加载器的插件式场景中比较常见。' },
      { id: 'jvm-refs', prompt: '强、软、弱、虚四种引用，分别用在哪？', explanation: '强引用只要可达就不回收；软引用在内存不足时回收，适合做缓存；弱引用下次回收必清，常用在映射表的键上避免泄漏；虚引用配合引用队列跟踪对象被回收的时机。' },
      { id: 'jvm-cpu-gc', prompt: '线上 CPU 高并且 GC 频繁，你怎么判断是泄漏还是分配过快？', explanation: '先看回收后的存活对象是否持续增长：持续增长多半是泄漏，用堆快照顺着引用链找；回收后能降回低位、只是频率高，则是分配速率问题，从减少临时对象入手。' },
      { id: 'jvm-tlab', prompt: '线程本地分配缓冲解决的是什么开销？', explanation: '多线程同时申请堆空间会在分配指针上竞争。每个线程先占一小块缓冲区自己分配，用完再申请新块并同步一次，把竞争降到很低。' }
    ]
  },
  {
    id: 'threadpool',
    role: 'backend',
    title: '线程池与 JUC',
    tags: ['线程池', 'volatile', 'AQS'],
    sourceName: 'JavaGuide · Java 并发',
    source: 'https://javaguide.cn/java/concurrent/java-thread-pool-summary.html',
    questions: [
      { id: 'pool-order', prompt: '核心线程满了、任务队列也满了，新提交的任务会怎样？', explanation: '先尝试入队，队列满才创建新线程直到最大线程数，再满就按拒绝策略处理。所以无界队列会让最大线程数形同虚设。' },
      { id: 'pool-executors', prompt: '为什么不建议直接用工厂方法创建固定大小线程池？', explanation: '它们用的是无界队列，任务堆积时会一直占内存直到耗尽。生产上应显式指定有界队列、最大线程数和拒绝策略，让压力可见可控。' },
      { id: 'pool-size', prompt: '线程数按什么依据估算？CPU 密集和 IO 密集差别在哪？', explanation: 'CPU 密集接近核数，多了只是增加切换开销；IO 密集可以按等待时间与计算时间的比例放大。公式只是起点，最终要压测看吞吐和延迟。' },
      { id: 'pool-reject', prompt: '四种拒绝策略分别意味着什么？', explanation: '抛异常让调用方感知失败、由提交线程自己执行形成反压、丢弃队列中最老的任务、以及静默丢弃。选哪种取决于能否丢任务、能否接受变慢。' },
      { id: 'pool-exception', prompt: '线程池里的任务抛了异常，现象上会有什么不同？', explanation: '直接执行的任务异常会让线程终止并由池补一个新线程，异常打印在控制台；用提交方式返回 Future 时异常被包住，不调用获取结果就完全看不到。' },
      { id: 'java-volatile', prompt: 'volatile 保证了什么，又没保证什么？', explanation: '保证写入后其他线程可见，并禁止相关指令重排。但不保证复合操作原子性，自增仍然需要原子类或加锁。' },
      { id: 'java-sync-upgrade', prompt: 'synchronized 的锁升级过程是怎样的？', explanation: '从无锁到偏向锁再到轻量级锁，竞争激烈时升级为重量级锁并让线程阻塞。偏向锁在新版本已默认关闭，因为它带来的撤销成本常常超过收益。' },
      { id: 'java-aqs', prompt: 'AQS 的核心设计可以概括成哪两样东西？', explanation: '一个表示同步状态的可变整数，加一条先进先出的等待队列。子类只定义状态如何获取与释放，排队、阻塞、唤醒由框架统一处理。' },
      { id: 'java-threadlocal-leak', prompt: 'ThreadLocal 为什么会内存泄漏，怎么避免？', explanation: '它存在线程自带的映射表里，键是弱引用会被回收，值却是强引用仍挂在线程上。线程长期存活时这些值一直占内存，用完必须显式清理。' },
      { id: 'java-completable', prompt: 'CompletableFuture 相比普通 Future 多解决了什么？', explanation: '普通 Future 只能阻塞取结果。它支持回调链式处理、多个任务的依赖编排、任意一个或全部完成的组合，以及异常的统一处理。' }
    ]
  },
  {
    id: 'javaoop',
    role: 'backend',
    title: '面向对象与对象契约',
    tags: ['equals', '多态', '内部类'],
    sourceName: 'JavaGuide · Java 基础',
    source: 'https://javaguide.cn/java/basis/java-basic-questions-02.html',
    questions: [
      { id: 'oop-eq-hash', prompt: '只重写了 equals 没重写 hashCode，放进 HashSet 会怎样？', explanation: '去重靠先比哈希再比内容。两个内容相同的对象哈希不同，会落进不同的桶，于是同时存在；反过来拿一个等价的新对象去查也查不到。' },
      { id: 'oop-mutable-key', prompt: '把对象当 HashMap 的键，之后又改了它的字段，为什么再也取不出来？', explanation: '存的时候按当时的字段算出哈希定位到某个桶，改完字段哈希值变了，查找会走另一个桶。所以键要么用不可变对象，要么存进去就别再改。' },
      { id: 'oop-deep-copy', prompt: 'clone 出来的对象改了引用字段，原对象也跟着变，怎么才算深拷贝？', explanation: '默认的 clone 是浅拷贝，只复制字段值，引用仍然指向同一块内存。深拷贝要递归复制每个可变引用，或者干脆序列化再反序列化一遍。' },
      { id: 'oop-null-overload', prompt: '重载方法一个收包装类型一个收基本类型，传 null 会走哪个？', explanation: '基本类型不能为 null，所以只能选包装类型。如果两个重载都是引用类型且互不相关，编译器无法判断，直接报错要求强转。' },
      { id: 'oop-static-dispatch', prompt: 'static 方法能被重写吗？子类写一个同名同参的方法算什么？', explanation: '静态方法在编译期按声明类型绑定，不参与动态分派。子类写的那个只是隐藏父类方法，用父类引用调用仍然执行父类那一个。' },
      { id: 'oop-init-order', prompt: 'new 一个子类对象，父类静态块、实例块、构造器谁先执行？', explanation: '类加载时先父类静态块再子类静态块，且只执行一次；之后每次创建对象是父类实例块、父类构造器、子类实例块、子类构造器。' },
      { id: 'oop-inner-leak', prompt: '非静态内部类的对象被外部长期持有，为什么可能泄漏？', explanation: '它隐式持有一个指向外部实例的引用，只要内部类对象活着，整个外部对象都回收不掉。不需要访问外部成员时应该声明成静态嵌套类。' },
      { id: 'oop-default-conflict', prompt: '一个类实现了两个接口，两个接口有同签名的默认方法，会怎样？', explanation: '编译不通过，编译器不会替你选。必须在实现类里显式重写，需要复用某一方时用接口名加 super 限定调用。' },
      { id: 'oop-string-immutable', prompt: 'String 为什么设计成不可变的？', explanation: '不可变才能安全地共享：常量池可以复用同一份、哈希值能缓存、多线程传递不需要额外同步，作为 Map 的键也不会失效。' },
      { id: 'oop-wrapper-cache', prompt: '两个 127 的包装类用等号比较为真，换成 128 就为假，为什么？', explanation: '包装类对常用小整数做了缓存，范围内的值直接复用同一对象。超出范围每次装箱都新建实例，等号自然为假，比较数值要用 equals。' },
      { id: 'oop-boxing-npe', prompt: '三目表达式两边一个是包装类型一个是基本类型，为什么会空指针？', explanation: '两边类型不一致时会做类型提升，包装类被自动拆箱。值为 null 时拆箱就抛空指针，这种写法在分支里藏得很深。' },
      { id: 'oop-abstract-ctor', prompt: '抽象类不能实例化，为什么还允许写构造器？', explanation: '构造器是给子类用的。子类创建对象时一定会先调用父类构造器完成父类字段初始化，抽取公共初始化逻辑正好放在这里。' }
    ]
  },
  {
    id: 'javaexception',
    role: 'backend',
    title: '异常与资源管理',
    tags: ['finally', 'try-with-resources', '事务回滚'],
    sourceName: 'JavaGuide · Java 基础',
    source: 'https://javaguide.cn/java/basis/java-basic-questions-03.html',
    questions: [
      { id: 'exc-finally-return', prompt: 'finally 里写了 return，会有什么后果？', explanation: '它会覆盖 try 里的返回值，更糟的是把正在抛出的异常也一并吞掉，问题现场彻底消失。finally 只该做清理，不该有返回语句。' },
      { id: 'exc-suppressed', prompt: 'try 里抛了异常，关闭资源时又抛了一个，怎么能同时看到两个？', explanation: '自动资源管理会把关闭时的异常挂成主异常的抑制异常，主异常仍然是抛出去的那个，另一个在堆栈里能看到。手写 finally 关闭则会互相覆盖。' },
      { id: 'exc-checked', prompt: '什么时候该定义受检异常，什么时候用运行时异常？', explanation: '调用方有可能恢复、必须处理的情况用受检异常，强制它在签名里面对；参数非法、状态错误这类编程失误用运行时异常，不该逼着每层都写 catch。' },
      { id: 'exc-cause', prompt: '捕获后抛自定义异常，为什么一定要把原异常传进去？', explanation: '不传就断掉了堆栈链，只剩一句笼统的提示，排查时不知道底层到底哪行出错。包装时把原异常作为原因带上，才能一层层追到根。' },
      { id: 'exc-cost', prompt: '异常为什么被认为开销大，能不能拿它做流程控制？', explanation: '创建异常时要把整个调用栈快照下来，抛得频繁会明显拖慢。正常的业务分支应该用返回值判断，异常只留给真正的意外情况。' },
      { id: 'exc-override-throws', prompt: '重写方法时能抛父类方法没有声明的受检异常吗？', explanation: '不能。调用方是按父类签名写的代码，它没准备处理这个异常。子类只能抛相同或更窄的异常，运行时异常不受这个限制。' },
      { id: 'exc-order', prompt: '多个 catch 里父类异常写在子类前面，会怎样？', explanation: '编译报错说已经被捕获过。子类异常必须排在前面，否则永远轮不到它，后面的分支成了死代码。' },
      { id: 'exc-tx', prompt: 'Service 里 catch 住异常没往外抛，事务为什么没回滚？', explanation: '声明式事务靠异常向外传播来判断成败，异常被吞掉，框架认为方法正常结束就提交了。要回滚得重新抛出，或者显式标记当前事务为回滚状态。' },
      { id: 'exc-error', prompt: '内存溢出属于 Exception 吗，能不能 catch 住继续跑？', explanation: '它属于 Error，和 Exception 是同级的。语法上可以捕获，但堆已经耗尽，后续几乎任何操作都可能再失败，通常记录后让它退出更安全。' },
      { id: 'exc-finally-close', prompt: '为什么在 finally 里手动关流容易写出新问题？', explanation: '关闭动作本身可能抛异常，从而覆盖掉 try 里的原始异常；流对象如果没成功创建还可能空指针。这就是自动资源管理要解决的问题。' }
    ]
  },
  {
    id: 'javastream',
    role: 'backend',
    title: 'Java 8+ 语言特性',
    tags: ['Lambda', 'Stream', 'Optional'],
    sourceName: 'JavaGuide · Java 8 新特性',
    source: 'https://javaguide.cn/java/new-features/java8-common-new-features.html',
    questions: [
      { id: 'stream-lambda-sugar', prompt: 'Lambda 是匿名内部类的语法糖吗？', explanation: '不是。匿名内部类会真的生成一个类文件，Lambda 走的是动态调用指令，运行时才绑定实现，类数量和执行开销都更小。' },
      { id: 'stream-lazy', prompt: '写了一串 filter 和 map，结果什么都没发生，为什么？', explanation: '中间操作只记录处理步骤，是惰性的。必须有终止操作触发，整条流水线才会从头遍历一次数据，也才谈得上短路优化。' },
      { id: 'stream-once', prompt: '同一个 Stream 遍历第二次为什么报错？', explanation: '流是对数据源的一次性视图，终止操作后就消耗掉了。中间操作返回的是新流，但源头只能被遍历一次，要复用就重新从集合取流。' },
      { id: 'stream-parallel', prompt: 'parallelStream 用起来很方便，坑在哪？', explanation: '它共用全局的公共线程池，里面跑阻塞任务会拖累整个进程；共享可变状态没有同步保证；有顺序要求的操作还要额外合并成本。' },
      { id: 'stream-sorted-limit', prompt: '先对全部数据排序再取前几条，为什么比预想的慢？', explanation: '排序是有状态的中间操作，必须把所有元素收齐才能开始，后面的取前几条因此无法提前结束。数据量大时会一次性占用大量内存。' },
      { id: 'stream-findfirst', prompt: '并行流里取第一个和取任意一个，差别在哪？', explanation: '取第一个要保证遇到顺序，并行时必须等前面的分段都有结论，代价高；取任意一个谁先算完就返回，适合不关心顺序的场景。' },
      { id: 'stream-optional-field', prompt: 'Optional 为什么不适合当字段和参数？', explanation: '它本身还可能被赋成 null，等于多一层判空；而且它没有实现序列化，放进实体类会出问题。它设计出来是为了明确表达"可能没有返回值"。' },
      { id: 'stream-orelse', prompt: 'orElse 和 orElseGet 用错了会有什么浪费？', explanation: 'orElse 的参数是直接求值的，无论有没有值都会先把备选对象创建出来；orElseGet 传的是函数，只有为空才执行。备选逻辑昂贵时差别很明显。' },
      { id: 'stream-default-method', prompt: '接口后来加方法，为什么老实现类不用改？', explanation: '新加的是默认方法，接口里给了实现，实现类不覆盖就继承。如果加成抽象方法，所有已有实现类立刻编译失败。' },
      { id: 'stream-record', prompt: 'record 和 Lombok 生成的类，本质区别是什么？', explanation: 'record 是语言层面的不可变数据载体，字段终态、访问器、相等判断和打印都由编译器生成，且不能被继承；Lombok 是编译期改写字节码，字段可变、还能继承。' },
      { id: 'stream-switch', prompt: '新的 switch 箭头写法解决了老写法的什么问题？', explanation: '老写法漏写 break 会一路穿透，容易出隐蔽 bug。箭头形式天然不穿透，用作表达式时还要求覆盖所有分支，漏了编译不过。' },
      { id: 'stream-var', prompt: '局部变量类型推断不是万能的，哪些地方用不了？', explanation: '只能用在有初始化值的局部变量上，成员变量、方法参数、返回值都不行；而且必须能推断出唯一类型，赋 null 或 Lambda 都会失败。' }
    ]
  },
  {
    id: 'javaioreflect',
    role: 'backend',
    title: 'IO、反射与代理',
    tags: ['NIO', '零拷贝', '动态代理'],
    sourceName: 'JavaGuide · Java IO',
    source: 'https://javaguide.cn/java/io/io-basis.html',
    questions: [
      { id: 'io-model', prompt: 'BIO、NIO、AIO 三者的核心区别在哪？', explanation: 'BIO 一个连接占一个线程，读完才能干别的；NIO 用多路复用，一个线程轮询多个通道的就绪事件；AIO 由内核完成读写后回调，应用不参与等待。' },
      { id: 'io-flip', prompt: '往 Buffer 写完后为什么要调用 flip？', explanation: '写完时位置指针停在末尾，此时直接读会读不到数据。flip 把上限设为当前位置、位置归零，等于从写模式切换到读模式。' },
      { id: 'io-selector', prompt: '一个线程怎么管理上万个连接？', explanation: '把通道注册到选择器上，线程只在选择器上等待，内核告诉它有哪几个通道就绪，再针对性处理。没有数据时线程不占用，不需要一连接一线程。' },
      { id: 'io-zerocopy', prompt: '零拷贝到底省掉了哪几次复制？', explanation: '常规读文件再发出去，数据要在内核缓冲和用户缓冲之间来回搬两趟。零拷贝让内核直接把数据从页缓存送到网卡，应用只发指令，不碰数据本身。' },
      { id: 'io-reflect-slow', prompt: '反射为什么比直接调用慢？', explanation: '每次调用都要解析方法签名、检查访问权限、做参数装箱，而且难以被即时编译内联。把查找结果缓存成方法对象、必要时放开权限检查能缓解大半。' },
      { id: 'io-retention', prompt: '注解的保留策略三种取值，分别什么时候还能读到？', explanation: '源码级只在编译期有效，编完就丢；字节码级留在类文件里但运行时读不到；运行时级才能通过反射拿到，框架基本都要求这一种。' },
      { id: 'io-proxy-jdk', prompt: 'JDK 动态代理为什么必须提供接口？', explanation: '它是在运行时生成一个实现了同样接口的新类，方法调用被转发到处理器里。没有接口就没有可代理的方法签名，也就无从生成。' },
      { id: 'io-proxy-cglib', prompt: 'CGLIB 怎么代理没有接口的类，有什么限制？', explanation: '它生成目标类的子类并覆盖方法，在调用前后插入逻辑。所以终态类和终态方法代理不了，私有方法也拦截不到。' },
      { id: 'io-serial-uid', prompt: '序列化版本号改了会怎样？', explanation: '反序列化时要拿流里的版本号和本地类比对，不一致直接抛版本不兼容异常。显式声明它，是为了让新增字段这类小改动不至于读不了旧数据。' },
      { id: 'io-transient', prompt: '有些字段不想被序列化，怎么处理？', explanation: '加瞬时修饰符即可，反序列化后它会是默认值。需要自定义加密或格式时，可以自己实现读写方法来控制。' },
      { id: 'io-spi', prompt: 'JDBC 驱动现在不用写 Class.forName，靠的是什么？', explanation: '服务加载机制会在类路径下扫描约定的配置目录，把实现类全列出来并实例化。驱动包里注册了静态块，加载即完成注册。' },
      { id: 'io-classloader-hot', prompt: '用自定义类加载器实现热部署，原理是什么？', explanation: '同一个类由不同加载器加载会被视为不同的类。每次更新都新建一个加载器加载新版本，旧版本随旧加载器失去引用一起被卸载。' }
    ]
  },
  {
    id: 'pythonbase',
    role: 'backend',
    title: 'Python 语言特性',
    tags: ['GIL', '深浅拷贝', '装饰器'],
    sourceName: 'Python 官方文档 · 教程',
    source: 'https://docs.python.org/zh-cn/3/tutorial/controlflow.html',
    questions: [
      { id: 'py-default-arg', prompt: '函数默认参数写成空列表，为什么会"记住"上次的数据？', explanation: '默认值在函数定义时求值一次，之后每次调用都复用同一个对象。所以它会跨调用累积，正确做法是默认写空值，进函数再判断创建。' },
      { id: 'py-is-eq', prompt: 'is 和 == 有什么区别，为什么小整数用 is 比较常常为真？', explanation: 'is 比的是是否同一个对象，== 比的是值。小整数和短字符串有内部缓存，同值可能复用同一对象，但这是实现细节，不该依赖它判断相等。' },
      { id: 'py-gil', prompt: '有全局解释器锁，Python 多线程还有意义吗？', explanation: '计算密集的多线程确实只能轮流跑，拿不到并行。但等网络、等磁盘时锁会释放，IO 密集场景仍然有效；要压满多核就得多进程。' },
      { id: 'py-copy', prompt: '赋值、浅拷贝、深拷贝三者的区别？', explanation: '赋值只是多一个名字指向同一对象；浅拷贝新建外层容器但内部元素仍是共享的；深拷贝递归复制所有层级，互不影响。' },
      { id: 'py-gen-expr', prompt: '列表推导和生成器表达式怎么选？', explanation: '前者立刻构造完整列表，占内存但能反复遍历、能取长度；后者按需产出，省内存，但只能遍历一次。数据量大且只过一遍时选后者。' },
      { id: 'py-decorator', prompt: '装饰器凭什么能改变函数的行为？', explanation: '函数是一等对象，可以作为参数传入、在内部定义并返回。装饰器就是接收原函数、返回包装函数的可调用对象，调用时执行的是包装后的版本。' },
      { id: 'py-with', prompt: 'with 是怎么保证出错也会释放资源的？', explanation: '它依赖上下文管理器协议：进入时调用一个方法拿资源，退出时无论正常结束还是抛异常都会调用另一个方法做清理，异常信息也会传给清理逻辑。' },
      { id: 'py-tuple-mutable', prompt: '元组是不可变的，那里面放了列表还能改吗？', explanation: '不可变指的是元组持有的元素引用不能换，元素自身如果是可变对象照样能改。所谓"不可变"是浅层的。' },
      { id: 'py-dict-order', prompt: '字典查找为什么接近常数时间，新版为什么还有序？', explanation: '底层是哈希表，按哈希直接定位槽位，平均与元素个数无关。新实现把索引表和条目数组分开，条目按插入顺序追加，所以遍历顺序稳定。' },
      { id: 'py-mro', prompt: '多重继承时，方法到底按什么顺序找？', explanation: '按 C3 线性化算出一条顺序，保证子类排在父类前、且各父类的相对次序不乱。父类方法用 super 调用时会沿着这条链继续往下走，而不是回到直接父类。' },
      { id: 'py-typing', prompt: '写了类型标注，运行时会检查吗？', explanation: '不会，标注只是给编辑器和静态检查工具看的元数据，传错类型照样能跑。要运行时校验只能自己判断，或者用带校验的数据模型库。' },
      { id: 'py-iter', prompt: '可迭代对象和迭代器有什么区别？', explanation: '可迭代对象能交出迭代器，本身不一定有状态；迭代器自己记着走到哪了，只能往前走一次，用完就耗尽。' }
    ]
  }
]
