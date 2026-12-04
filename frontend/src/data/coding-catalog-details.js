// 在线编程「目录题」详细题面：描述、示例、内置用例、参考思路
// 键是题目名称，Coding.vue 里的 makeChapter 会按名称合并进对应 item
export const catalogDetails = {
  /* ── AI 新题型篇：需求拆解 ───────────────────────────── */
  从自然语言需求提取函数契约: {
    description:
      '需求文档里通常会写一句「实现函数 xxx(a, b)」。请实现 solution(text)，从这句话里提取函数名和参数名：函数名是「函数」后面到左括号之间的名字，参数是括号内按逗号分隔的名字（忽略空格，允许没有参数）。如果文本里没有这种写法，返回 { name: "", params: [] }。',
    hint: '用正则 /函数\\s*([A-Za-z_$][\\w$]*)\\s*\\(([^)]*)\\)/ 取出名字和参数串，再把参数串按逗号切开、去掉空白和空项。',
    starter:
      'function solution(text) {\n  // 返回 { name, params }\n\n}\n\nconsole.log(solution("请实现函数 pairSum(values, target)，返回两个下标"));',
    samples: [
      { input: 'text = "请实现函数 pairSum(values, target)，返回两个下标"', output: '{ name: "pairSum", params: ["values", "target"] }' },
      { input: 'text = "实现函数 normalize() 即可"', output: '{ name: "normalize", params: [] }' },
      { input: 'text = "这段需求没有写明函数签名"', output: '{ name: "", params: [] }' }
    ],
    tests: [
      { args: ['请实现函数 pairSum(values, target)，返回两个下标'], expected: { name: 'pairSum', params: ['values', 'target'] } },
      { args: ['实现函数 normalize() 即可'], expected: { name: 'normalize', params: [] } },
      { args: ['这段需求没有写明函数签名'], expected: { name: '', params: [] } }
    ],
    solution: '先用正则匹配「函数」到括号之间的部分，拿到函数名；再取括号内内容，按逗号切分并过滤空字符串。匹配不到就返回空契约。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)'
  },
  为模糊需求补齐边界条件: {
    description:
      '需求只说「取值在 min 到 max 之间」时，测试至少要覆盖越界两侧。请实现 solution(range)，range 形如 { min, max }，返回 [min - 1, min, max, max + 1] 四个边界值；如果 min 大于 max（需求本身写错了），返回空数组 []。',
    hint: '直接构造四个值即可，注意先判断 min > max 的情况。',
    starter:
      'function solution(range) {\n  // 返回 [min - 1, min, max, max + 1] 或 []\n\n}\n\nconsole.log(solution({ min: 1, max: 100 }));',
    samples: [
      { input: 'range = { min: 1, max: 100 }', output: '[0, 1, 100, 101]', explanation: '0 和 101 分别验证左右越界。' },
      { input: 'range = { min: 0, max: 0 }', output: '[-1, 0, 0, 1]' },
      { input: 'range = { min: 5, max: 3 }', output: '[]', explanation: '区间上下界写反了，属于需求缺陷，直接返回空。' }
    ],
    tests: [
      { args: [{ min: 1, max: 100 }], expected: [0, 1, 100, 101] },
      { args: [{ min: 0, max: 0 }], expected: [-1, 0, 0, 1] },
      { args: [{ min: 5, max: 3 }], expected: [] }
    ],
    solution: '判断 min > max 时返回 []，否则返回四个边界值组成的数组。',
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(1)'
  },
  把多步骤需求拆成可测试子任务: {
    description:
      '一段需求常用「先…再…然后…最后…」串起多个步骤。请实现 solution(text)，按这几个连接词切分，返回子任务数组：每个子任务去掉首尾空白和末尾的逗号、句号；空片段直接丢掉。如果句子里没有连接词，整句作为一个子任务返回。',
    hint: '用 split(/先|再|然后|最后/) 切分，再逐段 trim 并去掉尾部标点。',
    starter:
      'function solution(text) {\n  // 返回子任务数组\n\n}\n\nconsole.log(solution("先校验参数，再查询数据库，最后返回结果"));',
    samples: [
      { input: 'text = "先校验参数，再查询数据库，最后返回结果"', output: '["校验参数", "查询数据库", "返回结果"]' },
      { input: 'text = "先读文件，再解析内容，然后校验格式，最后写入数据库"', output: '["读文件", "解析内容", "校验格式", "写入数据库"]' },
      { input: 'text = "直接返回结果"', output: '["直接返回结果"]' }
    ],
    tests: [
      { args: ['先校验参数，再查询数据库，最后返回结果'], expected: ['校验参数', '查询数据库', '返回结果'] },
      { args: ['先读文件，再解析内容，然后校验格式，最后写入数据库'], expected: ['读文件', '解析内容', '校验格式', '写入数据库'] },
      { args: ['直接返回结果'], expected: ['直接返回结果'] }
    ],
    solution: '按连接词切分后逐段清洗：trim、去掉末尾标点、丢弃空段。没有连接词时 split 会返回整句，天然满足要求。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)'
  },

  /* ── AI 新题型篇：审查与修复 ─────────────────────────── */
  定位数组边界错误: {
    description:
      '下面这段求和的代码把循环条件写成了 i <= values.length，最后一次会读到 undefined，结果变成 NaN：\nfor (let i = 0; i <= values.length; i++) total += values[i];\n请实现修复后的 solution(values)，正确返回数组元素之和；空数组返回 0。写完后想一想：为什么 <= 会多跑一轮？',
    hint: '最后一个合法下标是 values.length - 1，条件是 i < values.length 才对。',
    starter:
      'function solution(values) {\n  // 返回所有元素之和，空数组返回 0\n\n}\n\nconsole.log(solution([1, 2, 3]));',
    samples: [
      { input: 'values = [1, 2, 3]', output: '6', explanation: '错误版本会多读一次 values[3]（undefined），结果变成 NaN。' },
      { input: 'values = []', output: '0', explanation: '空数组时错误版本会读一次 undefined，同样得到 NaN。' },
      { input: 'values = [-1, 1]', output: '0' }
    ],
    tests: [
      { args: [[1, 2, 3]], expected: 6 },
      { args: [[]], expected: 0 },
      { args: [[-1, 1]], expected: 0 }
    ],
    solution: '遍历时把上界收一位（i < values.length），或者直接用 reduce 从 0 开始累加。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)'
  },
  检查异步请求竞态: {
    description:
      '同时发起多个请求时，先发的可能后回来，把新结果覆盖成旧结果。请实现 solution(delays)：按 delays 的长度同时发起请求，第 i 个请求在 delays[i] 毫秒后返回字符串 "req-" + i；函数返回一个 Promise，只在最后发起的那次请求完成时 resolve 成它的结果（前面先回来的结果全部丢弃）。',
    hint: '记录「最后发起的序号」，每个请求完成时比较自己的序号，只有等于最后序号才 resolve。',
    starter:
      'function solution(delays) {\n  return new Promise(resolve => {\n    // 同时发起请求，只采纳最后发起的那次结果\n\n  });\n}\n\nsolution([30, 10, 20]).then(console.log);',
    samples: [
      { input: 'delays = [30, 10, 20]', output: '"req-2"', explanation: '第 0、1 个请求先回来，但最后一次发起的是第 2 个，最终采纳 req-2。' },
      { input: 'delays = [5]', output: '"req-0"' },
      { input: 'delays = [0, 0]', output: '"req-1"' }
    ],
    tests: [
      { args: [[30, 10, 20]], expected: 'req-2' },
      { args: [[5]], expected: 'req-0' },
      { args: [[0, 0]], expected: 'req-1' }
    ],
    solution: '用 last = delays.length - 1 记下最后序号，每个 setTimeout 回调里判断 i === last 才 resolve。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)'
  },
  为修复补充回归用例: {
    description:
      '修完 bug 要把历史用例跑一遍，确认没有把别的地方改坏。请实现 solution(cases, outputs)：cases 是 [{ input, expected }] 组成的用例列表，outputs 是修复后实现依次跑出的结果。逐个比较 expected 与 outputs[i]，返回不匹配用例的序号（从 1 开始）组成的数组；outputs 长度不够时，缺的用例也算不匹配。',
    hint: '遍历 cases，用 i >= outputs.length 或 JSON.stringify 比较结果。',
    starter:
      'function solution(cases, outputs) {\n  // 返回不匹配用例的序号数组（1-based）\n\n}\n\nconsole.log(solution([{ input: [1, 2], expected: 3 }], [3]));',
    samples: [
      { input: 'cases = [{ input: [1,2], expected: 3 }, { input: [], expected: 0 }], outputs = [3, 1]', output: '[2]', explanation: '第 1 个用例通过，第 2 个期望 0 实际 1。' },
      { input: 'cases = [{ expected: 1 }, { expected: 2 }], outputs = [1, 2]', output: '[]' },
      { input: 'cases = [{ expected: 1 }, { expected: 2 }], outputs = [1]', output: '[2]', explanation: 'outputs 缺一项，视为不匹配。' }
    ],
    tests: [
      { args: [[{ input: [1, 2], expected: 3 }, { input: [], expected: 0 }], [3, 1]], expected: [2] },
      { args: [[{ expected: 1 }, { expected: 2 }], [1, 2]], expected: [] },
      { args: [[{ expected: 1 }, { expected: 2 }], [1]], expected: [2] }
    ],
    solution: '按下标遍历 cases，outputs 越界或值不相等就记录 i + 1，最后返回记录数组。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)'
  },

  /* ── AI 新题型篇：结构化输出 ─────────────────────────── */
  '校验 JSON 字段与类型': {
    description:
      '模型返回的 JSON 常常少字段或类型不对。请实现 solution(data, schema)：schema 形如 { name: "string", age: "number" }，值是要校验的类型名（支持 string、number、boolean、object、array）。按 schema 的键顺序检查，返回「字段缺失或类型不符」的字段名数组；全部通过返回 []。',
    hint: '类型判断用 typeof 加 Array.isArray，number 还要排除 NaN。',
    starter:
      'function solution(data, schema) {\n  // 返回不符合要求的字段名数组\n\n}\n\nconsole.log(solution({ name: 1, age: 20 }, { name: "string", age: "number" }));',
    samples: [
      { input: 'data = { name: 1, age: 20 }, schema = { name: "string", age: "number" }', output: '["name"]' },
      { input: 'data = { name: "林晓" }, schema = { name: "string", age: "number" }', output: '["age"]', explanation: '字段缺失也算不符合。' },
      { input: 'data = { name: "林晓", age: 20 }, schema = { name: "string", age: "number" }', output: '[]' }
    ],
    tests: [
      { args: [{ name: 1, age: 20 }, { name: 'string', age: 'number' }], expected: ['name'] },
      { args: [{ name: '林晓' }, { name: 'string', age: 'number' }], expected: ['age'] },
      { args: [{ name: '林晓', age: 20 }, { name: 'string', age: 'number' }], expected: [] }
    ],
    solution: '遍历 schema 的键，按类型名分支判断；缺失、类型不符都记录键名，保持 schema 顺序。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  合并分段生成结果: {
    description:
      '长文本分段生成后，相邻两段常常有一小段重复（上一段的结尾又出现在下一段开头）。请实现 solution(chunks)：按顺序拼接，拼接前先找出前一段结尾与后一段开头的最大重叠长度，去掉这截重复；没有重叠就直接相接。返回合并后的字符串。',
    hint: '从大到小尝试重叠长度，用 a.endsWith(b.slice(0, k)) 判断。',
    starter:
      'function solution(chunks) {\n  // 返回去掉重叠后拼接的字符串\n\n}\n\nconsole.log(solution(["你好，我是", "我是拾职助手"]));',
    samples: [
      { input: 'chunks = ["你好，我是", "我是拾职助手"]', output: '"你好，我是拾职助手"', explanation: '重叠部分是「我是」，只保留一次。' },
      { input: 'chunks = ["abc", "def"]', output: '"abcdef"' },
      { input: 'chunks = ["aaaa", "aa"]', output: '"aaaa"', explanation: '最大重叠 2，第二段整段被吸收。' }
    ],
    tests: [
      { args: [['你好，我是', '我是拾职助手']], expected: '你好，我是拾职助手' },
      { args: [['abc', 'def']], expected: 'abcdef' },
      { args: [['aaaa', 'aa']], expected: 'aaaa' }
    ],
    solution: '维护结果串，每次取新段，从 min(a.length, b.length) 向下找最大重叠长度 k，再拼上 b.slice(k)。',
    timeComplexity: 'O(n·m)',
    spaceComplexity: 'O(n)'
  },
  比较候选答案与测试期望: {
    description:
      '判断候选输出是否正确，不能直接比 JSON 字符串（键顺序会变）。请实现 solution(actual, expected)：做深度比较，支持数组和嵌套对象，完全相等返回 []；不相等返回第一个差异的路径数组，路径每一级用键名或下标字符串表示（例如 [{ a: 1 }] 里 a 不同返回 ["a"]，嵌套数组返回 ["1", "0"]）。',
    hint: '先比类型，再比数组长度或对象键集合，最后递归；遇到第一个差异立即返回当前路径。',
    starter:
      'function solution(actual, expected) {\n  // 相等返回 []，否则返回差异路径数组\n\n}\n\nconsole.log(solution({ a: 1, b: 2 }, { a: 1, b: 3 }));',
    samples: [
      { input: 'actual = [1, 2], expected = [1, 2]', output: '[]' },
      { input: 'actual = { a: 1, b: 2 }, expected = { a: 1, b: 3 }', output: '["b"]' },
      { input: 'actual = [1, [2, 3]], expected = [1, [2, 4]]', output: '["1", "1"]' }
    ],
    tests: [
      { args: [[1, 2], [1, 2]], expected: [] },
      { args: [{ a: 1, b: 2 }, { a: 1, b: 3 }], expected: ['b'] },
      { args: [[1, [2, 3]], [1, [2, 4]]], expected: ['1', '1'] }
    ],
    solution: '递归比较：类型不同直接返回当前路径；数组比长度和逐项；对象比键集合并逐键递归。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(d)'
  },

  /* ── 算法学习篇：补充题 ─────────────────────────────── */
  合并两个有序链表: {
    description:
      '给定两条升序链表，节点结构为 { val, next }，请把它们合并成一条升序链表并返回新的头节点。可以复用原有节点，不需要新建节点。',
    hint: '用哑节点简化头节点处理，每次比较两条链表当前节点的值，把较小的接到结果尾部。',
    starter:
      'function solution(a, b) {\n  // 返回合并后的链表头\n\n}\n\nconst a = { val: 1, next: { val: 3, next: { val: 5, next: null } } };\nconst b = { val: 2, next: { val: 4, next: null } };\nconsole.log(solution(a, b));',
    samples: [
      { input: 'a = 1 → 3 → 5, b = 2 → 4', output: '1 → 2 → 3 → 4 → 5' },
      { input: 'a = null, b = 1 → 2', output: '1 → 2' },
      { input: 'a = null, b = null', output: 'null' }
    ],
    tests: [
      { args: [{ val: 1, next: { val: 3, next: { val: 5, next: null } } }, { val: 2, next: { val: 4, next: null } }], expected: [1, 2, 3, 4, 5] },
      { args: [null, { val: 1, next: { val: 2, next: null } }], expected: [1, 2] },
      { args: [null, null], expected: null }
    ],
    solution: '哑节点 + 尾指针：每次把较小的节点接到尾部并前移，某条链表走完后接上另一条剩余部分。',
    timeComplexity: 'O(m + n)',
    spaceComplexity: 'O(1)'
  },
  按频次排列元素: {
    description:
      '给定数组 values，按元素出现次数从多到少重新排列并返回；出现次数相同的元素，保持它们在原数组中首次出现的先后顺序。',
    hint: '先统计频次和首次出现下标，再按 (频次降序, 首次下标升序) 排序。',
    starter:
      'function solution(values) {\n  // 返回按频次排列的新数组\n\n}\n\nconsole.log(solution([4, 5, 4, 6, 5, 4]));',
    samples: [
      { input: 'values = [4, 5, 4, 6, 5, 4]', output: '[4, 4, 4, 5, 5, 6]', explanation: '4 出现 3 次，5 出现 2 次，6 出现 1 次。' },
      { input: 'values = ["b", "a", "b", "c", "a"]', output: '["b", "b", "a", "a", "c"]', explanation: 'b 和 a 都是 2 次，b 先出现所以排前面。' },
      { input: 'values = []', output: '[]' }
    ],
    tests: [
      { args: [[4, 5, 4, 6, 5, 4]], expected: [4, 4, 4, 5, 5, 6] },
      { args: [['b', 'a', 'b', 'c', 'a']], expected: ['b', 'b', 'a', 'a', 'c'] },
      { args: [[]], expected: [] }
    ],
    solution: '用 Map 记录 { count, first }，按键排序后按频次展开回去。',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)'
  },
  '寻找数组中的第 k 大值': {
    description:
      '给定整数数组 values 和整数 k（k 从 1 开始），返回数组中第 k 大的元素。相同数值分别计数，例如 [3, 3, 3] 的第 1 大和第 2 大都是 3。k 超出范围时返回 null。',
    hint: '去重排序后取第 k 个是错的；应该整体降序排序后取下标 k - 1。',
    starter:
      'function solution(values, k) {\n  // 返回第 k 大的值，越界返回 null\n\n}\n\nconsole.log(solution([3, 2, 1, 5, 6, 4], 2));',
    samples: [
      { input: 'values = [3, 2, 1, 5, 6, 4], k = 2', output: '5' },
      { input: 'values = [3, 3, 3], k = 1', output: '3' },
      { input: 'values = [1], k = 2', output: 'null' }
    ],
    tests: [
      { args: [[3, 2, 1, 5, 6, 4], 2], expected: 5 },
      { args: [[3, 3, 3], 1], expected: 3 },
      { args: [[1], 2], expected: null }
    ],
    solution: '复制一份降序排序后取 k - 1；或维护大小为 k 的小顶堆。k 非法时返回 null。',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)'
  },
  统计连通区域: {
    description:
      '给定 0/1 组成的网格，1 表示有方块。相邻包括上下左右和四个斜角（八邻接）算同一片区域，请返回 1 的连通区域数量。',
    hint: '遍历每个格子，遇到未访问的 1 就用栈做八方向洪水填充，计数加一。',
    starter:
      'function solution(grid) {\n  // 返回八邻接的连通区域数量\n\n}\n\nconsole.log(solution([[1, 0], [0, 1]]));',
    samples: [
      { input: 'grid = [[1, 0], [0, 1]]', output: '1', explanation: '两个 1 斜对角相邻，属于同一片区域。' },
      { input: 'grid = [[1, 0], [0, 0]]', output: '1' },
      { input: 'grid = [[0, 0], [0, 0]]', output: '0' }
    ],
    tests: [
      { args: [[[1, 0], [0, 1]]], expected: 1 },
      { args: [[[1, 0], [0, 0]]], expected: 1 },
      { args: [[[0, 0], [0, 0]]], expected: 0 }
    ],
    solution: '双层循环找值为 1 且未访问的格子，入栈后向八个方向扩散并标记访问，每起一次计数加一。',
    timeComplexity: 'O(mn)',
    spaceComplexity: 'O(mn)'
  },
  网格路径计数: {
    description:
      '一个 m 行 n 列的网格，从左上角出发，每步只能向右或向下，求走到右下角的不同路径数量。',
    hint: '到达 (i, j) 的路径数等于上方与左方之和，注意第一行第一列都是 1。',
    starter:
      'function solution(m, n) {\n  // 返回从左上到右下的路径数\n\n}\n\nconsole.log(solution(3, 3));',
    samples: [
      { input: 'm = 3, n = 3', output: '6' },
      { input: 'm = 1, n = 5', output: '1', explanation: '只有一行，只能一路向右。' },
      { input: 'm = 2, n = 2', output: '2' }
    ],
    tests: [
      { args: [3, 3], expected: 6 },
      { args: [1, 5], expected: 1 },
      { args: [2, 2], expected: 2 }
    ],
    solution: '一维滚动数组：dp[j] = dp[j] + dp[j - 1]，初始全 1。',
    timeComplexity: 'O(mn)',
    spaceComplexity: 'O(n)'
  },
  最少硬币数: {
    description:
      '给定硬币面额数组 coins 和目标金额 amount，每种硬币可以使用无限次，返回凑出该金额所需的最少硬币数量；凑不出来返回 -1，amount 为 0 时返回 0。',
    hint: '完全背包：dp[0] = 0，其余初始化为无穷大，按金额从小到大转移。',
    starter:
      'function solution(coins, amount) {\n  // 返回最少硬币数，凑不出返回 -1\n\n}\n\nconsole.log(solution([1, 2, 5], 11));',
    samples: [
      { input: 'coins = [1, 2, 5], amount = 11', output: '3', explanation: '5 + 5 + 1。' },
      { input: 'coins = [2], amount = 3', output: '-1' },
      { input: 'coins = [1], amount = 0', output: '0' }
    ],
    tests: [
      { args: [[1, 2, 5], 11], expected: 3 },
      { args: [[2], 3], expected: -1 },
      { args: [[1], 0], expected: 0 }
    ],
    solution: 'dp[i] 表示凑出金额 i 的最少硬币数，枚举每枚硬币做 dp[i] = min(dp[i], dp[i - coin] + 1)。',
    timeComplexity: 'O(amount · coins)',
    spaceComplexity: 'O(amount)'
  },

  /* ── 算法笔面试篇：补充题 ───────────────────────────── */
  滑动窗口中的最大值: {
    description:
      '给定整数数组 values 和窗口大小 k，窗口每次向右移动一位，返回每个窗口内的最大值组成的数组。窗口长度大于数组时返回空数组。',
    hint: '用单调递减的双端队列存下标，队首始终是当前窗口最大值。',
    starter:
      'function solution(values, k) {\n  // 返回每个窗口的最大值\n\n}\n\nconsole.log(solution([1, 3, -1, -3, 5, 3, 6, 7], 3));',
    samples: [
      { input: 'values = [1, 3, -1, -3, 5, 3, 6, 7], k = 3', output: '[3, 3, 5, 5, 6, 7]' },
      { input: 'values = [1], k = 1', output: '[1]' },
      { input: 'values = [9, 8], k = 3', output: '[]' }
    ],
    tests: [
      { args: [[1, 3, -1, -3, 5, 3, 6, 7], 3], expected: [3, 3, 5, 5, 6, 7] },
      { args: [[1], 1], expected: [1] },
      { args: [[9, 8], 3], expected: [] }
    ],
    solution: '维护下标队列：入队前弹出比当前值小的尾部；队首下标滑出窗口时弹出；窗口填满后取队首。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)'
  },
  最长连续序列: {
    description:
      '给定未排序的整数数组 values，找出数值连续的最长序列长度。序列不要求元素在原数组中相邻，例如 [100, 4, 200, 1, 3, 2] 的最长连续序列是 1,2,3,4，长度为 4。',
    hint: '把数组放进 Set，只从「没有前驱」的数开始向后数。',
    starter:
      'function solution(values) {\n  // 返回最长连续序列长度\n\n}\n\nconsole.log(solution([100, 4, 200, 1, 3, 2]));',
    samples: [
      { input: 'values = [100, 4, 200, 1, 3, 2]', output: '4' },
      { input: 'values = [1, 2, 0, 1]', output: '3', explanation: '去重后是 0,1,2，重复的 1 不重复计数。' },
      { input: 'values = []', output: '0' }
    ],
    tests: [
      { args: [[100, 4, 200, 1, 3, 2]], expected: 4 },
      { args: [[1, 2, 0, 1]], expected: 3 },
      { args: [[]], expected: 0 }
    ],
    solution: 'Set 去重后，对每个数判断 value - 1 是否存在，不存在才作为起点向后累加长度。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  判断链表是否有环: {
    description:
      '为了能放进用例，这里用数组 values 加位置 pos 表示链表：values 是节点值，节点依次相连；pos 表示尾节点指回的节点下标，pos 为 -1 表示无环。请判断这条链表是否有环，返回布尔值。',
    hint: '快慢指针：慢指针走一步、快指针走两步，相遇即有环。',
    starter:
      'function solution(values, pos) {\n  // 返回是否有环\n\n}\n\nconsole.log(solution([3, 2, 0, -4], 1));',
    samples: [
      { input: 'values = [3, 2, 0, -4], pos = 1', output: 'true', explanation: '尾节点指回下标 1，形成环。' },
      { input: 'values = [1, 2], pos = -1', output: 'false' },
      { input: 'values = [1], pos = 0', output: 'true', explanation: '单节点自环。' }
    ],
    tests: [
      { args: [[3, 2, 0, -4], 1], expected: true },
      { args: [[1, 2], -1], expected: false },
      { args: [[1], 0], expected: true }
    ],
    solution: 'pos < 0 直接返回 false；否则用快慢指针在同一条链上追赶（注意尾节点要接回 pos 对应的节点）。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)'
  },
  岛屿数量: {
    description:
      '给定由字符 "1"（陆地）和 "0"（水）组成的二维网格，岛屿由上下左右相邻的陆地连成，斜对角不算。请返回岛屿数量。',
    hint: '遍历到 "1" 就把计数加一，然后用 DFS/BFS 把整座岛淹掉（改成 "0"）。',
    starter:
      'function solution(grid) {\n  // 返回四邻接的岛屿数量\n\n}\n\nconsole.log(solution([["1","1","0"],["0","1","0"],["0","0","1"]]));',
    samples: [
      { input: 'grid = [["1","1","0"],["0","1","0"],["0","0","1"]]', output: '2' },
      { input: 'grid = [["1","0","1"]]', output: '2', explanation: '两座岛被水隔开。' },
      { input: 'grid = [["0"]]', output: '0' }
    ],
    tests: [
      { args: [[['1', '1', '0'], ['0', '1', '0'], ['0', '0', '1']]], expected: 2 },
      { args: [[['1', '0', '1']]], expected: 2 },
      { args: [[['0']]], expected: 0 }
    ],
    solution: '沉岛法：遇到 "1" 计数加一并递归把相连的 "1" 改成 "0"，避免重复计数。',
    timeComplexity: 'O(mn)',
    spaceComplexity: 'O(mn)'
  }
  ,

  /* ── AI 篇：文本与 Token 处理 ────────────────────────── */
  按长度切分文本: {
    description:
      '把长文本按固定长度切块时，最好别把一句话切断。请实现 solution(text, size)：每次从当前位置截取 size 个字符，如果后面还有内容，就在这 size 个字符里找最后一个句号、逗号、英文逗号/句号或空格，从它的后面断开；找不到标点才按 size 硬切。返回切好的字符串数组。',
    hint: '循环里先取 slice(start, start + size)，在最后 size 个字符中从后往前找标点位置；注意保留标点本身。',
    starter:
      'function solution(text, size) {\n  // 返回按长度切好的段落数组\n\n}\n\nconsole.log(solution("今天天气很好。我们去公园吧。然后回家吃饭。", 8));',
    samples: [
      { input: 'text = "今天天气很好。我们去公园吧。然后回家吃饭。", size = 8', output: '["今天天气很好。", "我们去公园吧。", "然后回家吃饭。"]', explanation: '每次都在句号处断开，句子保持完整。' },
      { input: 'text = "abcdefgh", size = 3', output: '["abc", "def", "gh"]', explanation: '没有标点，只能硬切。' },
      { input: 'text = "", size = 5', output: '[]' }
    ],
    tests: [
      { args: ['今天天气很好。我们去公园吧。然后回家吃饭。', 8], expected: ['今天天气很好。', '我们去公园吧。', '然后回家吃饭。'] },
      { args: ['abcdefgh', 3], expected: ['abc', 'def', 'gh'] },
      { args: ['', 5], expected: [] }
    ],
    solution: 'while 循环维护 start：取 chunk 后若已到结尾直接 push 收尾；否则在 chunk 内从后找标点，命中就切到标点之后，未命中切到 size 处。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  保护代码块占位符: {
    description:
      '对用户提问做文本处理时，代码块里的内容不能被改写（否则空格和换行会被压掉）。请实现 solution(text)：把所有 ``` 围起来的代码块按出现顺序替换成 {CODE_1}、{CODE_2}……，原始代码块按顺序放进 blocks，返回 { text, blocks }。文本里没有代码块时 blocks 为空数组。',
    hint: '用 /```[\\s\\S]*?```/g 全局匹配，replace 的回调里 push 原块并返回占位符。',
    starter:
      'function solution(text) {\n  // 返回 { text, blocks }\n\n}\n\nconsole.log(solution("先看代码：```js\\nconst a = 1;\\n``` 然后继续"));',
    samples: [
      { input: 'text = "先看代码：```js\\nconst a = 1;\\n``` 然后继续"', output: '{ text: "先看代码：{CODE_1} 然后继续", blocks: ["```js\\nconst a = 1;\\n```"] }' },
      { input: 'text = "没有代码块的一段话"', output: '{ text: "没有代码块的一段话", blocks: [] }' },
      { input: 'text = "```a``` 和 ```b```"', output: '{ text: "{CODE_1} 和 {CODE_2}", blocks: ["```a```", "```b```"] }', explanation: '占位符按出现顺序编号。' }
    ],
    tests: [
      { args: ['先看代码：```js\nconst a = 1;\n``` 然后继续'], expected: { text: '先看代码：{CODE_1} 然后继续', blocks: ['```js\nconst a = 1;\n```'] } },
      { args: ['没有代码块的一段话'], expected: { text: '没有代码块的一段话', blocks: [] } },
      { args: ['```a``` 和 ```b```'], expected: { text: '{CODE_1} 和 {CODE_2}', blocks: ['```a```', '```b```'] } }
    ],
    solution: '全局正则匹配代码块，在 replace 回调里按顺序收集原块并返回 `{CODE_n}` 占位符。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  按相似度排序候选片段: {
    description:
      '检索回来的片段需要按相关度重排。请实现 solution(candidates, query)：candidates 是 [{ id, text }]，query 用空格分隔关键词（去掉空白项）。统计每个片段命中的关键词个数，按命中数从多到少排序；命中数相同时保持原顺序。返回排好序的 id 数组。',
    hint: '先把 query 按空格切分，再对每个片段统计 includes 命中的关键词个数，用稳定排序或下标做次关键字。',
    starter:
      'function solution(candidates, query) {\n  // 返回按命中数排序的 id 数组\n\n}\n\nconsole.log(solution([{ id: "a", text: "Redis 缓存穿透" }, { id: "b", text: "缓存雪崩" }], "缓存 穿透"));',
    samples: [
      { input: 'candidates = [{id:"a",text:"Redis 缓存穿透"},{id:"b",text:"缓存穿透与雪崩"},{id:"c",text:"Redis 持久化"}], query = "缓存 穿透"', output: '["a", "b", "c"]', explanation: 'a、b 都命中 2 个关键词，a 原来在前所以保持。' },
      { input: 'candidates = [{id:"a",text:"Redis 缓存"},{id:"b",text:"缓存穿透"},{id:"c",text:"Redis 持久化"}], query = "Redis"', output: '["a", "c"]', explanation: '只有 a、c 命中，b 命中 0 但也要保留在末尾。' },
      { input: 'candidates = [], query = "缓存"', output: '[]' }
    ],
    tests: [
      { args: [[{ id: 'a', text: 'Redis 缓存穿透' }, { id: 'b', text: '缓存穿透与雪崩' }, { id: 'c', text: 'Redis 持久化' }], '缓存 穿透'], expected: ['a', 'b', 'c'] },
      { args: [[{ id: 'a', text: 'Redis 缓存' }, { id: 'b', text: '缓存穿透' }, { id: 'c', text: 'Redis 持久化' }], 'Redis'], expected: ['a', 'c', 'b'] },
      { args: [[], '缓存'], expected: [] }
    ],
    solution: '关键词数组 → 每个片段算出命中数 → 按 (命中数降序, 原下标升序) 排序 → 取 id。',
    timeComplexity: 'O(n·k)',
    spaceComplexity: 'O(n)'
  },
  合并重复检索结果: {
    description:
      '同一个片段可能被多个来源召回。请实现 solution(results)：results 是 [{ source, text }]，用 text 归一化后的结果判重（去掉所有空白字符并转小写）。保留第一次出现的原始 text，返回去重后的 text 数组。',
    hint: '用 Set 存归一化后的键，按顺序遍历，键没出现过才 push 原始文本。',
    starter:
      'function solution(results) {\n  // 返回去重后的 text 数组\n\n}\n\nconsole.log(solution([{ text: "Redis 缓存" }, { text: "redis缓存" }]));',
    samples: [
      { input: 'results = [{ text: "Redis 缓存" }, { text: "redis缓存" }, { text: "MySQL 索引" }]', output: '["Redis 缓存", "MySQL 索引"]', explanation: '去空白并小写后前两条相同。' },
      { input: 'results = [{ text: "a" }, { text: "b" }, { text: "A " }]', output: '["a", "b"]' },
      { input: 'results = []', output: '[]' }
    ],
    tests: [
      { args: [[{ text: 'Redis 缓存' }, { text: 'redis缓存' }, { text: 'MySQL 索引' }]], expected: ['Redis 缓存', 'MySQL 索引'] },
      { args: [[{ text: 'a' }, { text: 'b' }, { text: 'A ' }]], expected: ['a', 'b'] },
      { args: [[]], expected: [] }
    ],
    solution: '归一化用 text.replace(/\\s+/g, "").toLowerCase()，Set 判重，命中重复就跳过。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  截取上下文预算: {
    description:
      '上下文窗口有限，只能按顺序塞片段。请实现 solution(blocks, budget)：blocks 是 [{ text, tokens }]，从前往后累加 tokens，累加后不超过 budget 就放入；遇到第一个放不下的片段立即停止（后面的也不再尝试）。返回 { chunks, used, dropped }，chunks 是放进去的 text 数组，used 是已用 token 数，dropped 是被丢弃的片段数量。',
    hint: '一次遍历，累加前先判断 used + tokens > budget，超过就 break 并记录剩余数量。',
    starter:
      'function solution(blocks, budget) {\n  // 返回 { chunks, used, dropped }\n\n}\n\nconsole.log(solution([{ text: "a", tokens: 100 }, { text: "b", tokens: 80 }], 150));',
    samples: [
      { input: 'blocks = [{text:"a",tokens:100},{text:"b",tokens:80},{text:"c",tokens:50}], budget = 150', output: '{ chunks: ["a"], used: 100, dropped: 2 }', explanation: 'b 放进去会超预算，直接停止，c 也不再尝试。' },
      { input: 'blocks 同上, budget = 230', output: '{ chunks: ["a", "b", "c"], used: 230, dropped: 0 }', explanation: '刚好用满预算仍然算放得下。' },
      { input: 'blocks 同上, budget = 0', output: '{ chunks: [], used: 0, dropped: 3 }' }
    ],
    tests: [
      { args: [[{ text: 'a', tokens: 100 }, { text: 'b', tokens: 80 }, { text: 'c', tokens: 50 }], 150], expected: { chunks: ['a'], used: 100, dropped: 2 } },
      { args: [[{ text: 'a', tokens: 100 }, { text: 'b', tokens: 80 }, { text: 'c', tokens: 50 }], 230], expected: { chunks: ['a', 'b', 'c'], used: 230, dropped: 0 } },
      { args: [[{ text: 'a', tokens: 100 }, { text: 'b', tokens: 80 }, { text: 'c', tokens: 50 }], 0], expected: { chunks: [], used: 0, dropped: 3 } }
    ],
    solution: '循环里先判断 used + tokens > budget，成立就 break；breaked 后用总长度减已放入数量得到 dropped。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)'
  },

  /* ── AI 篇：工具调用与重试 ───────────────────────────── */
  校验工具参数结构: {
    description:
      '模型调用工具前要校验参数。请实现 solution(args, schema)：schema 形如 { city: { type: "string", required: true, enum: ["北京", "上海"] }, days: { type: "number", min: 1 } }。按 schema 的键顺序检查并收集错误：缺失报「键 缺失」，类型不符报「键 类型应为 类型」，不在枚举里报「键 取值不在枚举内」，小于 min 报「键 小于最小值 min」。全部通过返回 []。',
    hint: '每个字段先处理 required 与缺失，再判断 type，最后判断 enum / min；一条错误即可跳过该字段后面的检查。',
    starter:
      'function solution(args, schema) {\n  // 返回错误信息数组\n\n}\n\nconsole.log(solution({ city: "广州" }, { city: { type: "string", required: true, enum: ["北京", "上海"] } }));',
    samples: [
      { input: 'args = { city: "广州", days: 2 }, schema = { city: { type: "string", required: true, enum: ["北京", "上海"] }, days: { type: "number", min: 1 } }', output: '["city 取值不在枚举内"]' },
      { input: 'args = { days: 0 }, schema 同上', output: '["city 缺失", "days 小于最小值 1"]' },
      { input: 'args = { city: "北京", days: 3 }, schema 同上', output: '[]' }
    ],
    tests: [
      { args: [{ city: '广州', days: 2 }, { city: { type: 'string', required: true, enum: ['北京', '上海'] }, days: { type: 'number', min: 1 } }], expected: ['city 取值不在枚举内'] },
      { args: [{ days: 0 }, { city: { type: 'string', required: true, enum: ['北京', '上海'] }, days: { type: 'number', min: 1 } }], expected: ['city 缺失', 'days 小于最小值 1'] },
      { args: [{ city: '北京', days: 3 }, { city: { type: 'string', required: true, enum: ['北京', '上海'] }, days: { type: 'number', min: 1 } }], expected: [] }
    ],
    solution: '逐个字段走「缺失 → 类型 → 枚举/最小值」的顺序判断，命中第一条错误就继续下一个字段。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)'
  },
  实现带上限的重试: {
    description:
      '调用外部接口失败要重试，但不能无限重试。请实现 solution(failTimes, maxRetry)：假设前 failTimes 次调用必然失败，之后一次成功；首次调用不算重试，最多额外重试 maxRetry 次。返回实际调用总次数；重试次数用完仍然失败则返回 -1。',
    hint: '用 for 循环跑 1 + maxRetry 次，第 i 次（从 1 开始）只要 i > failTimes 就成功返回 i。',
    starter:
      'function solution(failTimes, maxRetry) {\n  // 返回总调用次数，失败返回 -1\n\n}\n\nconsole.log(solution(2, 3));',
    samples: [
      { input: 'failTimes = 2, maxRetry = 3', output: '3', explanation: '第 1、2 次失败，第 3 次成功。' },
      { input: 'failTimes = 5, maxRetry = 2', output: '-1', explanation: '最多调 3 次，全部失败。' },
      { input: 'failTimes = 0, maxRetry = 0', output: '1' }
    ],
    tests: [
      { args: [2, 3], expected: 3 },
      { args: [5, 2], expected: -1 },
      { args: [0, 0], expected: 1 }
    ],
    solution: '总尝试次数上限是 maxRetry + 1；第 i 次尝试（i 从 1 开始）只要 i > failTimes 就成功。',
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(1)'
  },
  '按步骤汇总 Agent 运行轨迹': {
    description:
      'Agent 跑完一串步骤后要给出概览。请实现 solution(steps)：steps 是 [{ name, status, ms }]，status 为 "ok" 或 "fail"。返回 { total, failed, slowest }：总步数、失败步数、耗时最长的步骤名（耗时相同取靠前的，空数组时为空字符串）。',
    hint: '一次遍历同时维护三个值，注意 slowest 要在严格大于时才替换，才能保留靠前的。',
    starter:
      'function solution(steps) {\n  // 返回 { total, failed, slowest }\n\n}\n\nconsole.log(solution([{ name: "检索", status: "ok", ms: 120 }, { name: "生成", status: "fail", ms: 300 }]));',
    samples: [
      { input: 'steps = [{name:"检索",status:"ok",ms:120},{name:"生成",status:"fail",ms:300},{name:"润色",status:"ok",ms:80}]', output: '{ total: 3, failed: 1, slowest: "生成" }' },
      { input: 'steps = [{name:"a",status:"ok",ms:10},{name:"b",status:"ok",ms:10}]', output: '{ total: 2, failed: 0, slowest: "a" }', explanation: '耗时相同保留靠前的。' },
      { input: 'steps = []', output: '{ total: 0, failed: 0, slowest: "" }' }
    ],
    tests: [
      { args: [[{ name: '检索', status: 'ok', ms: 120 }, { name: '生成', status: 'fail', ms: 300 }, { name: '润色', status: 'ok', ms: 80 }]], expected: { total: 3, failed: 1, slowest: '生成' } },
      { args: [[{ name: 'a', status: 'ok', ms: 10 }, { name: 'b', status: 'ok', ms: 10 }]], expected: { total: 2, failed: 0, slowest: 'a' } },
      { args: [[]], expected: { total: 0, failed: 0, slowest: '' } }
    ],
    solution: '遍历累加 total，status === "fail" 时累加 failed，ms 严格大于当前最大值时更新 slowest。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)'
  },

  /* ── 语法篇 ─────────────────────────────────────────── */
  数组去重并保持顺序: {
    description: '给定数组 values，去掉重复元素，并保持每个元素第一次出现的先后顺序，返回新数组。',
    hint: '用 Set 判重，同时用一个结果数组记录顺序。',
    starter: 'function solution(values) {\n  // 返回去重后的新数组\n\n}\n\nconsole.log(solution([1, 2, 1, 3, 2]));',
    samples: [
      { input: 'values = [1, 2, 1, 3, 2]', output: '[1, 2, 3]' },
      { input: 'values = ["b", "a", "b"]', output: '["b", "a"]' },
      { input: 'values = []', output: '[]' }
    ],
    tests: [
      { args: [[1, 2, 1, 3, 2]], expected: [1, 2, 3] },
      { args: [['b', 'a', 'b']], expected: ['b', 'a'] },
      { args: [[]], expected: [] }
    ],
    solution: '遍历数组，Set 里没有就 push 并加入 Set。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  统计字符出现次数: {
    description: '给定字符串 text，统计每个字符出现的次数，返回对象；空白字符不统计。空字符串返回空对象。',
    hint: '遍历字符，跳过 /\\s/，在结果对象上累加计数。',
    starter: 'function solution(text) {\n  // 返回 { 字符: 次数 }\n\n}\n\nconsole.log(solution("aab"));',
    samples: [
      { input: 'text = "aab"', output: '{ a: 2, b: 1 }' },
      { input: 'text = "a a"', output: '{ a: 2 }', explanation: '空格不统计。' },
      { input: 'text = ""', output: '{}' }
    ],
    tests: [
      { args: ['aab'], expected: { a: 2, b: 1 } },
      { args: ['a a'], expected: { a: 2 } },
      { args: [''], expected: {} }
    ],
    solution: '结果对象初始为空，遍历时跳过空白，命中已有键就加一，否则置 1。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)'
  },
  按键分组对象: {
    description: '给定对象数组 items 和字段名 key，按 items[i][key] 的值分组，返回「分组值 → 该组元素数组」的对象；分组值按首次出现顺序排列，空数组返回空对象。',
    hint: '遍历时把 (result[value] ||= []).push(item)，对象键的顺序天然是插入顺序。',
    starter: 'function solution(items, key) {\n  // 返回按 key 分组后的对象\n\n}\n\nconsole.log(solution([{ type: "a", v: 1 }, { type: "b", v: 2 }, { type: "a", v: 3 }], "type"));',
    samples: [
      { input: 'items = [{type:"a",v:1},{type:"b",v:2},{type:"a",v:3}], key = "type"', output: '{ a: [{type:"a",v:1},{type:"a",v:3}], b: [{type:"b",v:2}] }' },
      { input: 'items = [], key = "type"', output: '{}' },
      { input: 'items = [{k:1},{k:2}], key = "k"', output: '{ 1: [{k:1}], 2: [{k:2}] }' }
    ],
    tests: [
      { args: [[{ type: 'a', v: 1 }, { type: 'b', v: 2 }, { type: 'a', v: 3 }], 'type'], expected: { a: [{ type: 'a', v: 1 }, { type: 'a', v: 3 }], b: [{ type: 'b', v: 2 }] } },
      { args: [[], 'type'], expected: {} },
      { args: [[{ k: 1 }, { k: 2 }], 'k'], expected: { 1: [{ k: 1 }], 2: [{ k: 2 }] } }
    ],
    solution: '遍历数组，用分组值作为键，键不存在就先建空数组，再 push 当前元素。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  递归展开嵌套数组: {
    description: '给定任意层级的嵌套数组 values，把它完全展开成一维数组，保持原有顺序。空数组不产生元素。',
    hint: 'Array.isArray 判断后递归 concat，或者用栈迭代。',
    starter: 'function solution(values) {\n  // 返回完全展开的一维数组\n\n}\n\nconsole.log(solution([1, [2, [3, 4]], 5]));',
    samples: [
      { input: 'values = [1, [2, [3, 4]], 5]', output: '[1, 2, 3, 4, 5]' },
      { input: 'values = [[], [[]]]', output: '[]' },
      { input: 'values = [1, 2]', output: '[1, 2]' }
    ],
    tests: [
      { args: [[1, [2, [3, 4]], 5]], expected: [1, 2, 3, 4, 5] },
      { args: [[[], [[]]]], expected: [] },
      { args: [[1, 2]], expected: [1, 2] }
    ],
    solution: '递归：遇到数组就展开后 concat，非数组直接放入结果。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(d)'
  },
  实现记忆化函数: {
    description:
      '请用记忆化实现斐波那契：fib(0) = 0，fib(1) = 1，fib(n) = fib(n-1) + fib(n-2)。要求 solution(calls) 依次对 calls 里的每个 n 求值，每次求值前缓存是共享的，返回 { values, computed }：values 是每次的结果，computed 是真正执行过计算的次数（缓存命中不算）。',
    hint: '用 Map 做缓存，在递归入口判断缓存；只要真正算了一次 fib 就计数加一。',
    starter:
      'function solution(calls) {\n  // 返回 { values, computed }\n\n}\n\nconsole.log(solution([5, 5]));',
    samples: [
      { input: 'calls = [5, 5]', output: '{ values: [5, 5], computed: 6 }', explanation: '第一次算 fib(5) 会依次算出 0 到 5 共 6 个值，第二次直接命中缓存。' },
      { input: 'calls = [3, 4]', output: '{ values: [2, 3], computed: 5 }', explanation: 'fib(3) 算 4 个，fib(4) 只补算 1 个。' },
      { input: 'calls = [1, 0]', output: '{ values: [1, 0], computed: 2 }' }
    ],
    tests: [
      { args: [[5, 5]], expected: { values: [5, 5], computed: 6 } },
      { args: [[3, 4]], expected: { values: [2, 3], computed: 5 } },
      { args: [[1, 0]], expected: { values: [1, 0], computed: 2 } }
    ],
    solution: 'fib 里先查 Map，命中直接返回；未命中才计数并递归计算后写入缓存。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  组合多个转换函数: {
    description:
      '请实现 solution(value, ops)：按 ops 的顺序把字符串依次转换，返回最终结果。支持的转换有 trim（去首尾空白）、upper（转大写）、lower（转小写）、reverse（反转字符）、snake（把空格换成下划线）。遇到不认识的转换名就跳过。',
    hint: '用一张 { 名字: 函数 } 的表，reduce 依次应用。',
    starter: 'function solution(value, ops) {\n  // 按顺序应用转换\n\n}\n\nconsole.log(solution("  hello world  ", ["trim", "upper", "snake"]));',
    samples: [
      { input: 'value = "  hello world  ", ops = ["trim", "upper", "snake"]', output: '"HELLO_WORLD"' },
      { input: 'value = "abc", ops = ["reverse", "upper"]', output: '"CBA"' },
      { input: 'value = "A b", ops = ["lower", "snake"]', output: '"a_b"' }
    ],
    tests: [
      { args: ['  hello world  ', ['trim', 'upper', 'snake']], expected: 'HELLO_WORLD' },
      { args: ['abc', ['reverse', 'upper']], expected: 'CBA' },
      { args: ['A b', ['lower', 'snake']], expected: 'a_b' }
    ],
    solution: '建一个转换表，遍历 ops 取出对应函数作用在当前值上，未知名字直接跳过。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)'
  },
  按顺序执行异步任务: {
    description:
      '三个任务不能并发，必须一个做完再开始下一个。请实现 solution(delays)：delays 是每步耗时（毫秒），第 i 步在延时结束后产出字符串 "task-" + i。函数返回 Promise，resolve 成按顺序收集的结果数组。',
    hint: '用 async 函数配合 for 循环 await，别用 Promise.all。',
    starter:
      'function solution(delays) {\n  // 返回 Promise<结果数组>\n\n}\n\nsolution([10, 5, 0]).then(console.log);',
    samples: [
      { input: 'delays = [10, 5, 0]', output: '["task-0", "task-1", "task-2"]' },
      { input: 'delays = [0]', output: '["task-0"]' },
      { input: 'delays = []', output: '[]' }
    ],
    tests: [
      { args: [[10, 5, 0]], expected: ['task-0', 'task-1', 'task-2'] },
      { args: [[0]], expected: ['task-0'] },
      { args: [[]], expected: [] }
    ],
    solution: '把每一步包成 Promise 放进 for 循环里 await，结果按顺序 push。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  并发限制任务池: {
    description:
      '任务太多会打满下游。请实现 solution(delays, limit)：以最多 limit 个并发执行这些任务，第 i 个任务耗时 delays[i]，完成后产出 "task-" + i。返回 Promise，resolve 成结果数组（顺序必须和输入一致，不能按完成先后）。',
    hint: '维护一个运行中的 Set，启动任务后用它控制数量；或者用游标 + 每次完成后启动下一个。',
    starter:
      'function solution(delays, limit) {\n  // 返回 Promise<结果数组>\n\n}\n\nsolution([10, 10, 10], 2).then(console.log);',
    samples: [
      { input: 'delays = [10, 10, 10], limit = 2', output: '["task-0", "task-1", "task-2"]', explanation: '结果顺序按输入顺序，不受完成先后影响。' },
      { input: 'delays = [5], limit = 3', output: '["task-0"]' },
      { input: 'delays = [], limit = 2', output: '[]' }
    ],
    tests: [
      { args: [[10, 10, 10], 2], expected: ['task-0', 'task-1', 'task-2'] },
      { args: [[5], 3], expected: ['task-0'] },
      { args: [[], 2], expected: [] }
    ],
    solution: '结果按索引占位，用递归或循环在槽位空出时启动下一个任务，全部完成再 resolve。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  收集并整理失败原因: {
    description:
      '批量任务结束后要把失败原因归类。请实现 solution(results)：results 是 [{ ok, error }]，统计 ok 为 false 的条目里 error 出现的次数，返回「原因 → 次数」对象。次数多的排在前面，次数相同按首次出现顺序。成功的条目不参与统计。',
    hint: '先按顺序累计计数，再按次数降序排序，用首次出现下标做稳定依据。',
    starter: 'function solution(results) {\n  // 返回 { 原因: 次数 }\n\n}\n\nconsole.log(solution([{ ok: false, error: "timeout" }, { ok: false, error: "timeout" }]));',
    samples: [
      { input: 'results = [{ok:false,error:"timeout"},{ok:true},{ok:false,error:"timeout"},{ok:false,error:"rate limit"}]', output: '{ timeout: 2, "rate limit": 1 }' },
      { input: 'results = [{ok:true}]', output: '{}' },
      { input: 'results = [{ok:false,error:"b"},{ok:false,error:"a"},{ok:false,error:"a"}]', output: '{ a: 2, b: 1 }', explanation: 'a 次数更多，排到前面。' }
    ],
    tests: [
      { args: [[{ ok: false, error: 'timeout' }, { ok: true }, { ok: false, error: 'timeout' }, { ok: false, error: 'rate limit' }]], expected: { timeout: 2, 'rate limit': 1 } },
      { args: [[{ ok: true }]], expected: {} },
      { args: [[{ ok: false, error: 'b' }, { ok: false, error: 'a' }, { ok: false, error: 'a' }]], expected: { a: 2, b: 1 } }
    ],
    solution: '先按出现顺序统计次数并记下首次下标，再按 (次数降序, 首次下标升序) 重建对象。',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(k)'
  }
  ,

  /* ── 前端篇 ─────────────────────────────────────────── */
  实现防抖函数: {
    description:
      '为了能直接判分，这里用虚拟时间模拟触发：calls 是用户连续触发的时刻数组（升序，单位毫秒），wait 是防抖等待时间。规则是每次触发都重新计时，只有安静满 wait 毫秒后才真正执行一次。请返回实际执行次数。',
    hint: '遍历 calls，比较相邻两次触发的间隔：间隔小于 wait 就被合并，否则前一次已经执行。最后别忘了末尾那次。',
    starter:
      'function solution(calls, wait) {\n  // 返回实际执行次数\n\n}\n\nconsole.log(solution([0, 5, 10], 20));',
    samples: [
      { input: 'calls = [0, 5, 10], wait = 20', output: '1', explanation: '三次触发都落在等待窗口里，最后只在 30ms 时执行一次。' },
      { input: 'calls = [0, 50, 100], wait = 20', output: '3', explanation: '每次间隔都大于 wait，三次都各自执行。' },
      { input: 'calls = [], wait = 20', output: '0' }
    ],
    tests: [
      { args: [[0, 5, 10], 20], expected: 1 },
      { args: [[0, 50, 100], 20], expected: 3 },
      { args: [[], 20], expected: 0 }
    ],
    solution: '把第一个触发算作一次执行，之后只要相邻间隔 >= wait 就再算一次（说明上一段已经结束）。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)'
  },
  实现节流函数: {
    description:
      '同样用虚拟时间模拟：calls 是触发时刻数组（升序），wait 是节流间隔。规则是首次触发立即执行，之后在 wait 毫秒内的触发全部忽略，超过 wait 后的第一次触发再执行。请返回实际执行次数。',
    hint: '记录「上次执行时刻」，遍历时判断当前时刻 - 上次执行 >= wait 才执行并更新记录。',
    starter:
      'function solution(calls, wait) {\n  // 返回实际执行次数\n\n}\n\nconsole.log(solution([0, 5, 10, 30], 20));',
    samples: [
      { input: 'calls = [0, 5, 10, 30], wait = 20', output: '2', explanation: '0ms 执行一次，5、10 被忽略，30ms 又执行一次。' },
      { input: 'calls = [0, 5, 10], wait = 20', output: '1' },
      { input: 'calls = [], wait = 20', output: '0' }
    ],
    tests: [
      { args: [[0, 5, 10, 30], 20], expected: 2 },
      { args: [[0, 5, 10], 20], expected: 1 },
      { args: [[], 20], expected: 0 }
    ],
    solution: '第一次触发必执行；之后每次判断当前时刻与上次执行时刻的差是否达到 wait。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)'
  },
  按优先级处理事件队列: {
    description:
      '多个事件同时排队时要按优先级处理。请实现 solution(events)：events 是 [{ id, priority }]，priority 越大越先处理，优先级相同时先入队的先处理。返回处理顺序的 id 数组，不要修改原数组。',
    hint: '复制一份再排序，比较函数里 priority 相同就返回 0（现代引擎的 sort 是稳定的），或者额外记入队下标。',
    starter:
      'function solution(events) {\n  // 返回按优先级排好的 id 数组\n\n}\n\nconsole.log(solution([{ id: "a", priority: 1 }, { id: "b", priority: 3 }]));',
    samples: [
      { input: 'events = [{id:"a",priority:1},{id:"b",priority:3},{id:"c",priority:3}]', output: '["b", "c", "a"]', explanation: 'b、c 同为 3，b 先入队所以在前。' },
      { input: 'events = [{id:"x",priority:0}]', output: '["x"]' },
      { input: 'events = []', output: '[]' }
    ],
    tests: [
      { args: [[{ id: 'a', priority: 1 }, { id: 'b', priority: 3 }, { id: 'c', priority: 3 }]], expected: ['b', 'c', 'a'] },
      { args: [[{ id: 'x', priority: 0 }]], expected: ['x'] },
      { args: [[]], expected: [] }
    ],
    solution: '用 map 带上原下标排序，比较时先比 priority 降序，相同再比下标升序。',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)'
  },
  扁平化树形菜单: {
    description:
      '把树形菜单转成带路径的平铺列表。请实现 solution(tree)：tree 是 [{ id, name, children }]，按深度优先顺序（父节点在前）返回 [{ id, path }]，path 是从根到当前节点的 name 数组；children 为空或缺省时当作叶子。',
    hint: '递归时把当前路径数组往下传，进入子节点前 concat 上自己的 name。',
    starter:
      'function solution(tree) {\n  // 返回 [{ id, path }]\n\n}\n\nconsole.log(solution([{ id: "a", name: "系统", children: [{ id: "a1", name: "用户" }] }]));',
    samples: [
      { input: 'tree = [{id:"a",name:"系统",children:[{id:"a1",name:"用户"}]}]', output: '[{ id: "a", path: ["系统"] }, { id: "a1", path: ["系统", "用户"] }]' },
      { input: 'tree = []', output: '[]' },
      { input: 'tree = [{id:"x",name:"首页"}]', output: '[{ id: "x", path: ["首页"] }]' }
    ],
    tests: [
      { args: [[{ id: 'a', name: '系统', children: [{ id: 'a1', name: '用户' }] }]], expected: [{ id: 'a', path: ['系统'] }, { id: 'a1', path: ['系统', '用户'] }] },
      { args: [[]], expected: [] },
      { args: [[{ id: 'x', name: '首页' }]], expected: [{ id: 'x', path: ['首页'] }] }
    ],
    solution: '深度优先递归：先 push 当前节点（path 加自己 name），再依次处理 children。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(d)'
  },
  合并组件状态更新: {
    description:
      '组件批量更新时要把多次 setState 合并成新状态。请实现 solution(base, updates)：返回合并后的新对象，不修改 base。规则是普通值直接覆盖；值为 undefined 表示删除该键；数组整体替换不做合并。',
    hint: '先浅拷贝 base，再遍历 updates：undefined 就 delete，其余直接赋值。',
    starter:
      'function solution(base, updates) {\n  // 返回合并后的新对象\n\n}\n\nconsole.log(solution({ a: 1, b: 2 }, { b: 3, c: 4 }));',
    samples: [
      { input: 'base = { a: 1, b: 2 }, updates = { b: 3, c: 4 }', output: '{ a: 1, b: 3, c: 4 }' },
      { input: 'base = { a: 1, b: 2 }, updates = { b: undefined }', output: '{ a: 1 }', explanation: 'undefined 表示删除这个键。' },
      { input: 'base = { list: [1, 2] }, updates = { list: [3] }', output: '{ list: [3] }', explanation: '数组整体替换。' }
    ],
    tests: [
      { args: [{ a: 1, b: 2 }, { b: 3, c: 4 }], expected: { a: 1, b: 3, c: 4 } },
      { args: [{ a: 1, b: 2 }, { b: undefined }], expected: { a: 1 } },
      { args: [{ list: [1, 2] }, { list: [3] }], expected: { list: [3] } }
    ],
    solution: 'Object.assign 或展开复制 base，然后逐键处理 updates。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  按条件过滤列表: {
    description:
      '实现 solution(list, filters)：list 是对象数组，filters 是条件对象。每一项必须同时满足 filters 里的所有条件才保留：status 要求字段全等；minAge 要求 age 大于等于该值；keyword 要求 title 包含该关键词（忽略大小写）。返回过滤后的新数组。',
    hint: '遍历 list，用 every 逻辑逐条判断；keyword 用 toLowerCase().includes()。',
    starter:
      'function solution(list, filters) {\n  // 返回过滤后的数组\n\n}\n\nconsole.log(solution([{ status: "open", age: 20, title: "前端" }], { status: "open", minAge: 18 }));',
    samples: [
      { input: 'list = [{status:"open",age:20,title:"前端"},{status:"closed",age:30,title:"后端"},{status:"open",age:16,title:"测试"}], filters = { status: "open", minAge: 18 }', output: '[{ status: "open", age: 20, title: "前端" }]' },
      { input: 'list = [{title:"Redis 缓存"}], filters = { keyword: "redis" }', output: '[{ title: "Redis 缓存" }]', explanation: '关键词匹配忽略大小写。' },
      { input: 'list = [], filters = {}', output: '[]' }
    ],
    tests: [
      { args: [[{ status: 'open', age: 20, title: '前端' }, { status: 'closed', age: 30, title: '后端' }, { status: 'open', age: 16, title: '测试' }], { status: 'open', minAge: 18 }], expected: [{ status: 'open', age: 20, title: '前端' }] },
      { args: [[{ title: 'Redis 缓存' }], { keyword: 'redis' }], expected: [{ title: 'Redis 缓存' }] },
      { args: [[], {}], expected: [] }
    ],
    solution: '对每项依次校验 status 全等、minAge 大小、keyword 包含，任一不满足就过滤掉。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)'
  },
  取消过期搜索请求: {
    description:
      '搜索框连续输入时会发出多个请求，先发后到的结果会把新结果覆盖掉。请实现 solution(requests)：requests 是 [{ id, start, end }]，start 是发起时刻、end 是响应时刻。按 start 升序检查，如果某个请求的响应之前，已有更晚发起的请求先返回了，这个请求就该被取消。返回被取消的 id 数组（按 start 顺序）。',
    hint: '两两比较：存在 j 使 start[j] > start[i] 且 end[j] < end[i]，则 i 过期。',
    starter:
      'function solution(requests) {\n  // 返回被取消的 id 数组\n\n}\n\nconsole.log(solution([{ id: "a", start: 0, end: 100 }, { id: "b", start: 10, end: 50 }]));',
    samples: [
      { input: 'requests = [{id:"a",start:0,end:100},{id:"b",start:10,end:50}]', output: '["a"]', explanation: 'b 晚发起却先返回，a 的结果已经过期。' },
      { input: 'requests = [{id:"a",start:0,end:50},{id:"b",start:10,end:100}]', output: '[]', explanation: 'a 先返回，b 后返回，顺序正常。' },
      { input: 'requests = [{id:"a",start:0,end:100},{id:"b",start:10,end:50},{id:"c",start:20,end:30}]', output: '["a", "b"]', explanation: 'c 最先返回，比它早发起的 a、b 都过期。' }
    ],
    tests: [
      { args: [[{ id: 'a', start: 0, end: 100 }, { id: 'b', start: 10, end: 50 }]], expected: ['a'] },
      { args: [[{ id: 'a', start: 0, end: 50 }, { id: 'b', start: 10, end: 100 }]], expected: [] },
      { args: [[{ id: 'a', start: 0, end: 100 }, { id: 'b', start: 10, end: 50 }, { id: 'c', start: 20, end: 30 }]], expected: ['a', 'b'] }
    ],
    solution: '按 start 升序，对每个请求检查后面是否有 start 更大且 end 更小的，有就记为过期。',
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(k)'
  },
  限制并发请求数: {
    description:
      '一次只能跑 limit 个请求。请实现 solution(durations, limit)：durations 是每个请求的耗时，任务按顺序排队，有空位就启动，返回所有任务跑完的总耗时（虚拟时间，单位毫秒）。',
    hint: '维护长度为 limit 的槽位数组记录各自空闲时刻，每次取最早空闲的槽位，把它往后推 durations[i]。',
    starter:
      'function solution(durations, limit) {\n  // 返回总耗时\n\n}\n\nconsole.log(solution([100, 200, 100], 2));',
    samples: [
      { input: 'durations = [100, 200, 100], limit = 2', output: '200', explanation: '前两个并行；第三个在 100ms 上第一个空位，100 + 100 = 200。' },
      { input: 'durations = [1, 1, 1, 1], limit = 2', output: '2' },
      { input: 'durations = [5], limit = 1', output: '5' }
    ],
    tests: [
      { args: [[100, 200, 100], 2], expected: 200 },
      { args: [[1, 1, 1, 1], 2], expected: 2 },
      { args: [[5], 1], expected: 5 }
    ],
    solution: '槽位数组初始全 0，每次找最小值 min，累加 durations[i] 后写回，最后取最大值。',
    timeComplexity: 'O(n·limit)',
    spaceComplexity: 'O(limit)'
  },
  缓存相同请求结果: {
    description:
      '多个组件请求同一份数据时应该复用结果。请实现 solution(calls)：calls 是依次发起的请求 key 数组。相同 key 只真正请求一次，之后直接读缓存，每个 key 的结果是 "data-" + key。返回 { results, requests }：results 是每次调用的结果数组（长度与 calls 相同），requests 是实际发出的请求次数。',
    hint: 'Map 做缓存，命中直接取，未命中才请求并写入。',
    starter:
      'function solution(calls) {\n  // 返回 { results, requests }\n\n}\n\nconsole.log(solution(["a", "b", "a"]));',
    samples: [
      { input: 'calls = ["a", "b", "a"]', output: '{ results: ["data-a", "data-b", "data-a"], requests: 2 }' },
      { input: 'calls = ["x"]', output: '{ results: ["data-x"], requests: 1 }' },
      { input: 'calls = []', output: '{ results: [], requests: 0 }' }
    ],
    tests: [
      { args: [['a', 'b', 'a']], expected: { results: ['data-a', 'data-b', 'data-a'], requests: 2 } },
      { args: [['x']], expected: { results: ['data-x'], requests: 1 } },
      { args: [[]], expected: { results: [], requests: 0 } }
    ],
    solution: 'Map 缓存 key → 结果；每次先查缓存，未命中才请求并计数。',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)'
  },

  /* ── Shell 与 Verilog（提供示例，需本机工具链执行）────── */
  统计日志中的错误等级: {
    description:
      '日志从标准输入传进来，每行形如 2025-03-01 10:22:31 [ERROR] PaymentService - timeout。请写一个脚本：从 stdin 读所有行，统计 [INFO]、[WARN]、[ERROR] 各出现多少次，按次数从多到少输出「等级 次数」。点评测时会以同样的方式把日志喂到 stdin，比对你的输出。',
    hint: 'grep -o 抽出方括号里的等级，再 sort | uniq -c | sort -rn，最后用 awk 调换「次数」和「等级」的顺序。',
    starter:
      '#!/usr/bin/env bash\n# 日志从标准输入进来，可以先用 cat 看一眼\n# 输出格式：每行「等级 次数」，按次数从多到少\n\n',
    samples: [
      { input: 'stdin：\n[ERROR] PaymentService - timeout\n[INFO] OrderService - created\n[ERROR] PaymentService - retry', output: 'ERROR 2\nINFO 1' },
      { input: 'stdin：\n[WARN] 库存不足\n[WARN] 库存不足\n[INFO] 下单成功', output: 'WARN 2\nINFO 1' },
      { input: 'stdin 为空', output: '（无输出）' }
    ],
    tests: [],
    shellCases: [
      { stdin: '[ERROR] PaymentService - timeout\n[INFO] OrderService - created\n[ERROR] PaymentService - retry', expectedText: 'ERROR 2\nINFO 1' },
      { stdin: '[WARN] 库存不足\n[WARN] 库存不足\n[INFO] 下单成功', expectedText: 'WARN 2\nINFO 1' },
      { stdin: '', expectedText: '' }
    ],
    solution: 'grep -o "\\[[A-Z]*\\]" | tr -d "[]" | sort | uniq -c | sort -rn | awk \'{print $2, $1}\'',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(k)'
  },
  筛选重复行并统计数量: {
    description:
      '重复行统计也走标准输入：stdin 是多行文本，请找出出现次数大于 1 的行，输出「次数 内容」，按次数从多到少排列。行内容要原样保留（包括中间的空格）。',
    hint: 'sort 之后 uniq -c 统计，用 awk 过滤第一列大于 1 的行，再按数字倒序排序。',
    starter: '#!/usr/bin/env bash\n# 从标准输入读入多行文本，输出重复行\n# 输出格式：每行「次数 内容」\n\n',
    samples: [
      { input: 'stdin：\nGET /a 200\nGET /b 200\nGET /a 200', output: '2 GET /a 200' },
      { input: 'stdin：\n同一条\n同一条\n同一条', output: '3 同一条' },
      { input: 'stdin：\na\nb（全部唯一）', output: '（无输出）' }
    ],
    tests: [],
    shellCases: [
      { stdin: 'GET /a 200\nGET /b 200\nGET /a 200', expectedText: '2 GET /a 200' },
      { stdin: '同一条\n同一条\n同一条', expectedText: '3 同一条' },
      { stdin: 'a\nb', expectedText: '' }
    ],
    solution: 'sort | uniq -c | awk \'$1 > 1\' | sort -rn',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)'
  },
  按时间窗口汇总访问记录: {
    description:
      '访问日志从 stdin 进来，每行以时间戳开头，例如 2025-03-01T10:22:31Z /a。请统计每个小时（形如 2025-03-01 10）的请求数，按小时升序输出「小时 次数」。',
    hint: '取第一个字段的前 13 个字符拿到「YYYY-MM-DDTHH」，把 T 换成空格，再 sort | uniq -c。',
    starter: '#!/usr/bin/env bash\n# 从标准输入读访问日志，按小时汇总\n# 输出格式：每行「YYYY-MM-DD HH 次数」，按小时升序\n\n',
    samples: [
      { input: 'stdin：\n2025-03-01T10:22:31Z /a\n2025-03-01T10:25:00Z /b\n2025-03-01T11:01:00Z /c', output: '2025-03-01 10 2\n2025-03-01 11 1' },
      { input: 'stdin：\n2025-03-02T00:00:01Z', output: '2025-03-02 00 1' },
      { input: 'stdin 为空', output: '（无输出）' }
    ],
    tests: [],
    shellCases: [
      { stdin: '2025-03-01T10:22:31Z /a\n2025-03-01T10:25:00Z /b\n2025-03-01T11:01:00Z /c', expectedText: '2025-03-01 10 2\n2025-03-01 11 1' },
      { stdin: '2025-03-02T00:00:01Z', expectedText: '2025-03-02 00 1' },
      { stdin: '', expectedText: '' }
    ],
    solution: 'awk \'{print substr($1,1,13)}\' | tr "T" " " | sort | uniq -c | awk \'{print $2, $3, $1}\'',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(k)'
  },
  实现四选一数据选择器: {
    description:
      '用 Verilog 实现一个 4 选 1 数据选择器模块 mux4：输入 4 位数据 d0~d3 和 2 位选择信号 sel，输出 y 等于 sel 对应的那一位（sel = 2\'b00 选 d0，依次类推）。要求纯组合逻辑，用 always @(*) 加 case 实现。',
    hint: 'case (sel) 里列出 2\'b00~2\'b11 四种情况，default 也要写上避免锁存器。',
    starter: 'module mux4(\n  input wire d0, d1, d2, d3,\n  input wire [1:0] sel,\n  output reg y\n);\n  // 在这里实现四选一\nendmodule\n',
    samples: [
      { input: 'sel = 2\'b00, d3..d0 = 1,0,1,0', output: 'y = 0（选中 d0）' },
      { input: 'sel = 2\'b10, d3..d0 = 1,0,1,0', output: 'y = 1（选中 d2）' },
      { input: 'sel = 2\'b11, d3..d0 = 1,0,1,0', output: 'y = 1（选中 d3）' }
    ],
    tests: [],
    solution: 'always @(*) 里 case (sel) 分支赋值，default 赋 1\'b0。',
    timeComplexity: '组合逻辑单级',
    spaceComplexity: '4 输入 1 输出'
  },
  实现优先级编码器: {
    description:
      '实现 4 位优先级编码器 priority_enc：输入 req[3:0]，输出 2 位 code 和 valid。req 的最高位优先，例如 req = 4\'b0100 时 code = 2\'d2、valid = 1；req 全为 0 时 valid = 0，code 输出 0。',
    hint: 'if / else if 从最高位往下判断，最后 else 里把 valid 清 0。',
    starter: 'module priority_enc(\n  input wire [3:0] req,\n  output reg [1:0] code,\n  output reg valid\n);\n  // 在这里实现优先级编码\nendmodule\n',
    samples: [
      { input: 'req = 4\'b1000', output: 'code = 2\'d3, valid = 1' },
      { input: 'req = 4\'b0101', output: 'code = 2\'d2, valid = 1', explanation: 'bit2 优先级高于 bit0。' },
      { input: 'req = 4\'b0000', output: 'code = 2\'d0, valid = 0' }
    ],
    tests: [],
    solution: 'casez 或 if-else 链从 req[3] 判断到 req[0]，命中即赋值并置 valid。',
    timeComplexity: '组合逻辑',
    spaceComplexity: '4 输入 3 输出'
  },
  实现奇偶校验生成器: {
    description:
      '实现奇偶校验生成器 parity_gen：输入 8 位数据 data，输出校验位 p，使 data 与 p 中 1 的总个数为偶数（偶校验）。例如 data = 8\'b0000_0011 有两个 1，p 应为 0。',
    hint: '用归约异或 ^data 直接得到偶校验位。',
    starter: 'module parity_gen(\n  input wire [7:0] data,\n  output wire p\n);\n  // 在这里实现偶校验\nendmodule\n',
    samples: [
      { input: 'data = 8\'b0000_0011', output: 'p = 0（已有两个 1）' },
      { input: 'data = 8\'b0000_0001', output: 'p = 1（补成偶数个 1）' },
      { input: 'data = 8\'b1111_1111', output: 'p = 0' }
    ],
    tests: [],
    solution: 'assign p = ^data; 归约异或即偶校验位，若要做奇校验取反即可。',
    timeComplexity: '组合逻辑',
    spaceComplexity: '8 输入 1 输出'
  },
  实现带使能的计数器: {
    description:
      '实现 8 位同步计数器 counter_en：时钟 clk 上升沿计数，en 为 1 时加一，en 为 0 时保持；rst_n 低有效异步复位，复位后输出 0。计数到 255 后回绕到 0。',
    hint: 'always @(posedge clk or negedge rst_n)，先处理复位，再判断 en。',
    starter: 'module counter_en(\n  input wire clk,\n  input wire rst_n,\n  input wire en,\n  output reg [7:0] cnt\n);\n  // 在这里实现带使能的计数器\nendmodule\n',
    samples: [
      { input: 'rst_n = 0 一个时钟后', output: 'cnt = 0' },
      { input: 'rst_n = 1, en = 1，连续 3 个上升沿', output: 'cnt = 3' },
      { input: 'cnt = 255, en = 1，再来一个上升沿', output: 'cnt = 0（回绕）' }
    ],
    tests: [],
    solution: '复位分支 cnt <= 8\'d0；否则 if (en) cnt <= cnt + 1\'b1，位宽自动回绕。',
    timeComplexity: '单周期',
    spaceComplexity: '8 位寄存器'
  },
  实现序列检测状态机: {
    description:
      '实现序列检测状态机 seq_detect：在串行输入 din 中检测「101」，检测到时 out 输出一个时钟周期的高电平（Moore 型，状态 S3 输出 1）。rst_n 低有效异步复位。允许重叠检测，例如输入 10101 应检测到两次。',
    hint: '定义 S0/S1/S2/S3 四个状态，S3 输出 1 并按输入决定回 S1 或 S2。',
    starter: 'module seq_detect(\n  input wire clk,\n  input wire rst_n,\n  input wire din,\n  output reg out\n);\n  // 在这里实现 101 序列检测\nendmodule\n',
    samples: [
      { input: 'din 序列 1,0,1', output: '第 3 个时钟后 out = 1' },
      { input: 'din 序列 1,0,1,0,1', output: 'out 在第 3、第 5 个时钟各为 1（允许重叠）' },
      { input: 'din 序列 0,0,0', output: 'out 一直为 0' }
    ],
    tests: [],
    solution: '用 localparam 定义 S0~S3，next_state 组合逻辑 + 状态寄存时序逻辑，S3 时 out = 1。',
    timeComplexity: '单周期',
    spaceComplexity: '2 位状态寄存器'
  },
  实现可同步复位寄存器: {
    description:
      '实现 8 位寄存器 reg_sync_rst：clk 上升沿采样 din 写入 dout；rst 为高时在时钟上升沿同步清零（不是异步复位）。复位优先级高于数据写入。',
    hint: 'always @(posedge clk) 里只判断 clk，复位写在最前面，且不放进敏感列表。',
    starter: 'module reg_sync_rst(\n  input wire clk,\n  input wire rst,\n  input wire [7:0] din,\n  output reg [7:0] dout\n);\n  // 在这里实现同步复位寄存器\nendmodule\n',
    samples: [
      { input: 'rst = 1，一个上升沿后', output: 'dout = 0' },
      { input: 'rst = 0, din = 8\'hA5，一个上升沿后', output: 'dout = 8\'hA5' },
      { input: 'rst 从 0 变 1 但时钟没有上升沿', output: 'dout 保持不变（同步复位）' }
    ],
    tests: [],
    solution: 'always @(posedge clk) begin if (rst) dout <= 0; else dout <= din; end。',
    timeComplexity: '单周期',
    spaceComplexity: '8 位寄存器'
  }
}
