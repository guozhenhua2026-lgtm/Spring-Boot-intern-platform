// 在线编程题目数据：Coding.vue 与收藏页共用
// 每道题的 displayId、复杂度、题解在文件末尾统一拼装

export const codingProblems = [
  { id: 'pair-sum', title: '两数配对', category: '哈希表', difficulty: '简单', rate: '68.4%', tags: ['数组', '哈希表'], description: '给定一个整数数组 values 和一个整数 target，请找出数组中和为 target 的两个元素，并返回它们的下标。每组输入恰好有一个答案，不能重复使用同一个元素。', hint: '尝试在遍历数组时记录已经见过的数值及其下标。', samples: [{ input: 'values = [4, 1, 8, 3], target = 9', output: '[1, 2]', explanation: 'values[1] + values[2] = 1 + 8 = 9。' }], starter: 'function solution(values, target) {\n  // 在这里编写你的代码\n\n}\n\n// 可在本地自测\nconsole.log(solution([4, 1, 8, 3], 9));' },
  { id: 'balanced-brackets', title: '括号是否匹配', category: '栈与队列', difficulty: '简单', rate: '72.1%', tags: ['字符串', '栈'], description: '给定只包含 ()、[]、{} 的字符串，判断括号是否按正确顺序闭合。空字符串也视为匹配。', hint: '遇到左括号时入栈，遇到右括号时检查栈顶。', samples: [{ input: 'text = "{[()]}"', output: 'true', explanation: '每个右括号都与最近尚未匹配的左括号配对。' }], starter: 'function solution(text) {\n  // 在这里编写你的代码\n\n}\n\nconsole.log(solution("{[()] }"));' },
  { id: 'max-window', title: '连续区间最大和', category: '动态规划', difficulty: '中等', rate: '54.7%', tags: ['数组', '动态规划'], description: '给定一个非空整数数组，找出一个连续子数组，使其和最大，并返回这个最大和。', hint: '遍历到当前位置时，比较从当前位置重新开始与接上前一段的结果。', samples: [{ input: 'values = [-3, 2, -1, 5, -2]', output: '6', explanation: '连续区间 [2, -1, 5] 的和最大。' }], starter: 'function solution(values) {\n  // 在这里编写你的代码\n\n}\n\nconsole.log(solution([-3, 2, -1, 5, -2]));' },
  { id: 'reverse-list', title: '反转单向链表', category: '链表', difficulty: '中等', rate: '61.2%', tags: ['链表', '指针'], description: '给定一个单向链表的头节点，请反转链表并返回新的头节点。节点结构为 { val, next }。', hint: '迭代时保存后继节点，再调整当前节点的 next 指针。', samples: [{ input: '1 → 2 → 3 → null', output: '3 → 2 → 1 → null' }], starter: 'function solution(head) {\n  // 在这里编写你的代码\n\n}\n\nconst head = { val: 1, next: { val: 2, next: { val: 3, next: null } } };\nconsole.log(solution(head));' },
  { id: 'tree-levels', title: '二叉树的层序遍历', category: '树与图', difficulty: '中等', rate: '49.8%', tags: ['二叉树', '广度优先搜索'], description: '给定一棵二叉树的根节点，按从上到下、从左到右的顺序返回每一层节点值。节点结构为 { val, left, right }。', hint: '使用队列，每轮先记录当前层节点数量，再依次处理。', samples: [{ input: '[5, 3, 8, 1, 4]', output: '[[5], [3, 8], [1, 4]]' }], starter: 'function solution(root) {\n  // 在这里编写你的代码\n\n}\n\nconsole.log(solution(null));' },
  { id: 'first-unique', title: '第一个不重复字符', category: '字符串', difficulty: '简单', rate: '66.9%', tags: ['字符串', '哈希表'], description: '给定一个字符串，返回其中第一个只出现一次的字符下标。如果不存在，返回 -1。', hint: '先统计每个字符出现次数，再从左到右寻找计数为 1 的字符。', samples: [{ input: 'text = "swiss"', output: '1' }], starter: 'function solution(text) {\n  // 在这里编写你的代码\n\n}\n\nconsole.log(solution("swiss"));' },
  { id: 'merge-ranges', title: '合并重叠区间', category: '排序与搜索', difficulty: '中等', rate: '58.6%', tags: ['数组', '排序'], description: '给定若干闭区间，将所有有重叠的区间合并，并按起点升序返回结果。', hint: '按区间起点排序，再维护当前合并区间。', samples: [{ input: 'ranges = [[1, 4], [3, 6], [9, 10]]', output: '[[1, 6], [9, 10]]' }], starter: 'function solution(ranges) {\n  // 在这里编写你的代码\n\n}\n\nconsole.log(solution([[1, 4], [3, 6], [9, 10]]));' },
  { id: 'binary-search', title: '有序数组查找', category: '排序与搜索', difficulty: '简单', rate: '75.3%', tags: ['数组', '二分查找'], description: '给定升序整数数组和目标值，返回目标值的下标；如果目标不存在，返回 -1。', hint: '每轮比较中间位置的值，将搜索范围缩小一半。', samples: [{ input: 'values = [1, 3, 6, 9, 12], target = 9', output: '3' }], starter: 'function solution(values, target) {\n  // 在这里编写你的代码\n\n}\n\nconsole.log(solution([1, 3, 6, 9, 12], 9));' },
  { id: 'shortest-path', title: '网格最短步数', category: '树与图', difficulty: '中等', rate: '43.5%', tags: ['图', '广度优先搜索'], description: '给定由 0 和 1 组成的网格，0 表示可走、1 表示障碍。求从左上角到右下角的最少步数，只能上下左右移动。不可达时返回 -1。', hint: '所有移动代价相同，适合使用广度优先搜索。', samples: [{ input: 'grid = [[0,0,1],[1,0,0],[0,0,0]]', output: '4' }], starter: 'function solution(grid) {\n  // 在这里编写你的代码\n\n}\n\nconsole.log(solution([[0, 0], [0, 0]]));' }
]

const problemDetails = {
  'pair-sum': { timeComplexity: 'O(n)', spaceComplexity: 'O(n)', solution: '遍历数组时计算 target 与当前元素的差值。若差值已在哈希表中，直接返回已保存下标和当前下标；否则记录当前值及其下标。' },
  'balanced-brackets': { timeComplexity: 'O(n)', spaceComplexity: 'O(n)', solution: '用栈保存左括号。遇到右括号时检查栈顶是否为对应类型，不匹配时立即返回 false。遍历结束后栈为空才表示字符串有效。' },
  'max-window': { timeComplexity: 'O(n)', spaceComplexity: 'O(1)', solution: '维护以当前位置结尾的最大子数组和。每一步在“从当前元素重新开始”和“接到上一段后面”之间取较大值，同时维护全局最大和。' },
  'reverse-list': { timeComplexity: 'O(n)', spaceComplexity: 'O(1)', solution: '用前驱、当前和后继三个指针迭代。先保存后继节点，再将当前节点指向前驱，然后整体前移。遍历结束后，前驱就是新头节点。' },
  'tree-levels': { timeComplexity: 'O(n)', spaceComplexity: 'O(n)', solution: '使用队列做广度优先遍历。每轮先记录队列长度，按这个数量处理当前层节点，并将左右子节点加入队列。' },
  'first-unique': { timeComplexity: 'O(n)', spaceComplexity: 'O(k)', solution: '先用哈希表统计字符频次，再按字符串顺序扫描，返回第一个出现一次的字符下标。若不存在则返回 -1。' },
  'merge-ranges': { timeComplexity: 'O(n log n)', spaceComplexity: 'O(n)', solution: '先按区间起点排序，再从左到右扫描。新区间与当前区间重叠时扩展终点，否则将当前区间加入结果并开始一个新区间。' },
  'binary-search': { timeComplexity: 'O(log n)', spaceComplexity: 'O(1)', solution: '在有序数组的闭区间内取中点。中点小于目标就排除左半边，大于目标就排除右半边，直到找到目标或搜索区间为空。' },
  'shortest-path': { timeComplexity: 'O(mn)', spaceComplexity: 'O(mn)', solution: '把每个可通行格子看作无权图节点，从起点开始广度优先搜索。每个格子首次入队时记录距离并标记访问，终点首次到达时即为最短步数。' }
}
for (const [index, problem] of codingProblems.entries()) {
  problem.displayId = `练习 ${String(index + 1).padStart(3, '0')}`
  Object.assign(problem, problemDetails[problem.id])
}
