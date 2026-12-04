<template>
  <div class="coding-app">
    <div class="anime-atmosphere" aria-hidden="true">
      <span class="anime-glow"></span>
      <span class="anime-moon"></span>
      <span class="anime-cloud anime-cloud-one"></span>
      <span class="anime-cloud anime-cloud-two"></span>
      <span class="anime-cloud anime-cloud-three"></span>
      <span class="anime-horizon"></span>
      <span class="anime-speed anime-speed-one"></span>
      <span class="anime-speed anime-speed-two"></span>
      <span class="anime-speed anime-speed-three"></span>
      <span
        v-for="n in 18"
        :key="n"
        class="anime-petal"
        :style="{
          left: `${(n * 41) % 100}%`,
          animationDelay: `${n * -0.63}s`,
          animationDuration: `${7 + (n % 6)}s`,
          '--petal-scale': 0.6 + (n % 4) * 0.16
        }"
      ></span>
    </div>
    <section v-if="showCatalog" class="coding-library" aria-label="在线编程题库">
      <nav class="coding-type-tabs" aria-label="题型导航">
        <button v-for="type in problemTypes" :key="type.id" :class="{ active: activeTypeId === type.id }" @click="activeTypeId = type.id">
          <span v-if="type.isNew" class="new-badge">NEW</span>{{ type.title }}
        </button>
      </nav>
      <main class="library-content">
        <header class="lib-hero">
          <div class="pixel-motion-field" aria-hidden="true">
            <span
              v-for="n in 16"
              :key="n"
              class="pixel-float"
              :style="{
                left: `${(n * 37) % 100}%`,
                top: `${(n * 23) % 100}%`,
                animationDelay: `${n * -0.42}s`,
                animationDuration: `${5 + (n % 5)}s`,
                '--pixel-color': ['#ff9d64', '#f28a9c', '#66b9ff', '#f7d45d'][n % 4]
              }"
            ></span>
            <span class="pixel-scanline"></span>
          </div>
          <div class="lib-hero-copy">
            <div class="lib-kicker-row">
              <span class="library-kicker">ONLINE JUDGE · 题库</span>
            </div>
            <h1>{{ activeType.title }}</h1>
            <p class="lib-hero-intro">{{ activeType.intro }}</p>
            <div class="lib-hero-actions">
              <button class="lib-cta" @click="startFromCatalog">
                <span>{{ nextCatalogItem ? `接着练：${nextCatalogItem.title}` : '从头再过一遍' }}</span>
                <b>›</b>
              </button>
              <button class="lib-ghost" @click="randomCatalogItem">随机来一题</button>
            </div>
          </div>
          <div class="lib-hero-side">
            <div class="monster-meter" :aria-label="`完成率 ${typeProgress.percent}%，像素小怪兽正在前进`">
              <div class="monster-lane" aria-hidden="true">
                <span class="monster-trail"><i :style="{ width: typeProgress.percent + '%' }"></i></span>
                <span class="monster-sprite" :style="{ left: typeProgress.percent + '%' }">
                  <i class="monster-horn"></i>
                  <i class="monster-eye monster-eye-left"></i>
                  <i class="monster-eye monster-eye-right"></i>
                  <i class="monster-foot monster-foot-left"></i>
                  <i class="monster-foot monster-foot-right"></i>
                </span>
                <span class="monster-goal">⚑</span>
              </div>
              <div class="px-meter-label">
                <strong>{{ typeProgress.percent }}%</strong>
                <span>进度</span>
              </div>
            </div>
            <dl class="lib-kpis">
              <div><dt>已通过</dt><dd>{{ typeProgress.done }}</dd></div>
              <div><dt>待攻克</dt><dd>{{ typeProgress.left }}</dd></div>
            </dl>
          </div>
        </header>
        <div class="lib-toolbar"><span class="lib-toolbar-text">{{ activeType.sections.length }} 个章节 · {{ typeTotal }} 道练习</span><label class="lib-search"><span aria-hidden="true">⌕</span><input v-model="catalogSearch" type="search" placeholder="搜索题目名称" /></label></div>

        <section v-if="visibleSections.length" class="quest-map" aria-label="闯关路线">
          <header class="quest-map-head">
            <span class="quest-map-title">{{ activeType.title }} · 全部题目</span>
            <span class="quest-map-count">{{ clearedStages }} / {{ playableStageCount }} 个章节已完成</span>
          </header>
          <ol class="quest-list">
            <li v-for="(section, sectionIndex) in visibleSections" :key="section.id" class="quest-stage" :class="{ cleared: isStageCleared(section), current: isStageCurrent(section) }" :style="stageTheme(section)">
              <span class="quest-node" aria-hidden="true">{{ isStageCleared(section) ? '✓' : String(sectionIndex + 1).padStart(2, '0') }}</span>
              <span class="quest-rail" aria-hidden="true"></span>
              <article class="quest-card">
                <div class="quest-info">
                  <div class="quest-info-top">
                    <span class="quest-stage-label">章节 {{ String(sectionIndex + 1).padStart(2, '0') }}</span>
                    <span class="quest-stage-state" :class="{ done: isStageCleared(section), active: isStageCurrent(section) }">{{ isStageCleared(section) ? '已完成' : isStageCurrent(section) ? '学习中' : '可练习' }}</span>
                  </div>
                  <h2>{{ section.title }}</h2>
                  <p v-if="section.description">{{ section.description }}</p>
                  <div v-if="chapterProgress(section).total" class="quest-progress">
                    <span class="quest-progress-bar">
                      <i :style="{ width: chapterProgress(section).percent + '%' }"></i>
                      <span class="chapter-monster" :style="{ left: chapterProgress(section).percent + '%' }" aria-hidden="true">
                        <b class="chapter-horn"></b>
                      </span>
                    </span>
                    <small>已通过 {{ chapterProgress(section).done }} / {{ chapterProgress(section).total }}</small>
                  </div>
                  <p v-else class="quest-hint">{{ section.items.length }} 个练习 · 完成后不计入进度</p>
                </div>
                <div class="quest-problems">
                  <button v-for="(item, itemIndex) in section.items" :key="item.id" class="quest-problem" :class="{ done: isCatalogDone(item), current: nextCatalogItem?.id === item.id }" @click="enterCatalogQuestion(item)">
                    <span class="qp-index">{{ String(itemIndex + 1).padStart(2, '0') }}</span>
                    <span class="qp-main">
                      <strong>{{ item.title }}</strong>
                      <small>{{ item.code }} · {{ item.kind }}</small>
                    </span>
                    <span class="qp-level" :data-level="item.level">{{ item.level }}</span>
                    <span class="qp-action">{{ isCatalogDone(item) ? '复习' : nextCatalogItem?.id === item.id ? '继续' : '开始' }}<b>›</b></span>
                  </button>
                </div>
              </article>
            </li>
          </ol>
        </section>
        <p v-if="!visibleSections.length" class="catalog-empty">没有找到匹配的题目内容</p>
      </main>
    </section>

    <section v-else class="coding-shell" aria-label="在线编程工作区">
      <aside class="problem-sidebar">
        <div class="side-title"><strong>在线编程</strong><span>{{ solvedIds.size }} / {{ problems.length }}</span></div>
        <button class="set-switch" @click="activeCategory = '全部'">算法练习题单 <span>{{ problems.length }} 题</span></button>
        <button class="fav-switch" :class="{ active: onlyFavorites }" :aria-pressed="onlyFavorites" @click="toggleOnlyFavorites">☆ 我的收藏（{{ favoriteIds.size }}）</button>
        <label class="problem-search"><span aria-hidden="true">⌕</span><input v-model="search" placeholder="搜索题目" aria-label="搜索题目" /></label>
        <div class="category-list" aria-label="算法分类">
          <button v-for="category in categories" :key="category" :class="{ active: activeCategory === category }" @click="activeCategory = category">{{ category }}<span>{{ category === '全部' ? problems.length : problems.filter(p => p.category === category).length }}</span></button>
        </div>
        <div class="problem-list-heading"><span>题目列表</span><span>{{ visibleProblems.length }} 题</span></div>
        <div class="problem-list">
          <button v-for="problem in visibleProblems" :key="problem.id" class="problem-item" :class="{ selected: activeProblem.id === problem.id }" @click="selectProblem(problem)">
            <span class="problem-state" :class="{ solved: solvedIds.has(problem.id) }">{{ solvedIds.has(problem.id) ? '✓' : '·' }}</span>
            <span class="problem-copy"><strong>{{ problem.title }}</strong><small>{{ problem.category }} · {{ problem.difficulty }}</small></span>
          </button>
          <p v-if="!visibleProblems.length" class="empty-problems">{{ onlyFavorites ? '还没有收藏题目，点开一道题再点「☆ 收藏」' : '没有匹配的题目' }}</p>
        </div>
      </aside>

      <main class="coding-main">
        <header class="problem-tabs">
          <button class="question-list-toggle" :aria-expanded="showProblemList" @click="showProblemList = !showProblemList">☰ <span>题目列表</span></button>
          <button class="next-question" @click="nextProblem" :disabled="problemIndex < 0 || problemIndex === problems.length - 1">下一题 <span>›</span></button>
          <button class="catalog-return" @click="showCatalog = true">返回题库</button>
        </header>
        <div v-if="showProblemList" class="question-list-popover">
          <div class="problem-list-heading"><strong>题目列表</strong><span>{{ visibleProblems.length }} 题</span></div>
          <label class="problem-search"><span aria-hidden="true">⌕</span><input v-model="search" placeholder="搜索题目" aria-label="搜索题目" /></label>
          <div class="category-list" aria-label="算法分类"><button v-for="category in categories" :key="category" :class="{ active: activeCategory === category }" @click="activeCategory = category">{{ category }}<span>{{ category === '全部' ? problems.length : problems.filter(p => p.category === category).length }}</span></button></div>
          <div class="popover-problems"><button v-for="problem in visibleProblems" :key="problem.id" class="problem-item" :class="{ selected: activeProblem.id === problem.id }" @click="selectProblem(problem); showProblemList = false"><span class="problem-state" :class="{ solved: solvedIds.has(problem.id) }">{{ solvedIds.has(problem.id) ? '✓' : '·' }}</span><span class="problem-copy"><strong>{{ problem.title }}</strong><small>{{ problem.category }} · {{ problem.difficulty }}</small></span></button><p v-if="!visibleProblems.length" class="empty-problems">没有匹配的题目</p></div>
        </div>
        <div class="workspace-grid">
          <section class="statement-panel">
            <div class="problem-title-row"><span class="problem-id">{{ activeProblem.displayId }}</span><h1>{{ activeProblem.title }}</h1><button class="icon-action" :aria-pressed="favoriteIds.has(activeProblem.id)" @click="toggleFavorite">{{ favoriteIds.has(activeProblem.id) ? '★ 已收藏' : '☆ 收藏' }}</button></div>
            <nav class="detail-tabs" aria-label="题目内容"><button v-for="item in detailTabs" :key="item.id" :class="{ active: detailTab === item.id }" @click="detailTab = item.id">{{ item.label }}</button></nav>
            <div class="statement-scroll">
              <template v-if="detailTab === 'question'">
                <div class="metadata"><span class="difficulty-pill" :class="activeProblem.difficulty">{{ activeProblem.difficulty }}</span><span>拾职原创题</span><span>运行环境 {{ language === 'JavaScript' ? '浏览器 Worker' : '仅编辑' }}</span><span>执行上限 2 秒</span></div>
                <div class="knowledge"><span>知识点</span><i v-for="tag in activeProblem.tags" :key="tag">{{ tag }}</i></div>
                <div class="statement-content"><template v-if="activeProblem.tables?.length"><h2>描述</h2><p>{{ activeProblem.description }}</p><div v-for="table in activeProblem.tables" :key="table.name" class="sql-table-block"><h3>示例: {{ table.name }}</h3><div class="sql-table-scroll"><table class="sql-data-table"><thead><tr><th v-for="column in table.columns" :key="column">{{ column }}</th></tr></thead><tbody><tr v-for="(row, rowIndex) in table.rows" :key="rowIndex"><td v-for="(value, columnIndex) in row" :key="columnIndex">{{ value ?? 'NULL' }}</td></tr></tbody></table></div></div><p class="expected-intro">根据示例，查询应返回以下结果：</p><div class="sql-table-scroll"><table class="sql-data-table expected-table"><thead><tr><th v-for="column in activeProblem.expected.columns" :key="column">{{ column }}</th></tr></thead><tbody><tr v-for="(row, rowIndex) in activeProblem.expected.rows" :key="rowIndex"><td v-for="(value, columnIndex) in row" :key="columnIndex">{{ value ?? 'NULL' }}</td></tr></tbody></table></div><h2>提示</h2><p class="hint-text">{{ activeProblem.hint }}</p></template><template v-else><h2>题目描述</h2><p>{{ activeProblem.description }}</p><h2 v-if="activeProblem.samples?.length">示例</h2><p v-else class="sample-empty">这道题暂时没有配示例，先按题目描述写出 solution，再用「自测输入」验证。</p><div v-for="(sample, index) in activeProblem.samples" :key="index" class="sample"><strong>示例 {{ index + 1 }}</strong><div><span>输入</span><pre>{{ sample.input || '（无输入）' }}</pre></div><div><span>输出</span><pre>{{ sample.output }}</pre></div><p v-if="sample.explanation"><span>说明</span>{{ sample.explanation }}</p></div><h2>提示</h2><p class="hint-text">{{ activeProblem.hint }}</p></template></div>
              </template>
              <section v-else-if="detailTab === 'solution'" class="secondary-detail"><span class="section-eyebrow">参考思路</span><h2>{{ activeProblem.title }}</h2><p>{{ activeProblem.solution }}</p><div class="complexity"><span>时间复杂度 <b>{{ activeProblem.timeComplexity }}</b></span><span>空间复杂度 <b>{{ activeProblem.spaceComplexity }}</b></span></div></section>
              <section v-else-if="detailTab === 'discussion'" class="secondary-detail"><span class="section-eyebrow">讨论笔记</span><h2>记录你的解题想法</h2><p>笔记仅保存在当前浏览器，可以记下边界情况、复杂度分析或还没解决的问题。</p><textarea v-model="discussionNote" class="discussion-input" placeholder="写下这道题的思路…" @input="saveDiscussion"></textarea><span class="saved-note">{{ discussionNote ? '已保存在当前浏览器' : '暂时还没有笔记' }}</span></section>
              <section v-else-if="detailTab === 'rank'" class="secondary-detail"><span class="section-eyebrow">个人记录</span><h2>我的练习情况</h2><p>本地练习记录不会上传。通过自测并提交后，这里会显示你的最近状态。</p><div class="personal-rank"><span>当前题目状态</span><b :class="solvedIds.has(activeProblem.id) ? 'status-pass' : ''">{{ solvedIds.has(activeProblem.id) ? '已完成' : '未完成' }}</b></div></section>
              <section v-else class="secondary-detail"><span class="section-eyebrow">面试关联</span><h2>常见追问方向</h2><ul><li>你选择的算法在输入规模扩大时，时间复杂度如何变化？</li><li>如果输入包含重复值、空输入或极端边界，处理逻辑是否仍然成立？</li><li>你会如何设计测试用例来验证这个实现？</li></ul></section>
            </div>
          </section>

          <section class="editor-panel" aria-label="代码编辑器">
            <div class="editor-toolbar"><div class="editor-file"><span class="file-mark">JS</span><strong>{{ language }}</strong><span class="draft-status">{{ draftSaved ? '已保存' : '编辑器' }}</span></div><div class="editor-tools"><label class="core-mode"><input v-model="coreMode" type="checkbox" @change="loadStarter" /> 核心代码模式</label><button title="格式化代码" @click="formatCode">格式化</button><button title="恢复初始代码" @click="resetCode">⟲</button></div></div>
            <div class="editor-language"><label>编程语言 <select v-model="language" @change="loadStarter"><option>JavaScript</option><option>Python 3</option><option>Java</option><option>C++</option><option>SQL</option><option>Shell</option><option>Verilog</option></select></label><span class="lang-status" :class="{ off: !canJudge }">{{ canJudge ? '可判题' : (languageInfo?.note || '仅编辑') }}</span><button @click="loadStarter">切换模板</button></div>
            <div class="code-area"><div class="line-numbers" aria-hidden="true">{{ lineNumbers }}</div><textarea v-model="code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="代码编辑器" :placeholder="starterCode" @keydown.tab.prevent="indentCode" @input="saveDraft"></textarea></div>
            <div class="editor-note"><span v-if="language === 'JavaScript'">JavaScript 本地自测 · 最近 2 次</span><span v-else-if="canJudge">{{ language }} 由后端执行 · 超时 6 秒</span><span v-else>{{ languageInfo?.note || (language + ' 代码可以编辑和保存') }}</span><span>{{ code.length }} 字符 · UTF-8</span></div>
          </section>
        </div>
        <section class="result-panel">
          <div class="console-heading"><div class="result-tabs"><button v-for="item in consoleTabs" :key="item.id" :class="{ active: resultTab === item.id }" @click="resultTab = item.id">{{ item.label }}<span v-if="item.id === 'submissions' && currentSubmissions.length">{{ currentSubmissions.length }}</span></button></div><div class="console-actions"><button class="secondary-action" @click="runCode">▷ 自测运行</button><button class="primary-action" :disabled="!canJudge || !judgeCases.length" :title="!canJudge ? (languageInfo?.note || '当前语言本机不可用') : !judgeCases.length ? '此题未配置内置判题用例' : '提交并保存练习记录'" @click="submitCode">保存并提交</button><button class="collapse-console" @click="consoleCollapsed = !consoleCollapsed">{{ consoleCollapsed ? '▴' : '▾' }}</button></div></div>
          <div v-if="!consoleCollapsed" class="result-content">
            <div v-if="resultTab === 'test'" class="test-results"><div class="test-toolbar"><span>运行结果</span><span v-if="runResult" :class="runResult.ok ? 'status-pass' : 'status-fail'">{{ runResult.label }}</span></div><p v-if="!runResult" class="result-empty">运行自测后查看用例结果</p><template v-else><p class="result-summary">{{ runResult.message }}</p><div v-for="(test, index) in runResult.tests || []" :key="index" class="test-row"><b :class="test.ok ? 'status-pass' : 'status-fail'">{{ test.ok ? '✓ 通过' : '× 未通过' }}</b><span>用例 {{ index + 1 }}</span><code v-if="!test.ok">期望 {{ test.expected }} · 实际 {{ test.actual }}</code><code v-else-if="test.actual" class="actual-preview">实际 {{ test.actual }}</code></div></template></div>
            <div v-else-if="resultTab === 'custom'" class="custom-tests"><label for="custom-input">自定义输入</label><textarea id="custom-input" v-model="customInput" placeholder="输入 JSON 参数数组，例如 [ [1, 2, 3], 4 ]"></textarea><button @click="runCustomTest">运行自定义用例</button><p v-if="customResult" :class="customResult.ok ? 'status-pass' : 'status-fail'">{{ customResult.message }}<code v-if="customResult.output">{{ customResult.output }}</code></p></div>
            <div v-else-if="resultTab === 'submissions'" class="submission-list"><div v-if="currentSubmissions.length" class="submission-head"><span>本题共 {{ currentSubmissions.length }} 条记录</span><button type="button" @click="clearProblemSubmissions">清空本题记录</button></div><p v-else class="result-empty">这道题还没有提交记录</p><div v-for="item in currentSubmissions" :key="item.id" class="submission-row"><span :class="item.ok ? 'status-pass' : 'status-fail'">{{ item.ok ? '通过' : '未通过' }}</span><span>{{ item.summary }}<em v-if="item.language"> · {{ item.language }}</em></span><time>{{ item.ms ? item.ms + 'ms · ' : '' }}{{ item.time }}</time></div></div>
            <div v-else class="debugger-panel"><span class="debugger-indicator"></span><p>调试器就绪。设置断点与单步调试需要配置完整的代码编辑器运行时。</p></div>
          </div>
        </section>
        <footer class="workspace-footer"><span>本地练习记录仅保存在当前浏览器</span></footer>
      </main>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { codingProblems as problems } from '../data/coding-problems'
import { catalogDetails } from '../data/coding-catalog-details'
import { codeApi } from '../api'

const route = useRoute()

// 收藏时额外记录题目摘要，供「我的收藏」页直接展示
const codingFavoriteMetaKey = 'coding-favorites-meta'

const sqlExerciseDetails = {
  '筛选指定部门员工': {
    description: '查询研发部的员工姓名和薪资，按薪资从高到低排序。', hint: '先用 department_id 关联部门表，再按部门名称筛选。',
    tables: [{ name: 'employees', columns: ['id', 'name', 'department_id', 'salary'], rows: [[1, '林晓', 10, 18000], [2, '周宁', 20, 15000], [3, '陈雨', 10, 21000]] }, { name: 'departments', columns: ['id', 'department_name'], rows: [[10, '研发部'], [20, '市场部']] }],
    expected: { columns: ['name', 'salary'], rows: [['陈雨', 21000], ['林晓', 18000]] },
    starter: "-- 表结构和样例数据\nCREATE TABLE employees (id INT, name VARCHAR(32), department_id INT, salary INT);\nINSERT INTO employees VALUES (1, '林晓', 10, 18000), (2, '周宁', 20, 15000), (3, '陈雨', 10, 21000);\nCREATE TABLE departments (id INT, department_name VARCHAR(32));\nINSERT INTO departments VALUES (10, '研发部'), (20, '市场部');\n\n-- 在下方编写查询\nSELECT\n    name,\n    salary\nFROM employees e\nJOIN departments d ON d.id = e.department_id\nWHERE d.department_name = '研发部'\nORDER BY salary DESC;"
  },
  '查询工资排名第二的员工': {
    description: '查询员工表中第二高的不同薪资。如果最高薪资有多人，不要把并列人员计为第二名。', hint: '先去重薪资，再取降序排列后的第二个值。',
    tables: [{ name: 'employees', columns: ['id', 'name', 'salary'], rows: [[1, '林晓', 18000], [2, '周宁', 15000], [3, '陈雨', 15000], [4, '吴桐', 12000]] }],
    expected: { columns: ['SecondHighestSalary'], rows: [[15000]] },
    starter: "CREATE TABLE employees (id INT, name VARCHAR(32), salary INT);\nINSERT INTO employees VALUES (1, '林晓', 18000), (2, '周宁', 15000), (3, '陈雨', 15000), (4, '吴桐', 12000);\n\n-- 查询第二高的不同薪资\nSELECT DISTINCT salary AS SecondHighestSalary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;"
  },
  '查找重复邮箱记录': {
    description: '找出出现次数大于 1 的邮箱地址，每个重复邮箱只返回一次。', hint: '按 email 分组，再用 HAVING 过滤分组数量。',
    tables: [{ name: 'users', columns: ['id', 'email'], rows: [[1, 'a@example.com'], [2, 'b@example.com'], [3, 'a@example.com'], [4, 'c@example.com'], [5, 'b@example.com']] }],
    expected: { columns: ['email'], rows: [['a@example.com'], ['b@example.com']] },
    starter: "CREATE TABLE users (id INT, email VARCHAR(128));\nINSERT INTO users VALUES (1, 'a@example.com'), (2, 'b@example.com'), (3, 'a@example.com'), (4, 'c@example.com'), (5, 'b@example.com');\n\n-- 找出重复邮箱，每个邮箱只返回一次\nSELECT email\nFROM users\nGROUP BY email\nHAVING COUNT(*) > 1\nORDER BY email;"
  },
  '统计每个部门的员工数': {
    description: '统计每个部门的员工人数，包括暂时没有员工的部门，按部门编号升序返回。', hint: '使用 LEFT JOIN 保留空部门，并用 COUNT(employee.id) 统计非空员工。',
    tables: [{ name: 'departments', columns: ['id', 'department_name'], rows: [[10, '研发部'], [20, '市场部'], [30, '设计部']] }, { name: 'employees', columns: ['id', 'name', 'department_id'], rows: [[1, '林晓', 10], [2, '周宁', 10], [3, '陈雨', 20]] }],
    expected: { columns: ['department_name', 'employee_count'], rows: [['研发部', 2], ['市场部', 1], ['设计部', 0]] },
    starter: "CREATE TABLE departments (id INT, department_name VARCHAR(32));\nINSERT INTO departments VALUES (10, '研发部'), (20, '市场部'), (30, '设计部');\nCREATE TABLE employees (id INT, name VARCHAR(32), department_id INT);\nINSERT INTO employees VALUES (1, '林晓', 10), (2, '周宁', 10), (3, '陈雨', 20);\n\n-- 统计所有部门的员工数\nSELECT\n    d.department_name,\n    COUNT(e.id) AS employee_count\nFROM departments d\nLEFT JOIN employees e ON e.department_id = d.id\nGROUP BY d.id, d.department_name\nORDER BY d.id;"
  },
  '查找没有订单的客户': {
    description: '查询从未下过订单的客户姓名，结果按客户编号升序排列。', hint: '可以用 LEFT JOIN 后筛选订单主键为空，也可以使用 NOT EXISTS。',
    tables: [{ name: 'customers', columns: ['id', 'name'], rows: [[1, '林晓'], [2, '周宁'], [3, '陈雨']] }, { name: 'orders', columns: ['id', 'customer_id', 'amount'], rows: [[101, 1, 99], [102, 1, 35], [103, 3, 120]] }],
    expected: { columns: ['name'], rows: [['周宁']] },
    starter: "CREATE TABLE customers (id INT, name VARCHAR(32));\nINSERT INTO customers VALUES (1, '林晓'), (2, '周宁'), (3, '陈雨');\nCREATE TABLE orders (id INT, customer_id INT, amount DECIMAL(10,2));\nINSERT INTO orders VALUES (101, 1, 99), (102, 1, 35), (103, 3, 120);\n\n-- 查询没有订单的客户\nSELECT c.name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NULL\nORDER BY c.id;"
  },
  '按月份汇总订单金额': {
    description: '按自然月汇总订单金额，月份格式为 YYYY-MM，按月份升序返回。', hint: '先将下单时间格式化到年月，再按该字段分组求和。',
    tables: [{ name: 'orders', columns: ['id', 'created_at', 'amount'], rows: [[1, '2025-01-03', 120], [2, '2025-01-20', 80], [3, '2025-02-02', 60]] }],
    expected: { columns: ['month', 'total_amount'], rows: [['2025-01', 200], ['2025-02', 60]] },
    starter: "CREATE TABLE orders (id INT, created_at DATE, amount DECIMAL(10,2));\nINSERT INTO orders VALUES (1, '2025-01-03', 120), (2, '2025-01-20', 80), (3, '2025-02-02', 60);\n\n-- 按 YYYY-MM 汇总订单金额\nSELECT\n    DATE_FORMAT(created_at, '%Y-%m') AS month,\n    SUM(amount) AS total_amount\nFROM orders\nGROUP BY DATE_FORMAT(created_at, '%Y-%m')\nORDER BY month;"
  },
  '按部门计算员工薪资排名': {
    description: '为每个部门的员工按薪资从高到低排名。相同薪资获得相同名次，名次中间不留空档。', hint: '使用 DENSE_RANK()，并在窗口定义中按部门分区。',
    tables: [{ name: 'employees', columns: ['id', 'name', 'department_id', 'salary'], rows: [[1, '林晓', 10, 20000], [2, '周宁', 10, 18000], [3, '陈雨', 10, 18000], [4, '吴桐', 20, 16000]] }],
    expected: { columns: ['name', 'department_id', 'salary', 'salary_rank'], rows: [['林晓', 10, 20000, 1], ['周宁', 10, 18000, 2], ['陈雨', 10, 18000, 2], ['吴桐', 20, 16000, 1]] },
    starter: "CREATE TABLE employees (id INT, name VARCHAR(32), department_id INT, salary INT);\nINSERT INTO employees VALUES (1, '林晓', 10, 20000), (2, '周宁', 10, 18000), (3, '陈雨', 10, 18000), (4, '吴桐', 20, 16000);\n\n-- 按部门分区，对薪资进行密集排名\nSELECT\n    name,\n    department_id,\n    salary,\n    DENSE_RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS salary_rank\nFROM employees\nORDER BY department_id, salary_rank, id;"
  },
  '计算用户累计消费额': {
    description: '按用户和下单时间顺序，计算每笔订单之后该用户的累计消费金额。', hint: '使用 SUM(amount) OVER，窗口按用户分区并按下单时间、订单编号排序。',
    tables: [{ name: 'orders', columns: ['id', 'user_id', 'created_at', 'amount'], rows: [[1, 8, '2025-01-01', 30], [2, 8, '2025-01-04', 20], [3, 9, '2025-01-03', 50]] }],
    expected: { columns: ['user_id', 'id', 'amount', 'running_total'], rows: [[8, 1, 30, 30], [8, 2, 20, 50], [9, 3, 50, 50]] },
    starter: "CREATE TABLE orders (id INT, user_id INT, created_at DATE, amount DECIMAL(10,2));\nINSERT INTO orders VALUES (1, 8, '2025-01-01', 30), (2, 8, '2025-01-04', 20), (3, 9, '2025-01-03', 50);\n\n-- 计算每个用户的累计消费额\nSELECT\n    user_id,\n    id,\n    amount,\n    SUM(amount) OVER (PARTITION BY user_id ORDER BY created_at, id) AS running_total\nFROM orders\nORDER BY user_id, created_at, id;"
  },
  '找出连续登录用户': {
    description: '找出至少连续登录三天的用户，每个用户只返回一次，按用户编号升序排列。', hint: '可用日期减去行号构造连续日期分组，再统计每组天数。',
    tables: [{ name: 'user_logins', columns: ['user_id', 'login_date'], rows: [[1, '2025-03-01'], [1, '2025-03-02'], [1, '2025-03-03'], [2, '2025-03-01'], [2, '2025-03-03'], [2, '2025-03-04']] }],
    expected: { columns: ['user_id'], rows: [[1]] },
    starter: "CREATE TABLE user_logins (user_id INT, login_date DATE);\nINSERT INTO user_logins VALUES (1, '2025-03-01'), (1, '2025-03-02'), (1, '2025-03-03'), (2, '2025-03-01'), (2, '2025-03-03'), (2, '2025-03-04');\n\n-- 查询连续登录至少三天的用户\nWITH numbered AS (\n    SELECT user_id, login_date,\n           DATE_SUB(login_date, INTERVAL ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) DAY) AS streak_group\n    FROM user_logins\n), streaks AS (\n    SELECT user_id, streak_group\n    FROM numbered\n    GROUP BY user_id, streak_group\n    HAVING COUNT(*) >= 3\n)\nSELECT DISTINCT user_id\nFROM streaks\nORDER BY user_id;"
  }
}

function makeChapter(id, title, description, titles, level = '入门') {
  return {
    id,
    title,
    description,
    level,
    items: titles.map((entry, index) => {
      const item = typeof entry === 'string' ? { title: entry } : entry
      const linkedProblem = problems.find(problem => problem.title === item.title)
      const sqlDetails = sqlExerciseDetails[item.title]
      const detail = catalogDetails[item.title]
      return {
        id: item.id || `${id}-${index + 1}`,
        code: item.code || `${id.toUpperCase()}-${String(index + 1).padStart(2, '0')}`,
        title: item.title,
        level: item.level || level,
        kind: item.kind || '函数练习',
        description: item.description || sqlDetails?.description || detail?.description,
        hint: item.hint || sqlDetails?.hint || detail?.hint,
        tables: item.tables || sqlDetails?.tables,
        expected: item.expected || sqlDetails?.expected,
        starter: item.starter || sqlDetails?.starter || detail?.starter,
        samples: detail?.samples || [],
        tests: detail?.tests || [],
        shellCases: detail?.shellCases || [],
        solution: detail?.solution,
        timeComplexity: detail?.timeComplexity,
        spaceComplexity: detail?.spaceComplexity,
        problemId: item.problemId || linkedProblem?.id,
        editorLanguage: item.editorLanguage
      }
    })
  }
}

const problemTypes = [
  { id: 'ai-new', title: 'AI新题型篇', isNew: true, intro: '围绕 AI 辅助编程中的需求理解、代码审查与结果验证，练习把自然语言任务拆成可运行、可检查的实现。', sections: [
    makeChapter('prompt', '需求拆解与约束', '先识别输入、输出、边界条件，再将描述转成可验证的任务。', ['从自然语言需求提取函数契约', '为模糊需求补齐边界条件', '把多步骤需求拆成可测试子任务']),
    makeChapter('review', '代码审查与修复', '从异常路径、数据边界和回归验证角度审查 AI 生成代码。', ['定位数组边界错误', '检查异步请求竞态', '为修复补充回归用例'], '进阶'),
    makeChapter('structured', '结构化输出与评测', '检查结构化结果是否符合约定，并为模型输出设计稳定的验证逻辑。', ['校验 JSON 字段与类型', '合并分段生成结果', '比较候选答案与测试期望'], '进阶')
  ] },
  { id: 'algorithm', title: '算法学习篇', intro: '从数组、链表、树图到搜索与动态规划，按章节练习常见算法模型，逐步掌握从题意到实现的过程。', sections: [
    makeChapter('run', '代码的运行', '熟悉函数输入输出、变量状态与基本边界条件。', ['两数配对', '有序数组查找', '第一个不重复字符']),
    makeChapter('linear', '线性数据结构', '通过数组、栈、队列和链表练习顺序处理与指针更新。', ['括号是否匹配', '反转单向链表', '合并两个有序链表']),
    makeChapter('sort', '排序与区间', '练习排序、区间扫描以及排序后的合并策略。', ['合并重叠区间', '按频次排列元素', '寻找数组中的第 k 大值'], '进阶'),
    makeChapter('tree', '树与图', '练习树的层序遍历、图搜索与最短路径。', ['二叉树的层序遍历', '网格最短步数', '统计连通区域'], '进阶'),
    makeChapter('dp', '动态规划', '从状态定义和状态转移入手，处理连续子数组与路径问题。', ['连续区间最大和', '网格路径计数', '最少硬币数'], '进阶')
  ] },
  { id: 'algorithm-interview', title: '算法笔面试篇', intro: '覆盖现场编程常见题型，练习解释复杂度、验证边界和选择合适的数据结构。', sections: [
    makeChapter('array-interview', '数组与哈希', '高频数组题与哈希表建模练习。', ['两数配对', '滑动窗口中的最大值', '最长连续序列']),
    makeChapter('list-interview', '链表与树', '通过指针操作和树遍历练习面试中的代码表达。', ['反转单向链表', '判断链表是否有环', '二叉树的层序遍历']),
    makeChapter('search-interview', '搜索与动态规划', '练习搜索边界、状态转移与复杂度分析。', ['有序数组查找', '连续区间最大和', '岛屿数量'], '进阶')
  ] },
  { id: 'sql', title: 'SQL 篇', intro: '从筛选和聚合开始，逐步练习多表关联、分组统计与窗口函数。SQL 题提供编辑模板，可接入项目判题服务后运行。', sections: [
    makeChapter('sql-select', '查询与筛选', '练习 SELECT、WHERE、排序和去重。', [{ title: '筛选指定部门员工', editorLanguage: 'SQL', kind: 'SQL 查询' }, { title: '查询工资排名第二的员工', editorLanguage: 'SQL', kind: 'SQL 查询' }, { title: '查找重复邮箱记录', editorLanguage: 'SQL', kind: 'SQL 查询' }]),
    makeChapter('sql-join', '连接与聚合', '练习 JOIN、GROUP BY、HAVING 与聚合函数。', [{ title: '统计每个部门的员工数', editorLanguage: 'SQL', kind: 'SQL 查询' }, { title: '查找没有订单的客户', editorLanguage: 'SQL', kind: 'SQL 查询' }, { title: '按月份汇总订单金额', editorLanguage: 'SQL', kind: 'SQL 查询' }], '进阶'),
    makeChapter('sql-window', '子查询与窗口函数', '练习子查询、排名与分组内计算。', [{ title: '按部门计算员工薪资排名', editorLanguage: 'SQL', kind: 'SQL 查询' }, { title: '计算用户累计消费额', editorLanguage: 'SQL', kind: 'SQL 查询' }, { title: '找出连续登录用户', editorLanguage: 'SQL', kind: 'SQL 查询' }], '进阶')
  ] },
  { id: 'ai', title: 'AI 篇', intro: '用代码实现大模型应用常见模块，覆盖文本处理、检索流程、工具调用和失败恢复。', sections: [
    makeChapter('ai-text', '文本与 Token 处理', '处理长文本切分、占位符保护和输出拼接。', ['按长度切分文本', '保护代码块占位符', '合并分段生成结果']),
    makeChapter('ai-retrieval', '检索与排序', '练习候选片段过滤、分数排序和结果去重。', ['按相似度排序候选片段', '合并重复检索结果', '截取上下文预算'], '进阶'),
    makeChapter('ai-agent', '工具调用与重试', '练习工具路由、参数校验和可恢复的重试策略。', ['校验工具参数结构', '实现带上限的重试', '按步骤汇总 Agent 运行轨迹'], '进阶')
  ] },
  { id: 'syntax', title: '语法篇', intro: '围绕常用语言结构、集合操作、函数和异常处理练习编程基本功。', sections: [
    makeChapter('syntax-data', '变量与数据结构', '练习数组、字符串、对象与集合的常见操作。', ['数组去重并保持顺序', '统计字符出现次数', '按键分组对象']),
    makeChapter('syntax-function', '函数与迭代', '练习递归、闭包和函数组合。', ['递归展开嵌套数组', '实现记忆化函数', '组合多个转换函数'], '进阶'),
    makeChapter('syntax-error', '异步与异常处理', '练习 Promise 组合、错误捕获与资源清理。', ['按顺序执行异步任务', '并发限制任务池', '收集并整理失败原因'], '进阶')
  ] },
  { id: 'frontend', title: '前端篇', intro: '围绕浏览器与前端工程实践编写小型函数，练习事件、异步、数据转换和渲染性能。', sections: [
    makeChapter('front-js', 'JavaScript 与浏览器', '用小函数处理事件频率和浏览器交互状态。', ['实现防抖函数', '实现节流函数', '按优先级处理事件队列']),
    makeChapter('front-data', '数据处理与组件状态', '练习树形数据转换、状态合并和列表更新。', ['扁平化树形菜单', '合并组件状态更新', '按条件过滤列表']),
    makeChapter('front-network', '请求与性能', '练习请求去重、并发控制和异步竞态处理。', ['取消过期搜索请求', '限制并发请求数', '缓存相同请求结果'], '进阶')
  ] },
  { id: 'hardware-shell', title: 'Verilog/Shell 篇', intro: '整理硬件描述语言与命令行自动化练习。当前提供题目说明和代码编辑，执行需配置对应工具链。', sections: [
    makeChapter('shell-basic', 'Shell 与文本处理', '练习日志过滤、字段提取和批处理脚本组织。', [{ title: '统计日志中的错误等级', editorLanguage: 'Shell', kind: 'Shell 脚本' }, { title: '筛选重复行并统计数量', editorLanguage: 'Shell', kind: 'Shell 脚本' }, { title: '按时间窗口汇总访问记录', editorLanguage: 'Shell', kind: 'Shell 脚本' }]),
    makeChapter('verilog-comb', 'Verilog 组合逻辑', '练习组合逻辑表达、优先级编码与条件选择。', [{ title: '实现四选一数据选择器', editorLanguage: 'Verilog', kind: 'Verilog 模块' }, { title: '实现优先级编码器', editorLanguage: 'Verilog', kind: 'Verilog 模块' }, { title: '实现奇偶校验生成器', editorLanguage: 'Verilog', kind: 'Verilog 模块' }]),
    makeChapter('verilog-seq', 'Verilog 时序逻辑', '练习时钟沿触发、计数器和有限状态机。', [{ title: '实现带使能的计数器', editorLanguage: 'Verilog', kind: 'Verilog 模块' }, { title: '实现序列检测状态机', editorLanguage: 'Verilog', kind: 'Verilog 模块' }, { title: '实现可同步复位寄存器', editorLanguage: 'Verilog', kind: 'Verilog 模块' }], '进阶')
  ] }
]
problems[0].tests = [{ args: [[4, 1, 8, 3], 9], expected: [1, 2] }, { args: [[2, 7, 11, 15], 9], expected: [0, 1] }]
problems[1].tests = [{ args: ['{[()]}'], expected: true }, { args: ['([)]'], expected: false }, { args: [''], expected: true }]
problems[2].tests = [{ args: [[-3, 2, -1, 5, -2]], expected: 6 }, { args: [[-5, -2, -8]], expected: -2 }]
problems[3].tests = [{ args: [{ val: 1, next: { val: 2, next: { val: 3, next: null } } }], expected: [3, 2, 1] }, { args: [null], expected: [] }]
problems[4].tests = [{ args: [null], expected: [] }, { args: [{ val: 5, left: { val: 3, left: null, right: null }, right: { val: 8, left: null, right: null } }], expected: [[5], [3, 8]] }]
problems[5].tests = [{ args: ['swiss'], expected: 1 }, { args: ['aabb'], expected: -1 }]
problems[6].tests = [{ args: [[[1, 4], [3, 6], [9, 10]]], expected: [[1, 6], [9, 10]] }]
problems[7].tests = [{ args: [[1, 3, 6, 9, 12], 9], expected: 3 }, { args: [[1, 3, 6, 9, 12], 2], expected: -1 }]
problems[8].tests = [{ args: [[[0, 0, 1], [1, 0, 0], [0, 0, 0]]], expected: 4 }, { args: [[[0, 1], [1, 0]]], expected: -1 }]

const categories = ['全部', ...new Set(problems.map(problem => problem.category))]
const detailTabs = [{ id: 'question', label: '题目' }, { id: 'solution', label: '题解' }, { id: 'discussion', label: '讨论' }, { id: 'rank', label: '排行' }, { id: 'interview', label: '面经' }]
const consoleTabs = [{ id: 'test', label: '执行结果' }, { id: 'custom', label: '自测输入' }, { id: 'submissions', label: '提交记录' }, { id: 'debugger', label: '调试器' }]
const showCatalog = ref(true)
const showProblemList = ref(false)
const onlyFavorites = ref(false)
function toggleOnlyFavorites() {
  onlyFavorites.value = !onlyFavorites.value
  // 打开收藏视图时清掉分类和搜索条件，避免看起来是空列表
  if (onlyFavorites.value) { activeCategory.value = '全部'; search.value = '' }
}
const activeTypeId = ref('algorithm')
const catalogSearch = ref('')
const activeType = computed(() => problemTypes.find(type => type.id === activeTypeId.value) || problemTypes[1])
const visibleSections = computed(() => {
  const query = catalogSearch.value.trim().toLocaleLowerCase()
  return activeType.value.sections.map(section => ({ ...section, items: section.items.filter(item => !query || item.title.toLocaleLowerCase().includes(query)) })).filter(section => section.items.length)
})
const activeCategory = ref('全部')
const search = ref('')
const activeProblem = ref(problems[0])

// —— 题库首页的学习进度：只统计能对应到真实题目的条目（problemId）——
const typeTotal = computed(() => activeType.value.sections.reduce((sum, section) => sum + section.items.length, 0))

const stagePalettes = [
  { '--stage-accent': '#ffb65c', '--stage-soft': '#fff0d8', '--stage-surface': '#fffaf0', '--stage-ink': '#493522', '--stage-chip': '#ffe2ad' },
  { '--stage-accent': '#68d6b3', '--stage-soft': '#ddf8ee', '--stage-surface': '#f4fffb', '--stage-ink': '#204b3e', '--stage-chip': '#baf0dc' },
  { '--stage-accent': '#6fb9ef', '--stage-soft': '#e1f1ff', '--stage-surface': '#f6fbff', '--stage-ink': '#24445e', '--stage-chip': '#c4e5ff' },
  { '--stage-accent': '#f28a9c', '--stage-soft': '#ffe5ea', '--stage-surface': '#fff7f8', '--stage-ink': '#5c2f39', '--stage-chip': '#ffc8d2' },
  { '--stage-accent': '#e3c74c', '--stage-soft': '#fff8cf', '--stage-surface': '#fffdf2', '--stage-ink': '#514617', '--stage-chip': '#f5e68f' },
  { '--stage-accent': '#68c9d2', '--stage-soft': '#def8fa', '--stage-surface': '#f4feff', '--stage-ink': '#234a4f', '--stage-chip': '#b8eef2' },
  { '--stage-accent': '#a6c86f', '--stage-soft': '#edf8dc', '--stage-surface': '#fafff4', '--stage-ink': '#3e5226', '--stage-chip': '#d4eca8' },
  { '--stage-accent': '#efa76d', '--stage-soft': '#ffeadb', '--stage-surface': '#fff9f4', '--stage-ink': '#573724', '--stage-chip': '#ffd1b2' }
]

function stageTheme(section) {
  const index = activeType.value.sections.findIndex(chapter => chapter.id === section.id)
  return stagePalettes[Math.max(0, index) % stagePalettes.length]
}

function isCatalogDone(item) {
  return !!item.problemId && solvedIds.value.has(item.problemId)
}

function progressOf(sections) {
  let total = 0
  let done = 0
  for (const section of sections) {
    for (const item of section.items) {
      total += 1
      if (item.problemId && solvedIds.value.has(item.problemId)) done += 1
    }
  }
  return { total, done, left: Math.max(0, total - done), percent: total ? Math.round((done / total) * 100) : 0 }
}

const typeProgress = computed(() => progressOf(activeType.value.sections))

function chapterProgress(section) {
  return progressOf([section])
}

const nextCatalogItem = computed(() => {
  const items = activeType.value.sections.flatMap((section) => section.items)
  return items.find((item) => !isCatalogDone(item)) || null
})

function startFromCatalog() {
  const item = nextCatalogItem.value
  if (item) enterCatalogQuestion(item)
}

function randomCatalogItem() {
  const items = activeType.value.sections.flatMap((section) => section.items)
  if (!items.length) return
  enterCatalogQuestion(items[Math.floor(Math.random() * items.length)])
}

function isStageCleared(section) {
  const progress = chapterProgress(section)
  return progress.total > 0 && progress.done === progress.total
}

const playableStages = computed(() => activeType.value.sections.filter(section => chapterProgress(section).total > 0))
const playableStageCount = computed(() => playableStages.value.length)
const clearedStages = computed(() => playableStages.value.filter(isStageCleared).length)
function isStageCurrent(section) {
  const target = nextCatalogItem.value
  return !!target && section.items.some((item) => item.id === target.id)
}

const language = ref('JavaScript')
const coreMode = ref(false)
const code = ref('')
const detailTab = ref('question')
const resultTab = ref('test')
const consoleCollapsed = ref(false)
const runResult = ref(null)
const customResult = ref(null)
const customInput = ref('')
const discussionNote = ref('')

// 各语言是否能在本机真正跑起来（后端启动时探测 python / javac / bash / g++ / iverilog）
const languageKeys = { JavaScript: 'javascript', 'Python 3': 'python', Java: 'java', SQL: 'sql', Shell: 'shell', 'C++': 'cpp', Verilog: 'verilog' }
const languages = ref({})
const languageKey = computed(() => languageKeys[language.value] || '')
const languageInfo = computed(() => languages.value[languageKey.value] || null)
const canJudge = computed(() => language.value === 'JavaScript' || !!languageInfo.value?.judge)
const judgeCases = computed(() => {
  const problem = activeProblem.value
  if (language.value === 'SQL' && problem?.expected) return [{ expected: problem.expected }]
  if (language.value === 'Shell' && problem?.shellCases?.length) return problem.shellCases
  return problem?.tests || []
})
async function loadLanguages() {
  try {
    languages.value = await codeApi.languages()
  } catch {
    languages.value = {}
  }
}
async function runOnServer(cases) {
  const info = languageInfo.value
  if (info && !info.enabled) {
    const result = { ok: false, label: '不可运行', message: info.note, tests: [] }
    runResult.value = result
    return result
  }
  if (!cases?.length) {
    const result = { ok: false, label: '暂无样例', message: '这道题没有配内置用例，可以对照左侧示例自己核对输出。', tests: [] }
    runResult.value = result
    return result
  }
  const payload = {
    language: languageKey.value,
    code: code.value,
    tests: cases.map((item) => ({
      args: item.args ?? null,
      expected: item.expected ?? null,
      stdin: item.stdin ?? null,
      expectedText: item.expectedText ?? null
    }))
  }
  try {
    const data = await codeApi.run(payload)
    const tests = (data.cases || []).map((item) => ({
      ok: item.ok,
      expected: item.expected ?? '?',
      actual: item.error ? item.error : item.actual ?? '（无输出）',
      label: item.name
    }))
    const result = { ok: data.ok, label: data.label || (data.ok ? '全部通过' : '未通过'), message: data.message || '', tests }
    runResult.value = result
    return result
  } catch (error) {
    const result = { ok: false, label: '运行失败', message: error?.message || '判题服务没有响应，确认后端是否启动。', tests: [] }
    runResult.value = result
    return result
  }
}
const draftSaved = ref(false)
const solvedIds = ref(new Set(JSON.parse(localStorage.getItem('coding-solved') || '[]')))
const favoriteIds = ref(new Set(JSON.parse(localStorage.getItem('coding-favorites') || '[]')))
// 老版本的记录没有 total 字段，分不清是哪个用例数，直接丢掉，避免展示不真实的提交
const submissions = ref((() => {
  try {
    const list = JSON.parse(localStorage.getItem('coding-submissions') || '[]')
    const clean = Array.isArray(list) ? list.filter(item => item && typeof item.total === 'number') : []
    localStorage.setItem('coding-submissions', JSON.stringify(clean))
    return clean
  } catch {
    return []
  }
})())
const currentSubmissions = computed(() => submissions.value.filter(item => item.problemId === activeProblem.value.id))
function clearProblemSubmissions() {
  const rest = submissions.value.filter(item => item.problemId !== activeProblem.value.id)
  submissions.value = rest
  localStorage.setItem('coding-submissions', JSON.stringify(rest))
  ElMessage.success('已清空这道题的记录')
}
const visibleProblems = computed(() => problems.filter(problem => (activeCategory.value === '全部' || problem.category === activeCategory.value) && (!onlyFavorites.value || favoriteIds.value.has(problem.id)) && problem.title.includes(search.value.trim())))
const problemIndex = computed(() => problems.findIndex(problem => problem.id === activeProblem.value.id))
const lineNumbers = computed(() => Array.from({ length: Math.max(1, code.value.split('\n').length) }, (_, index) => index + 1).join('\n'))
const starterCode = computed(() => activeProblem.value.starter)

function loadStarter() {
  const saved = localStorage.getItem(`coding-draft-${activeProblem.value.id}-${language.value}`)
  if (saved !== null) code.value = saved
  else if (language.value === 'JavaScript') code.value = activeProblem.value.starter
  else if (language.value === 'Python 3') code.value = 'import json\nimport sys\n\n\ndef solution(*args):\n    # args 就是题目用例里的参数\n    pass\n\n\nif __name__ == \'__main__\':\n    # 本地自测用：把参数按 JSON 从 stdin 读进来\n    print(json.dumps(solution(*json.loads(sys.stdin.read() or \'[]\')), ensure_ascii=False))\n'
  else if (language.value === 'Java') code.value = 'public class Solution {\n    public static void main(String[] args) {\n        // 参数从标准输入进来，把 JSON 数组，例如 [[1,2,3], 9]\n        // 把答案打印到标准输出即可判题，例如 System.out.println(6);\n    }\n}'
  else if (language.value === 'C++') code.value = '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // 在这里编写你的代码\n    return 0;\n}'
  else if (language.value === 'SQL') code.value = activeProblem.value.starter || '-- 在这里编写 SQL 查询\nSELECT\n    *\nFROM table_name;'
  else if (language.value === 'Shell') code.value = '#!/usr/bin/env bash\n# 在这里编写脚本\n'
  else code.value = 'module solution(input wire clk, input wire rst_n, output reg out);\n  // 在这里编写 Verilog 模块\nendmodule'
  draftSaved.value = saved !== null
}
function selectProblem(problem) {
  activeProblem.value = problem
  runResult.value = null
  customResult.value = null
  loadStarter()
}
function previousProblem() { if (problemIndex.value > 0) selectProblem(problems[problemIndex.value - 1]) }
function nextProblem() { if (problemIndex.value < problems.length - 1) selectProblem(problems[problemIndex.value + 1]) }
function resetCode() { localStorage.removeItem(`coding-draft-${activeProblem.value.id}-${language.value}`); loadStarter(); runResult.value = null }
function saveDraft() { localStorage.setItem(`coding-draft-${activeProblem.value.id}-${language.value}`, code.value); draftSaved.value = true }
function toggleFavorite() {
  const problem = activeProblem.value
  const next = new Set(favoriteIds.value)
  const on = !next.has(problem.id)
  if (on) next.add(problem.id)
  else next.delete(problem.id)
  favoriteIds.value = next
  localStorage.setItem('coding-favorites', JSON.stringify([...next]))
  // 同时存一份题目摘要，「我的收藏」页不用加载整份题库也能直接列出
  try {
    const meta = JSON.parse(localStorage.getItem(codingFavoriteMetaKey) || '{}')
    if (on) meta[problem.id] = { id: problem.id, title: problem.title, category: problem.category || '编程练习', difficulty: problem.difficulty || '入门' }
    else delete meta[problem.id]
    localStorage.setItem(codingFavoriteMetaKey, JSON.stringify(meta))
  } catch { /* 浏览器禁用存储时忽略 */ }
  ElMessage.success(on ? '已收藏，可在左侧「我的收藏」里查看' : '已取消收藏')
}
function saveDiscussion() { localStorage.setItem(`coding-note-${activeProblem.value.id}`, discussionNote.value) }
function indentCode(event) { const input = event.target; const start = input.selectionStart; const end = input.selectionEnd; code.value = `${code.value.slice(0, start)}  ${code.value.slice(end)}`; requestAnimationFrame(() => { input.selectionStart = input.selectionEnd = start + 2; saveDraft() }) }
function formatCode() { code.value = code.value.split('\n').map(line => line.trimEnd()).join('\n').trim() + '\n'; saveDraft() }
function enterCatalogQuestion(item) {
  const linkedProblem = problems.find(problem => problem.id === item.problemId)
  if (linkedProblem) {
    selectProblem(linkedProblem)
    language.value = item.editorLanguage || 'JavaScript'
    loadStarter()
  } else {
    const editorLanguage = item.editorLanguage || 'JavaScript'
    activeProblem.value = {
      id: item.id,
      title: item.title,
      category: activeType.value.title,
      difficulty: item.level,
      displayId: item.code,
      tags: [activeType.value.title],
      description: item.description || `完成“${item.title}”练习。先明确输入和输出，再处理边界情况，并用自测输入检查结果。`,
      hint: item.hint || '先写清楚输入格式、返回结果和至少一个边界用例。',
      solution: item.solution || '根据题意拆分处理步骤，优先保证边界正确，再分析时间和空间复杂度。',
      timeComplexity: item.timeComplexity || '待分析',
      spaceComplexity: item.spaceComplexity || '待分析',
      samples: item.samples || [],
      shellCases: item.shellCases || [],
      tables: item.tables,
      expected: item.expected,
      language: editorLanguage,
      tests: item.tests || [],
      starter: item.starter || 'function solution(input) {\n  // 在这里编写你的代码\n\n}'
    }
    language.value = editorLanguage
    loadStarter()
  }
  detailTab.value = 'question'
  showCatalog.value = false
}
function executeCode(testCases) {
  resultTab.value = 'test'
  const cases = testCases || judgeCases.value
  const initial = (activeProblem.value.starter || '').trim()
  if (!code.value.trim() || (initial && code.value.trim() === initial)) {
    const blank = { ok: false, label: '还没开始', message: '代码还是初始模板，先把 solution 的返回值写出来，再点自测运行。', tests: [] }
    runResult.value = blank
    return Promise.resolve(blank)
  }
  // ? JavaScript 走后端真实执行：python / sql / shell / java
  if (language.value !== 'JavaScript') return runOnServer(cases)
  if (!cases?.length) { const result = { ok: false, label: '暂无样例', message: '这道题暂未配置内置用例，请在“自测输入”中手动测试。', tests: [] }; runResult.value = result; return Promise.resolve(result) }
  // 支持 async 解法（异步题可以 return Promise），并用稳定序列化比较对象，避免键顺序影响判题
  const workerSource = `self.onmessage = async ({ data }) => {
  const stable = value => {
    if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
    if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + stable(value[key])).join(',') + '}';
    return JSON.stringify(value) ?? 'null';
  };
  const normalize = value => {
    if (value && typeof value === 'object' && 'next' in value) {
      const values = []; const visited = new Set(); let node = value;
      while (node && !visited.has(node)) { visited.add(node); values.push(node.val); node = node.next; }
      return values;
    }
    return value;
  };
  try {
    const factory = new Function(data.code + '\\n; return typeof solution === \"function\" ? solution : null;');
    const solution = factory();
    if (!solution) throw new Error('请实现 solution 函数');
    const tests = [];
    for (const test of data.tests) {
      try {
        const actual = normalize(await solution(...test.args));
        const hasExpected = Object.prototype.hasOwnProperty.call(test, 'expected');
        const expected = hasExpected ? normalize(test.expected) : undefined;
        const ok = !hasExpected || stable(actual) === stable(expected);
        tests.push({ ok, expected: hasExpected ? JSON.stringify(expected) : '?', actual: actual === undefined ? '（没有返回值）' : JSON.stringify(actual) });
      } catch (error) {
        tests.push({ ok: false, expected: JSON.stringify(test.expected), actual: error.name + ': ' + error.message });
      }
    }
    self.postMessage({ ok: tests.every(test => test.ok), tests });
  } catch (error) {
    self.postMessage({ ok: false, error: error.name + ': ' + error.message, tests: [] });
  }
};`
  const workerUrl = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }))
  const worker = new Worker(workerUrl)
  return new Promise(resolve => {
    let finished = false
    const finish = payload => { if (finished) return; finished = true; clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(workerUrl); const list = payload.tests || []; const noReturn = list.length && list.every(test => !test.ok && test.actual === '（没有返回值）'); const message = payload.error || (noReturn ? 'solution 还没有返回任何值，先把结果 return 出来再运行' : payload.ok ? `通过 ${list.length} / ${list.length} 个用例` : `通过 ${list.filter(test => test.ok).length} / ${list.length} 个用例`); const result = { ...payload, label: payload.ok ? '全部通过' : noReturn ? '还没实现' : '未通过', message }; runResult.value = result; resolve(result) }
    const timer = window.setTimeout(() => finish({ ok: false, error: '运行超时，已停止本次执行。', tests: [] }), 2000)
    worker.onmessage = event => finish(event.data)
    worker.onerror = event => finish({ ok: false, error: `代码运行失败：${event.message || '请检查语法。'}`, tests: [] })
    try {
      worker.postMessage({ code: code.value, tests: JSON.parse(JSON.stringify(cases)) })
    } catch (error) {
      finish({ ok: false, error: `无法准备测试数据：${error.message}`, tests: [] })
    }
  })
}
async function runCode() { await executeCode() }
async function runCustomTest() { try { const args = JSON.parse(customInput.value); if (!Array.isArray(args)) throw new Error('请输入 JSON 参数数组'); const result = await executeCode([{ args }]); customResult.value = { ok: result.ok, message: result.ok ? '运行完成' : result.message, output: result.tests?.[0]?.actual }; resultTab.value = 'custom' } catch (error) { customResult.value = { ok: false, message: error.message }; resultTab.value = 'custom' } }
async function submitCode() {
  const problemId = activeProblem.value.id
  const lang = language.value
  if (!canJudge.value || !judgeCases.value.length) return
  const startedAt = performance.now()
  const result = await executeCode()
  // 没真正跑用例（代码还是模板、语言不可用）就不写记录，避免出现“假的提交记
  if (!result?.tests?.length) return
  const passed = result.tests.filter(test => test.ok).length
  const entry = {
    id: `${Date.now()}-${Math.random()}`,
    problemId,
    language: lang,
    passed,
    total: result.tests.length,
    ok: result.ok,
    summary: `${passed} / ${result.tests.length} 个用例通过`,
    ms: Math.round(performance.now() - startedAt),
    time: new Date().toLocaleString('zh-CN', { hour12: false })
  }
  submissions.value.unshift(entry); submissions.value = submissions.value.slice(0, 80); localStorage.setItem('coding-submissions', JSON.stringify(submissions.value))
  if (result.ok) {
    solvedIds.value = new Set([...solvedIds.value, problemId])
    localStorage.setItem('coding-solved', JSON.stringify([...solvedIds.value]))
    ElMessage.success('题目已完成。')
  }
  resultTab.value = 'submissions'
}
watch([activeProblem, language], () => { runResult.value = null; customResult.value = null; const saved = localStorage.getItem(`coding-draft-${activeProblem.value.id}-${language.value}`); if (saved !== null) code.value = saved; discussionNote.value = localStorage.getItem(`coding-note-${activeProblem.value.id}`) || ''; customInput.value = JSON.stringify(activeProblem.value.tests?.[0]?.args || [], null, 2); draftSaved.value = saved !== null })
onMounted(() => {
  // 从「我的收藏」点进来时带 ?problem=id，直接打开那道题
  const wanted = String(route.query.problem || '')
  const target = wanted ? problems.find(problem => problem.id === wanted) : null
  if (target) { showCatalog.value = false; selectProblem(target) }
  loadStarter()
  loadLanguages()
  customInput.value = JSON.stringify(activeProblem.value.tests?.[0]?.args || [], null, 2)
})
</script>

<style scoped>
.coding-page{min-height:calc(100vh - 64px);padding-top:25px;padding-bottom:24px}.coding-heading{display:flex;align-items:end;justify-content:space-between;margin-bottom:20px}.eyebrow{font-size:10px;letter-spacing:.18em;color:#79846f;font-weight:700;margin-bottom:7px}.coding-heading .page-title{font-size:30px;margin-bottom:5px}.coding-heading .page-desc{margin:0;font-size:13px}.heading-stats{display:flex;gap:20px;color:var(--text-hint);font-size:12px;padding-bottom:5px}.heading-stats b{font-size:18px;color:var(--brand-deep);margin-right:3px}.coding-shell{display:grid;grid-template-columns:258px minmax(0,1fr);height:min(760px,calc(100vh - 190px));min-height:570px;background:#fffefb;border:1px solid #dfe3d8;border-radius:15px;overflow:hidden;box-shadow:0 12px 38px #24371f0c}.problem-sidebar{display:flex;flex-direction:column;min-height:0;background:#fafaf5;border-right:1px solid #e6e8df}.side-title{height:49px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:1px solid #e8e9e2}.side-title strong{font-size:13px}.side-title span{font-size:11px;color:#788173}.problem-search{height:35px;margin:12px 12px 8px;display:flex;align-items:center;gap:7px;padding:0 9px;border:1px solid #e4e6dd;background:#fff;border-radius:7px;color:#899183}.problem-search input{width:100%;border:0;outline:0;font-size:12px;background:transparent}.category-list{padding:2px 9px 8px;display:flex;gap:5px;overflow-x:auto}.category-list button{white-space:nowrap;border:1px solid transparent;border-radius:6px;padding:5px 7px;background:transparent;color:#667263;font-size:10px;cursor:pointer}.category-list button span{margin-left:4px;color:#999f93}.category-list button.active{color:#245b46;background:#eaf1e9;border-color:#dae6d9}.problem-list{overflow-y:auto;border-top:1px solid #e8e9e2;padding:6px}.problem-item{width:100%;display:flex;align-items:center;gap:9px;text-align:left;padding:10px 8px;border:0;border-radius:8px;background:transparent;cursor:pointer;color:var(--text-main)}.problem-item:hover{background:#f1f2eb}.problem-item.selected{background:#eaf1e9}.problem-state{flex:none;width:17px;height:17px;border:1px solid #d7ddd0;border-radius:50%;text-align:center;line-height:15px;color:#a0a696;font-size:12px}.problem-state.solved{border-color:#4f8061;background:#4f8061;color:white}.problem-copy{display:grid;gap:4px;min-width:0}.problem-copy strong{font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.problem-copy small{font-size:10px;color:#828b7d}.empty-problems{padding:12px;color:#889080;font-size:12px}.coding-main{display:flex;flex-direction:column;min-width:0;min-height:0}.problem-tabs{height:48px;display:flex;align-items:center;gap:7px;padding:0 15px;border-bottom:1px solid #e6e8df;flex:none}.tab-current{font-size:12px;font-weight:650;margin-right:auto}.problem-count{font-size:10px;color:#828b7d;margin-right:6px}.problem-tabs button{border:1px solid #e1e5db;border-radius:6px;padding:5px 8px;background:#fff;color:#657064;font-size:10px;cursor:pointer}.problem-tabs button:disabled{opacity:.45;cursor:default}.workspace-grid{display:grid;grid-template-columns:minmax(310px,.92fr) minmax(360px,1.08fr);min-height:0;flex:1}.statement-panel{display:flex;flex-direction:column;min-height:0;border-right:1px solid #e6e8df}.statement-scroll{overflow-y:auto;padding:20px 20px 16px;flex:1}.problem-title-row{display:flex;align-items:center;gap:9px}.problem-title-row h2{margin:0;font-size:19px;letter-spacing:-.02em}.difficulty-pill{font-size:10px;padding:3px 7px;border-radius:4px;background:#eaf4eb;color:#47764e}.difficulty-pill.中等{background:#fbf1df;color:#a5732f}.metadata{display:flex;gap:12px;flex-wrap:wrap;margin:11px 0 18px;color:#7a8477;font-size:10px}.statement-content{font-size:12px;line-height:1.85;color:#485548}.statement-content p{margin:0 0 14px}.statement-content h3{font-size:12px;color:#24382c;margin:18px 0 7px}.sample{background:#f6f7f1;border:1px solid #ebede5;border-radius:8px;padding:10px 11px;margin-bottom:8px}.sample>strong{display:block;font-size:10px;margin-bottom:7px;color:#47584a}.sample>div{display:flex;gap:9px;margin-top:5px}.sample>div span,.sample p span{min-width:30px;color:#7c8677;font-size:10px}.sample pre{margin:0;white-space:pre-wrap;word-break:break-word;font:11px/1.6 var(--font-mono);color:#243d2e}.sample p{display:flex;gap:8px;margin:5px 0 0;color:#778173;font-size:10px}.hint-text{color:#64705f!important}.knowledge{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:13px;border-top:1px solid #eceee7}.knowledge span{font-size:10px;color:#7d8679}.knowledge i{font-style:normal;font-size:10px;padding:3px 7px;border-radius:4px;background:#f1f3eb;color:#596854}.result-panel{height:190px;flex:none;border-top:1px solid #e6e8df;display:flex;flex-direction:column}.result-tabs{height:39px;display:flex;align-items:stretch;gap:17px;padding:0 17px;border-bottom:1px solid #eceee7}.result-tabs button{position:relative;border:0;background:transparent;color:#798276;font-size:10px;cursor:pointer}.result-tabs button.active{color:#295c46;font-weight:650}.result-tabs button.active:after{content:'';position:absolute;bottom:-1px;left:0;right:0;height:2px;background:#3d765b}.result-tabs button span{margin-left:3px;color:#90998d}.result-content{overflow-y:auto;flex:1;padding:10px 16px}.result-empty{margin:13px 0;color:#959d91;text-align:center;font-size:11px}.run-result{display:grid;gap:5px;font-size:11px}.run-result.pass strong,.status-pass{color:#438055}.run-result.fail strong,.status-fail{color:#b44e45}.run-result pre{margin:2px 0 0;padding:7px;background:#f3f5ef;border-radius:5px;white-space:pre-wrap;word-break:break-word;font:10px/1.5 var(--font-mono)}.submission-row{display:grid;grid-template-columns:54px 1fr auto;gap:8px;padding:8px 0;border-bottom:1px solid #eff0eb;font-size:10px}.submission-row time{color:#8b9386}.editor-panel{display:flex;flex-direction:column;min-width:0;min-height:0;background:#fff}.editor-toolbar{height:46px;display:flex;align-items:center;gap:15px;padding:0 12px;border-bottom:1px solid #e7e9e1;flex:none}.editor-toolbar label{display:flex;align-items:center;gap:6px;font-size:10px;color:#6f796d}.editor-toolbar select{border:1px solid #e3e6dd;border-radius:5px;padding:5px 20px 5px 7px;background:#fff;color:#344638;font-size:10px}.core-mode{white-space:nowrap}.core-mode input{accent-color:#28624b}.reset-button{margin-left:auto;border:0;background:transparent;color:#7c8578;font-size:10px;cursor:pointer}.editor-meta{height:28px;display:flex;justify-content:space-between;align-items:center;padding:0 12px;background:#fafbf8;border-bottom:1px solid #eef0e9;color:#889184;font-size:9px}.editor-meta span:first-child{color:#5b695c}.editor-meta i{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:6px;background:#78a683}.code-area{display:grid;grid-template-columns:36px 1fr;min-height:0;flex:1;background:#fbfcf9;overflow:hidden}.line-numbers{padding:12px 8px;text-align:right;color:#a8afa4;background:#f5f7f2;border-right:1px solid #ecefe8;white-space:pre;font:11px/1.7 var(--font-mono);user-select:none;overflow:hidden}.code-area textarea{resize:none;width:100%;height:100%;min-height:260px;border:0;outline:none;padding:12px 13px;background:transparent;color:#263b2d;white-space:pre;overflow:auto;tab-size:2;font:11px/1.7 var(--font-mono)}.editor-note{display:flex;justify-content:space-between;gap:8px;padding:7px 12px;color:#828c7f;background:#fafbf8;font-size:9px;border-top:1px solid #eceee7}.editor-actions{display:flex;justify-content:flex-end;gap:8px;padding:10px 12px;border-top:1px solid #e8eae2}.editor-actions button{border-radius:6px;padding:7px 11px;font-size:10px;font-weight:600;cursor:pointer}.secondary-action{border:1px solid #dce2d8;background:#fff;color:#395842}.primary-action{border:1px solid #205b43;background:#205b43;color:white}.editor-actions button:hover{filter:brightness(.96)}
@media(max-width:1050px){.workspace-grid{grid-template-columns:minmax(280px,.8fr) minmax(330px,1.2fr)}.coding-shell{grid-template-columns:225px minmax(0,1fr)}}
@media(max-width:760px){.coding-page{padding:18px 12px}.coding-heading{align-items:flex-start}.heading-stats{display:none}.coding-shell{height:auto;min-height:calc(100vh - 150px);grid-template-columns:1fr}.problem-sidebar{max-height:220px;border-right:0;border-bottom:1px solid #e6e8df}.category-list{flex-wrap:wrap}.problem-list{display:flex;overflow-x:auto;overflow-y:hidden;gap:3px}.problem-item{width:auto;min-width:145px}.coding-main{min-height:690px}.workspace-grid{grid-template-columns:1fr}.statement-panel{border-right:0}.statement-scroll{max-height:370px}.editor-panel{min-height:480px;border-top:1px solid #e6e8df}.result-panel{height:155px}.problem-tabs{padding:0 9px}.problem-count{display:none}}
</style>

<style scoped>
.coding-app{height:calc(100dvh - 64px);min-height:560px;background:#f3f4f5}
.coding-shell{position:relative;display:block;height:100%;min-height:560px;background:#fff;overflow:hidden}
.problem-sidebar{display:none}
.coding-main{position:relative;display:grid;grid-template-rows:48px minmax(0,1fr) 150px 0;min-width:0;height:100%;overflow:hidden}
.problem-tabs{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;height:48px;padding:0 18px;border-bottom:1px solid #e8e9eb}
.problem-tabs button{height:34px;padding:0 14px;border:1px solid #d9dde2;border-radius:4px;background:#fff;color:#4c5866;font-size:12px;cursor:pointer}
.problem-tabs button:hover:not(:disabled){background:#f7f9fb}
.problem-tabs button:disabled{opacity:.45;cursor:default}
.question-list-toggle{justify-self:start;display:flex;align-items:center;gap:7px}
.next-question{grid-column:2;display:flex;align-items:center;gap:7px;min-width:104px;justify-content:center}
.next-question span{font-size:17px}
.catalog-return{justify-self:end}
.question-list-popover{position:absolute;z-index:10;top:44px;left:16px;width:min(340px,calc(100vw - 32px));max-height:min(72vh,620px);padding:10px;background:#fff;border:1px solid #e1e4e8;border-radius:6px;box-shadow:0 12px 32px #17212c24;display:flex;flex-direction:column}
.question-list-popover .problem-list-heading{padding:5px 4px 10px;border:0}.question-list-popover .problem-search{margin:0 0 8px}.question-list-popover .category-list{flex-wrap:wrap;max-height:72px;overflow:auto}.popover-problems{overflow:auto;border-top:1px solid #eceef0;padding-top:5px}.question-list-popover .problem-item{min-height:42px}.question-list-popover .problem-item.selected{background:#eff8f4;box-shadow:inset 2px 0 #28c59a}
.workspace-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);min-height:0;overflow:hidden;border-top:0}
.statement-panel{min-width:0;border-right:1px solid #e1e3e6}
.problem-title-row{height:62px;flex:none;padding:0 19px;border-bottom:1px solid #edf0f2}.problem-title-row h1{font-size:20px;color:#202b36}
.detail-tabs{height:45px;gap:0;padding:0 19px;background:#f7f8f9;border-bottom:1px solid #eceef0}
.detail-tabs button{min-width:92px;padding:0 14px;font-size:12px}.detail-tabs button.active{color:#20bd94}.detail-tabs button.active:after{height:100%;bottom:0;z-index:0;background:#2dc99c;border-radius:4px;opacity:.12}.detail-tabs button.active{z-index:1}
.statement-scroll{padding:17px 20px 24px;background:#fff}
.metadata{gap:14px;margin:12px 0 20px;font-size:12px}.difficulty-pill{color:#21b993!important;background:transparent!important;padding:0!important}
.knowledge{margin-bottom:17px;padding-bottom:13px}.statement-content{font-size:14px;line-height:1.8;color:#394653}.statement-content h2{margin:20px 0 8px;font-size:16px;color:#252f3a}.statement-content h2:first-child{margin-top:0}.statement-content p{margin-bottom:15px;color:#465361}
.sample{padding:12px 14px;margin-bottom:12px;border:0;border-radius:5px;background:#f5f6f7}.sample>strong{font-size:12px}.sample>div{align-items:flex-start;margin-top:9px}.sample>div span{min-width:35px;font-size:12px}.sample pre{font-size:12px;color:#526274}.sample p{font-size:12px;line-height:1.7}
.editor-panel{display:grid;grid-template-rows:50px 38px minmax(0,1fr) 26px;min-width:0;min-height:0;background:#1e1e1e}
.editor-toolbar{height:50px;padding:0 14px;background:#fff;border-bottom:1px solid #e8e9eb}.editor-file{display:none}.editor-tools{margin-left:auto}.editor-tools button{padding:6px 8px;border:1px solid #e1e4e6;border-radius:4px;background:#fff;color:#596675}
.editor-language{height:38px;padding:0 14px;background:#f8f9fa;border-bottom:1px solid #e5e7e9}.editor-language label{font-size:12px;color:#546171}.editor-language select{min-width:120px;padding:7px 26px 7px 10px;font-size:13px}.editor-language button{display:none}
.code-area{grid-template-columns:42px minmax(0,1fr);background:#1e1e1e}.line-numbers{padding-top:10px;color:#a0a8b1;background:#1e1e1e;border-right:1px solid #36383b;font-size:12px;line-height:1.8}.code-area textarea{padding:10px 12px;background:#1e1e1e;color:#d4d4d4;caret-color:#55d5ae;font-size:13px;line-height:1.8;tab-size:4}.editor-note{background:#1e1e1e;color:#9aa2ac;padding:0 12px}.editor-note span{color:#9aa2ac}
.result-panel{height:auto;min-height:0;background:#fff;border-top:1px solid #dfe2e5}.console-heading{height:48px;flex:none;border-bottom:1px solid #e9ebed}.result-tabs{height:48px;gap:3px;padding:0 12px}.result-tabs button{padding:0 10px;font-size:12px}.result-tabs button.active{color:#1dbb92}.result-tabs button.active:after{background:#31c99d}.console-actions{display:flex;align-items:center;gap:8px;padding-right:12px}.console-actions .secondary-action,.console-actions .primary-action{height:32px;padding:0 12px;border-radius:4px;font-size:12px}.console-actions .secondary-action{border-color:#e4e7e9;color:#546171}.console-actions .primary-action{background:#2ac99b;border-color:#2ac99b;color:#fff}.console-actions .primary-action:disabled{background:#d7dedb;border-color:#d7dedb}.collapse-console{margin:0 0 0 2px;font-size:17px}
.result-content{overflow:auto;padding:8px 15px}.test-toolbar,.result-empty,.result-summary{font-size:11px}
.workspace-footer{display:none}
@media(max-width:760px){.coding-app{height:auto;min-height:calc(100dvh - 60px)}.coding-shell{height:auto;min-height:calc(100dvh - 60px)}.coding-main{height:auto;min-height:1050px;grid-template-rows:48px minmax(0,1fr) 170px 0}.problem-tabs{padding:0 9px}.problem-tabs button{padding:0 8px;font-size:10px}.next-question{min-width:78px}.workspace-grid{grid-template-columns:1fr;grid-template-rows:minmax(430px,.9fr) minmax(460px,1.1fr);overflow:auto}.statement-panel{border-right:0;border-bottom:1px solid #e3e5e7}.problem-title-row{height:56px;padding:0 12px}.problem-title-row h1{font-size:17px}.detail-tabs{padding:0 8px}.detail-tabs button{min-width:70px;padding:0 8px;font-size:11px}.statement-scroll{padding:14px 13px}.editor-panel{min-height:450px}.console-heading{height:auto;min-height:48px;flex-wrap:wrap}.result-tabs{gap:0;padding:0 4px}.result-tabs button{padding:0 7px;font-size:10px}.console-actions{gap:4px;padding-right:5px}.console-actions .secondary-action,.console-actions .primary-action{height:29px;padding:0 7px;font-size:10px}.question-list-popover{left:8px;top:46px}}
</style>

<style scoped>
.coding-library{height:100%;min-height:0;overflow-y:auto;background:transparent;color:var(--text-main)}.coding-type-tabs{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:8px;overflow-x:auto;width:min(100%,var(--page-max));margin:0 auto;padding:14px clamp(22px,3.2vw,48px) 0;background:transparent;scrollbar-width:thin}.coding-type-tabs button{position:relative;flex:none;padding:9px 14px;border:1px solid transparent;border-radius:4px;background:#f7f7f7;color:#666;font-size:12px;white-space:nowrap;cursor:pointer;transition:background .18s ease,color .18s ease,transform .18s ease}.coding-type-tabs button:hover{transform:translateY(-1px);background:var(--brand-soft);color:var(--brand-deep)}.coding-type-tabs button.active{background:var(--brand-soft);color:var(--brand-deep);font-weight:650;box-shadow:inset 0 -2px var(--brand)}.new-badge{position:absolute;top:-9px;right:5px;padding:2px 5px;border-radius:4px;background:var(--brand);color:#fff;font-size:8px;font-weight:750;letter-spacing:.04em}.library-content{width:min(100%,var(--page-max));padding:16px clamp(22px,3.2vw,48px) 56px;margin:0 auto}.library-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding:0 0 17px;margin-bottom:16px;border-bottom:1px solid #eee}.library-kicker{color:#899089;font-size:10px;letter-spacing:.08em}.library-heading h1{margin:7px 0 0;color:#303630;font-size:24px;font-weight:650;letter-spacing:-.025em}.library-heading p{max-width:760px;margin:0;color:#697569;font-size:12px;line-height:1.8}.library-total{display:grid;flex:none;justify-items:end;gap:1px;padding-bottom:3px}.library-total strong{color:var(--brand);font-size:25px;font-weight:650}.library-total span{color:#829082;font-size:10px}.library-toolbar{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:0 0 13px;padding:0 2px;color:#607060;font-size:11px}.library-toolbar>span{font-weight:650}.library-toolbar label{display:flex;align-items:center;gap:8px;color:#899286;font-size:10px}.library-toolbar input{width:190px;height:32px;padding:0 10px;border:1px solid #e1e6dd;border-radius:5px;background:#fff;font-size:11px;outline:none}.library-toolbar input:focus{border-color:#eaa073;box-shadow:0 0 0 3px #ed8b4b15}.chapter-section{margin-top:25px}.chapter-section h2{display:flex;align-items:center;gap:14px;margin:0 0 12px;color:#333;font-size:17px;font-weight:650;letter-spacing:-.015em}.chapter-number{display:inline-grid;place-items:center;min-width:54px;height:32px;padding:0 11px;border-radius:8px;background:var(--brand);color:#fff;font-size:15px;font-weight:600}.chapter-intro{margin-bottom:14px;padding:13px 16px;border:0;border-radius:10px;background:var(--surface-muted);color:#596559}.chapter-intro p{margin:0;font-size:13px;line-height:1.7}.chapter-intro>span{display:block;margin-top:5px;color:#36b99a;font-size:12px}.chapter-table{overflow:hidden;border:1px solid #eee;border-radius:10px;background:#fff}.chapter-table-head{display:flex;align-items:center;justify-content:space-between;min-height:39px;padding:0 15px;background:#f7f7f7;color:#59665a;font-size:12px}.chapter-table-head span:last-child{color:#aaa;font-size:10px}.chapter-column-head{display:grid;grid-template-columns:138px minmax(150px,1fr) 105px 105px 94px;gap:12px;align-items:center;min-height:31px;padding:0 15px;border-top:1px solid #f0f0f0;background:#fff;color:#aaa;font-size:10px}.chapter-row{display:grid;width:100%;grid-template-columns:138px minmax(150px,1fr) 105px 105px 94px;align-items:center;gap:12px;min-height:49px;padding:0 15px;border:0;border-top:1px solid #f3f3f3;background:#fff;color:#334638;text-align:left;cursor:pointer;transition:background .16s ease}.chapter-row:hover{background:#fffaf6}.chapter-row-id{display:flex;align-items:center;gap:10px;color:#526354;font-family:var(--font-mono);font-size:11px}.row-marker{display:grid;place-items:center;width:18px;height:18px;border:1px solid #ddd;border-radius:4px;color:#999;font-size:8px}.chapter-row strong{overflow:hidden;color:#293d30;font-size:13px;font-weight:500;text-overflow:ellipsis;white-space:nowrap}.row-level,.row-kind{color:#879185;font-size:11px}.row-open{display:flex;align-items:center;justify-content:flex-end;gap:8px;color:var(--brand);font-size:10px;opacity:0;transition:opacity .15s ease}.chapter-row:hover .row-open,.chapter-row:focus-visible .row-open{opacity:1}.row-open b{font-size:15px;font-weight:400}.catalog-empty{padding:45px 0;color:#8a9488;text-align:center;font-size:12px}.back-to-library{border:0;background:transparent;color:#3a7958;font-size:10px;white-space:nowrap;cursor:pointer}.back-to-library:hover{color:#21543b}
@media(max-width:760px){.coding-library{height:auto;min-height:calc(100dvh - 60px)}.coding-type-tabs{padding:11px 12px;gap:6px}.coding-type-tabs button{padding:8px 10px;font-size:11px}.library-content{padding:18px 12px 36px}.library-heading{align-items:flex-start;padding:0 0 13px}.library-total{padding-top:3px}.library-toolbar{align-items:flex-start;flex-direction:column}.library-toolbar label{width:100%}.library-toolbar input{flex:1}.chapter-section{margin-top:21px}.chapter-column-head,.chapter-row{grid-template-columns:68px minmax(105px,1fr) 48px 60px 0;gap:6px;padding:0 9px}.chapter-column-head{font-size:8px}.chapter-row{min-height:46px}.row-kind{display:block;overflow:hidden;font-size:9px;text-overflow:ellipsis;white-space:nowrap}.row-level{text-align:right;font-size:9px}.row-open{display:none}.chapter-row strong{font-size:11px}.chapter-intro{padding:11px 12px}.chapter-section h2{font-size:14px}.chapter-number{min-width:46px;height:29px}.chapter-column-head span:last-child,.chapter-row .row-open{display:none}}
</style>

<style scoped>
.editor-panel{background:#f8f9fb}
.code-area,.code-area textarea{background:#fbfcfd;color:#26384a}
.line-numbers{background:#f1f3f6;color:#8995a3;border-right-color:#e2e6eb}
.code-area textarea{caret-color:#1bb68b}
.editor-note{background:#f1f3f6;color:#758292;border-top:1px solid #e5e8ec}
.editor-note span{color:#758292}
.sql-table-block{margin:12px 0 4px}.statement-content .sql-table-block h3{margin:0 0 7px;font-size:12px;font-weight:500;color:#48586a}.sql-table-scroll{max-width:100%;overflow-x:auto}.sql-data-table{border-collapse:collapse;min-width:max-content;font-size:12px;color:#536276}.sql-data-table th,.sql-data-table td{min-width:76px;padding:7px 10px;border:1px solid #dce1e6;text-align:center;white-space:nowrap}.sql-data-table th{background:#f5f7f8;color:#647184;font-weight:500}.sql-data-table tbody tr:nth-child(even){background:#f7f8f9}.expected-intro{margin:13px 0 8px!important;color:#647184!important}.expected-table{margin-bottom:16px}
</style>



<style scoped>
.coding-app{height:calc(100dvh - 64px);min-height:580px;background:#f6f7f4;color:#26372d}.coding-shell{height:100%;min-height:580px;grid-template-columns:252px minmax(0,1fr);border:0;border-radius:0;box-shadow:none;background:#fff;overflow:hidden}.problem-sidebar{background:#fbfcfa;border-right:1px solid #e5e8e3}.side-title{height:50px;padding:0 17px}.side-title strong{font-size:13px;font-weight:650}.set-switch{display:flex;justify-content:space-between;align-items:center;margin:12px 12px 3px;padding:10px 11px;border:1px solid #e5e8e3;border-radius:7px;background:#fff;color:#34483a;text-align:left;font-size:11px;font-weight:600;cursor:pointer}.set-switch span{font-size:13px;color:#788379}.problem-search{margin:9px 12px 7px;height:34px}.category-list{padding:2px 10px 9px;gap:4px}.category-list button{padding:5px 6px;font-size:10px}.problem-list-heading{display:flex;justify-content:space-between;padding:9px 14px;border-top:1px solid #e9ece7;color:#667368;font-size:10px}.problem-list-heading span:last-child{color:#89928a}.problem-list{padding:4px 7px}.problem-item{gap:8px;padding:9px 8px;border-radius:6px}.problem-item.selected{background:#eaf2ec;box-shadow:inset 2px 0 #347557}.problem-state{width:16px;height:16px;line-height:14px;font-size:10px}.problem-copy strong{font-size:11px}.problem-copy small{font-size:9px}.coding-main{display:grid;grid-template-rows:48px minmax(0,1fr) 188px 52px;background:#fff;overflow:hidden}.problem-tabs{height:48px;padding:0 17px;justify-content:space-between;background:#fff;z-index:1}.breadcrumbs{display:flex;align-items:center;gap:9px;min-width:0;color:#707a72;font-size:11px}.breadcrumbs b{font-weight:400;color:#bdc2bb}.breadcrumbs strong{color:#354b3a;font-weight:600}.breadcrumbs span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.question-switch{display:flex;align-items:center;gap:6px;color:#7c867d;font-size:10px;white-space:nowrap}.question-switch button{width:25px;height:25px;border:1px solid #e3e7e2;border-radius:5px;background:#fff;color:#59685c;font-size:18px;line-height:18px;cursor:pointer}.question-switch button:disabled{opacity:.4;cursor:default}.workspace-grid{grid-template-columns:minmax(330px,.84fr) minmax(400px,1.16fr);overflow:hidden;border-top:1px solid #e7eae5;min-height:0}.statement-panel{border-right:1px solid #e5e8e3}.detail-tabs{height:45px;display:flex;align-items:stretch;gap:23px;padding:0 19px;border-bottom:1px solid #ecefea;flex:none}.detail-tabs button{position:relative;padding:0;border:0;background:transparent;color:#738076;font-size:11px;white-space:nowrap;cursor:pointer}.detail-tabs button.active{color:#275d45;font-weight:650}.detail-tabs button.active:after{position:absolute;bottom:-1px;left:0;right:0;height:2px;background:#357657;content:''}.statement-scroll{padding:18px 20px;flex:1}.problem-title-row{align-items:center;gap:9px}.problem-id{font-size:10px;color:#859087}.problem-title-row h1{min-width:0;margin:0;flex:1;font-size:17px;letter-spacing:-.02em;line-height:1.35}.icon-action{flex:none;padding:5px 7px;border:1px solid #e3e8e1;border-radius:5px;background:#fff;color:#748176;font-size:10px;cursor:pointer}.icon-action[aria-pressed=true]{border-color:#e9dcae;background:#fff9e9;color:#9c7520}.metadata{align-items:center;gap:13px;margin:13px 0 14px;font-size:10px}.metadata span:not(.difficulty-pill){display:flex;align-items:center;gap:4px}.difficulty-pill{font-size:10px}.knowledge{padding:0 0 13px;border-top:0;border-bottom:1px solid #ecefea}.knowledge span{font-size:10px}.knowledge i{font-size:9px;padding:3px 6px;border:1px solid #edf0eb;background:#f7f8f6}.statement-content{margin-top:17px;font-size:12px;line-height:1.85}.statement-content h2{margin:19px 0 8px;color:#33453a;font-size:12px;font-weight:650}.statement-content h2:first-child{margin-top:0}.statement-content p{margin:0 0 11px;color:#505e53}.sample{padding:10px 11px;background:#f8f9f7;border-color:#ebeeea;border-radius:5px}.sample>strong{font-size:10px}.sample>div span{font-size:10px}.sample pre{font-size:10px}.sample p{font-size:10px}.secondary-detail{padding:6px 1px;color:#526056;font-size:12px;line-height:1.8}.section-eyebrow{color:#7b897c;font-size:10px;letter-spacing:.04em}.secondary-detail h2{margin:12px 0;font-size:17px;color:#2c4133}.secondary-detail p{max-width:580px}.complexity{display:flex;gap:10px;margin-top:22px}.complexity span,.personal-rank{padding:11px 12px;border:1px solid #e8ece7;border-radius:6px;background:#fafbf9;color:#768077;font-size:10px}.complexity b{display:block;margin-top:3px;color:#364b3b;font-family:var(--font-mono);font-size:11px}.discussion-input{display:block;width:100%;height:150px;margin-top:17px;padding:10px;border:1px solid #e3e8e2;border-radius:6px;resize:vertical;font-size:11px;line-height:1.7}.saved-note{display:block;margin-top:7px;color:#88938a;font-size:10px}.personal-rank{display:flex;justify-content:space-between;max-width:350px;margin-top:18px}.secondary-detail ul{padding-left:20px}.secondary-detail li{margin:9px 0}.editor-panel{background:#fff}.editor-toolbar{height:43px;justify-content:space-between;padding:0 13px;background:#fff}.editor-file,.editor-tools{display:flex;align-items:center;gap:9px}.editor-file strong{font-size:11px;font-weight:600}.file-mark{display:grid;place-items:center;width:19px;height:19px;border-radius:4px;background:#eef3ec;color:#386249;font-size:8px;font-weight:700}.draft-status{padding-left:8px;border-left:1px solid #e5e8e2;color:#89938a;font-size:9px}.editor-tools button,.editor-language button{border:0;background:transparent;color:#778279;font-size:10px;cursor:pointer}.core-mode{display:flex;align-items:center;gap:5px;font-size:10px;color:#69776d}.core-mode input{accent-color:#28624b}.editor-language{display:flex;align-items:center;justify-content:space-between;height:37px;padding:0 13px;border-top:1px solid #f0f2ef;border-bottom:1px solid #e9ece8;background:#fbfcfa}.editor-language label{display:flex;align-items:center;gap:7px;color:#828b83;font-size:9px}.editor-language select{padding:4px 20px 4px 7px;border:1px solid #dfe5dd;border-radius:4px;background:#fff;color:#394c3e;font-size:10px}.code-area{grid-template-columns:42px 1fr;background:#fff;min-height:0}.line-numbers{padding:14px 10px;color:#abb3ab;background:#fbfcfa;border-right:1px solid #f0f2ef;font-size:10px;line-height:1.75}.code-area textarea{padding:14px 13px;min-height:0;font-size:11px;line-height:1.75;color:#2e4134;caret-color:#347658}.editor-note{height:27px;align-items:center;padding:0 13px;border:0;background:#fbfcfa;font-size:9px}.result-panel{height:auto;min-height:0;border-top:1px solid #dfe4de;background:#fcfdfb}.console-heading{height:39px;display:flex;align-items:stretch;justify-content:space-between;border-bottom:1px solid #eaede9}.result-tabs{height:39px;gap:21px;padding:0 17px;border:0}.result-tabs button{font-size:10px}.collapse-console{margin-right:14px;border:0;background:transparent;color:#879087;font-size:9px;cursor:pointer}.result-content{padding:8px 16px}.test-toolbar{display:flex;justify-content:space-between;align-items:center;color:#7c877e;font-size:9px}.result-summary{margin:7px 0;color:#748076;font-size:10px}.test-row{display:grid;grid-template-columns:75px 58px 1fr;align-items:center;gap:10px;padding:6px 1px;border-bottom:1px solid #eef0ed;font-size:10px}.test-row b{font-weight:600}.test-row code{overflow:hidden;color:#7b857d;text-overflow:ellipsis;white-space:nowrap;font:9px var(--font-mono)}.custom-tests{display:grid;grid-template-columns:1fr auto;gap:7px 10px;align-items:center}.custom-tests label{grid-column:1/-1;color:#7b867d;font-size:10px}.custom-tests textarea{min-height:65px;padding:8px;border:1px solid #e4e8e3;border-radius:5px;resize:vertical;font:10px/1.5 var(--font-mono)}.custom-tests button{padding:7px 10px;border:1px solid #dce4dc;border-radius:5px;background:#fff;color:#41614b;font-size:10px;cursor:pointer}.custom-tests p{grid-column:1/-1;margin:0;font-size:10px}.custom-tests code{display:block;margin-top:4px;color:#57685b;font-family:var(--font-mono)}.submission-list{max-height:140px}.submission-row{grid-template-columns:60px 1fr auto;font-size:10px}.debugger-panel{display:flex;align-items:center;gap:9px;color:#7b867c;font-size:10px}.debugger-panel p{margin:5px 0}.debugger-indicator{width:7px;height:7px;border-radius:50%;background:#8f9a90}.workspace-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 15px;border-top:1px solid #e7eae5;background:#fff}.workspace-footer>span{color:#929a92;font-size:9px}.workspace-footer>div{display:flex;gap:7px}.workspace-footer button{padding:7px 11px;border-radius:5px;font-size:10px;font-weight:600;cursor:pointer}.secondary-action{border:1px solid #dce4dc;background:#fff;color:#3f624b}.primary-action{border:1px solid #286448;background:#286448;color:#fff}.workspace-footer button:hover{filter:brightness(.96)}
@media(max-width:1050px){.coding-shell{grid-template-columns:220px minmax(0,1fr)}.workspace-grid{grid-template-columns:minmax(290px,.86fr) minmax(340px,1.14fr)}.detail-tabs{gap:15px;padding:0 13px}.statement-scroll{padding:16px 14px}}
@media(max-width:760px){.coding-app{height:auto;min-height:calc(100dvh - 60px)}.coding-shell{height:auto;min-height:calc(100dvh - 60px);grid-template-columns:1fr}.problem-sidebar{max-height:250px;border:0;border-bottom:1px solid #e5e8e3}.problem-list{display:flex;overflow-x:auto;overflow-y:hidden;gap:3px}.problem-item{width:auto;min-width:155px}.coding-main{min-height:980px;grid-template-rows:46px minmax(0,1fr) 200px 50px}.workspace-grid{grid-template-columns:1fr;grid-template-rows:minmax(360px,.9fr) minmax(440px,1.1fr);overflow:auto}.statement-panel{border-right:0;border-bottom:1px solid #e5e8e3}.statement-scroll{max-height:none}.editor-panel{min-height:430px}.problem-tabs{padding:0 10px}.detail-tabs{gap:18px}.workspace-footer{padding:0 9px}.workspace-footer>span{max-width:38%;line-height:1.35}.result-panel{height:auto}.coding-app{min-height:0}}
</style>

<style scoped>
.editor-panel{background:#f8f9fb}
.code-area,.code-area textarea{background:#fbfcfd;color:#26384a}
.line-numbers{background:#f1f3f6;color:#8995a3;border-right-color:#e2e6eb}
.code-area textarea{caret-color:#1bb68b}
.editor-note{background:#f1f3f6;color:#758292;border-top:1px solid #e5e8ec}
.editor-note span{color:#758292}
</style>

<style scoped>
.fav-switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 12px 3px;
  padding: 8px 11px;
  border: 1px solid #e5e8e3;
  border-radius: 7px;
  background: #fff;
  color: #5c6a5f;
  text-align: left;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.fav-switch:hover {
  border-color: #cfe0d3;
  color: #2f6047;
}
.fav-switch.active {
  border-color: #e9dcae;
  background: #fff9e9;
  color: #9c7520;
}
</style>

<style scoped>
.sample-empty {
  margin: 0 0 14px;
  padding: 10px 12px;
  border: 1px dashed #e2e6dd;
  border-radius: 6px;
  background: #fafbf7;
  color: #7c877e;
  font-size: 11px;
  line-height: 1.7;
}
</style>

<style scoped>
.lang-status {
  margin-left: 2px;
  padding: 2px 7px;
  border-radius: 999px;
  background: #eaf4eb;
  color: #43744f;
  font-size: 9px;
  font-weight: 600;
}
.lang-status.off {
  background: #fbf1df;
  color: #a5732f;
}
</style>

<style scoped>
.test-row code.actual-preview {
  color: #6d7a70;
  white-space: pre-wrap;
  max-height: 72px;
  overflow: auto;
}
</style>

<style scoped>
.submission-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 0 8px;
  color: #8b948a;
  font-size: 10px;
}
.submission-head button {
  border: 0;
  background: transparent;
  color: #9a7b52;
  font-size: 10px;
  cursor: pointer;
}
.submission-head button:hover {
  color: #c0603f;
}
.submission-row em {
  color: #8b948a;
  font-style: normal;
}

/* ========== 题库首页（学习路径视图） ========== */
.coding-type-tabs {
  gap: 6px;
  background: var(--page-bg);
  padding-bottom: 12px;
}
.coding-type-tabs button {
  padding: 8px 15px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: #fff;
  color: var(--text-sub);
  font-size: 12.5px;
  font-weight: 500;
}
.coding-type-tabs button:hover {
  transform: none;
  border-color: var(--line-strong);
  background: #fff;
  color: var(--text-main);
}
.coding-type-tabs button.active {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
  font-weight: 500;
  box-shadow: none;
}
.new-badge {
  top: -8px;
  right: 6px;
  border-radius: 999px;
  background: #f2a86b;
  color: #1d2b20;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.lib-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  padding: 26px 30px;
  border-radius: var(--radius-lg);
  background: #14352a;
  color: #eef4ee;
}
.lib-hero-copy {
  min-width: 0;
}
.lib-hero .library-kicker {
  color: #9fbfa9;
  font-size: 10px;
  letter-spacing: 0.16em;
}
.lib-hero h1 {
  margin: 8px 0 10px;
  color: #f4f8f2;
  font-size: clamp(26px, 2.6vw, 34px);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.15;
}
.lib-hero-intro {
  max-width: 58ch;
  margin: 0;
  color: #b9cdbf;
  font-size: 13px;
  line-height: 1.85;
}
.lib-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}
.lib-cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  border: 0;
  border-radius: 999px;
  background: #f2a86b;
  color: #1d2b20;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.18s ease;
}
.lib-cta:hover {
  background: #f6b884;
}
.lib-cta b {
  font-weight: 400;
  opacity: 0.65;
}
.lib-ghost {
  padding: 10px 16px;
  border: 1px solid rgba(233, 240, 230, 0.3);
  border-radius: 999px;
  background: transparent;
  color: #dfe9e1;
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.18s ease, background 0.18s ease;
}
.lib-ghost:hover {
  border-color: rgba(233, 240, 230, 0.6);
  background: rgba(255, 255, 255, 0.07);
}
.lib-hero-side {
  display: flex;
  flex: none;
  align-items: center;
  gap: 24px;
}
.lib-ring {
  display: grid;
  place-items: center;
  width: 104px;
  height: 104px;
  border-radius: 50%;
  background: conic-gradient(#f2a86b var(--p, 0%), rgba(255, 255, 255, 0.14) 0);
}
.lib-ring-inner {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 1px;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: #14352a;
}
.lib-ring-inner strong {
  color: #f4f8f2;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1;
}
.lib-ring-inner i {
  margin-left: 1px;
  font-size: 12px;
  font-style: normal;
  color: #cfe0d3;
}
.lib-ring-inner span {
  margin-top: 3px;
  color: #9fbfa9;
  font-size: 10px;
  letter-spacing: 0.08em;
}
.lib-kpis {
  display: grid;
  grid-auto-flow: column;
  gap: 26px;
  margin: 0;
}
.lib-kpis dt {
  color: #9fbfa9;
  font-size: 11px;
  letter-spacing: 0.06em;
}
.lib-kpis dd {
  margin: 4px 0 0;
  color: #f4f8f2;
  font-size: 26px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  line-height: 1;
}

.lib-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 22px 0 14px;
}
.lib-toolbar-text {
  color: var(--text-hint);
  font-size: 12px;
}
.lib-search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 13px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: #fff;
  color: var(--text-hint);
  transition: border-color 0.18s ease;
}
.lib-search:focus-within {
  border-color: var(--line-strong);
}
.lib-search input {
  width: 190px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text-main);
  font-size: 12.5px;
}

.lib-chapters {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 460px), 1fr));
  gap: 14px;
  align-items: start;
}
.chapter-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 18px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: #fff;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.chapter-card:hover {
  border-color: var(--line-strong);
  box-shadow: var(--shadow-1);
}
.chapter-card-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.chapter-card-index {
  flex: none;
  padding: 3px 7px;
  border-radius: 6px;
  background: var(--brand-soft);
  color: var(--brand);
  font-family: var(--font-mono);
  font-size: 11.5px;
  line-height: 1.25;
}
.chapter-card-title {
  min-width: 0;
  flex: 1;
}
.chapter-card-title h2 {
  margin: 0;
  color: var(--text-main);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.chapter-card-title p {
  margin: 4px 0 0;
  color: var(--text-hint);
  font-size: 12px;
  line-height: 1.7;
}
.chapter-card-count {
  flex: none;
  padding: 2px 8px;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--text-hint);
  font-size: 11px;
  white-space: nowrap;
}
.chapter-card-progress {
  display: flex;
  align-items: center;
  gap: 10px;
}
.chapter-bar {
  position: relative;
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: var(--surface-muted);
  overflow: hidden;
}
.chapter-bar i {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 999px;
  background: var(--brand);
  transition: width 0.3s ease;
}
.chapter-card-progress small {
  color: var(--text-hint);
  font-size: 11px;
  white-space: nowrap;
}
.chapter-card-list {
  display: grid;
  gap: 6px;
}
.problem-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: var(--surface-muted);
  text-align: left;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s ease;
}
.problem-chip.next {
  border-color: var(--brand);
  background: #fff;
}
.problem-chip.next .chip-state {
  border-color: var(--brand);
  box-shadow: inset 0 0 0 3px #fff;
  background: var(--brand-soft);
}
.problem-chip:hover {
  background: #fff;
  border-color: var(--line-strong);
  transform: translateX(2px);
}
.chip-state {
  display: grid;
  place-items: center;
  flex: none;
  width: 16px;
  height: 16px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  color: transparent;
  font-size: 10px;
  line-height: 1;
}
.problem-chip.done .chip-state {
  border-color: var(--brand);
  background: var(--brand);
  color: #fff;
}
.chip-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.chip-main strong {
  overflow: hidden;
  color: var(--text-main);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.chip-main small {
  color: var(--text-hint);
  font-family: var(--font-mono);
  font-size: 10.5px;
}
.chip-level {
  flex: none;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--brand-soft);
  color: var(--brand-deep);
  font-size: 10.5px;
}
.chip-level[data-level='进阶'] {
  background: #fdf1e3;
  color: #8a5a22;
}
.chip-go {
  flex: none;
  color: var(--text-hint);
  font-size: 14px;
  line-height: 1;
}
.problem-chip:hover .chip-go {
  color: var(--brand);
}

@media (max-width: 900px) {
  .lib-hero {
    flex-direction: column;
    align-items: flex-start;
    gap: 22px;
    padding: 22px;
  }
  .lib-hero-side {
    width: 100%;
    justify-content: space-between;
  }
}

/* ---- 等级徽章 ---- */
.lib-kicker-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.lib-level {
  padding: 2px 8px;
  border: 1px solid rgba(226, 236, 224, 0.26);
  border-radius: 999px;
  color: #cfe0d2;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.06em;
}

/* ---- 闯关路线 ---- */
.quest-map {
  margin-top: 24px;
}
.quest-map-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 14px;
}
.quest-map-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--text-main);
}
.quest-map-count {
  color: var(--text-hint);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
}
.quest-list {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.quest-stage {
  position: relative;
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  column-gap: 16px;
}
.quest-node {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin: 10px 0 0 4px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  background: #fff;
  color: var(--text-hint);
  font-family: var(--font-mono);
  font-size: 11px;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}
.quest-stage.current .quest-node {
  border-color: var(--brand);
  background: var(--brand);
  color: #fff;
  box-shadow: 0 0 0 4px rgba(30, 89, 69, 0.1);
}
.quest-stage.cleared .quest-node {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand-deep);
  font-size: 13px;
}
.quest-rail {
  position: absolute;
  top: 46px;
  bottom: -12px;
  left: 19px;
  width: 1px;
  background: var(--line);
}
.quest-stage:last-child .quest-rail {
  display: none;
}
.quest-card {
  display: grid;
  grid-template-columns: minmax(190px, 0.8fr) minmax(0, 1.9fr);
  align-items: start;
  gap: 24px;
  padding: 16px 20px 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: #fff;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.quest-stage.current .quest-card {
  border-color: var(--line-strong);
  box-shadow: var(--shadow-1);
}
.quest-info-top {
  display: flex;
  align-items: center;
  gap: 10px;
}
.quest-info h2 {
  margin: 7px 0 0;
  color: var(--text-main);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.quest-info p {
  max-width: 46ch;
  margin: 5px 0 0;
  color: var(--text-hint);
  font-size: 12px;
  line-height: 1.7;
}
.quest-stage-label {
  color: var(--text-hint);
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.16em;
}
.quest-stage-state {
  flex: none;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--surface-muted);
  color: var(--text-hint);
  font-size: 11px;
}
.quest-stage-state.active {
  background: var(--brand-soft);
  color: var(--brand-deep);
}
.quest-stage-state.done {
  background: var(--brand);
  color: #fff;
}
.quest-progress {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 0 4px;
}
.quest-progress-bar {
  position: relative;
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: var(--surface-muted);
  overflow: hidden;
}
.quest-progress-bar i {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  border-radius: 999px;
  background: var(--brand);
  transition: width 0.3s ease;
}
.quest-progress small,
.quest-hint {
  color: var(--text-hint);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.quest-hint {
  margin: 10px 0 2px;
}
.quest-problems {
  display: grid;
  gap: 6px;
  align-content: start;
}
.quest-problem {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: var(--surface-muted);
  text-align: left;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease;
}
.quest-problem:hover {
  border-color: var(--line-strong);
  background: #fff;
}
.quest-problem.current {
  border-color: var(--brand);
  background: #fff;
}
.qp-index {
  color: var(--text-hint);
  font-family: var(--font-mono);
  font-size: 10.5px;
}
.qp-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.qp-main strong {
  overflow: hidden;
  color: var(--text-main);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.qp-main small {
  color: var(--text-hint);
  font-family: var(--font-mono);
  font-size: 10.5px;
}
.qp-level {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--brand-soft);
  color: var(--brand-deep);
  font-size: 10.5px;
}
.qp-level[data-level='进阶'] {
  background: #fdf1e3;
  color: #8a5a22;
}
.qp-action {
  color: var(--text-hint);
  font-size: 11.5px;
  white-space: nowrap;
}
.qp-action b {
  margin-left: 3px;
  font-weight: 400;
}
.quest-problem:hover .qp-action,
.quest-problem.current .qp-action,
.quest-problem.done .qp-index {
  color: var(--brand);
}
.quest-problem.done .qp-main strong {
  color: var(--text-sub);
}

@media (max-width: 900px) {
  .quest-card {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .quest-stage {
    grid-template-columns: 30px minmax(0, 1fr);
    column-gap: 10px;
  }
  .quest-node {
    width: 26px;
    height: 26px;
    margin-left: 0;
    font-size: 10px;
  }
  .quest-rail {
    left: 12px;
  }
  .quest-problem {
    grid-template-columns: 18px minmax(0, 1fr) auto;
  }
  .qp-level {
    display: none;
  }
}

/* ============================================================
   像素闯关主题（Pixel Quest）
   字体：Fusion Pixel 12px（OFL-1.1），只在 12 / 24 / 36px 上使用，
        且一律 400 字重，避免合成加粗把像素点糊掉。
   结构：3px 墨线 + 硬投影 + 直角，进度用分格条。
   ============================================================ */
@font-face {
  font-family: 'FusionPixel';
  src: url('../assets/fonts/fusion-pixel-12px-zh-hans.woff2') format('woff2');
  font-display: swap;
  font-style: normal;
  font-weight: 400;
}

.coding-app {
  --px-ink: #101814;
  --px-ink-soft: #1e3c2d;
  --px-paper: #efece0;
  --px-card: #fffdf3;
  --px-muted: #6d7568;
  --px-green: #1f5c46;
  --px-accent: #ef9f68;
  --px-lit: #92c9a2;
  --px-deep: #e4e0cf;
  --px-shadow: 4px 4px 0 var(--px-ink);
  --px-shadow-sm: 3px 3px 0 var(--px-ink);
  font-family: 'FusionPixel', 'Microsoft YaHei', monospace !important;
  font-size: 12px;
  font-weight: 400;
  line-height: 2;
  color: var(--px-ink);
  background:
    radial-gradient(#e8e4d3 1px, transparent 1px) 0 0 / 8px 8px,
    var(--px-paper);
}

.coding-app *,
.coding-app *::before,
.coding-app *::after {
  letter-spacing: 0;
}

.coding-app strong,
.coding-app b,
.coding-app h1,
.coding-app h2,
.coding-app h3,
.coding-app button {
  font-weight: 400;
}

.coding-library {
  background: transparent !important;
}

/* ---------- 顶部题型标签 ---------- */
.coding-type-tabs {
  width: min(100%, var(--page-max));
  margin: 0 auto;
  padding: 28px clamp(22px, 3.2vw, 48px) 0;
  background: transparent !important;
  border-bottom: 0 !important;
  gap: 8px !important;
}

.coding-type-tabs button {
  padding: 4px 10px !important;
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-card) !important;
  box-shadow: var(--px-shadow-sm);
  font-family: inherit;
  font-size: 12px !important;
  color: var(--px-ink) !important;
  transition: transform 0.1s ease, box-shadow 0.1s ease, background 0.1s ease;
}

.coding-type-tabs button:hover {
  transform: translate(1px, 1px);
  box-shadow: 2px 2px 0 var(--px-ink);
}

.coding-type-tabs button.active {
  background: var(--px-ink) !important;
  color: var(--px-paper) !important;
  box-shadow: 2px 2px 0 var(--px-ink);
  transform: translate(1px, 1px);
}

.new-badge {
  top: -18px !important;
  right: -8px !important;
  padding: 0 4px !important;
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-accent) !important;
  color: var(--px-ink) !important;
  font-family: inherit;
  font-size: 12px !important;
  line-height: 1.4;
  z-index: 2;
}

/* ---------- 关卡横幅 ---------- */
.library-content {
  width: min(100%, var(--page-max)) !important;
  margin: 0 auto !important;
  padding: 14px clamp(22px, 3.2vw, 48px) 56px !important;
}

.lib-hero {
  display: grid !important;
  grid-template-columns: minmax(0, 1.5fr) auto;
  align-items: center;
  gap: 32px;
  min-height: 0 !important;
  padding: 22px 24px !important;
  border: 3px solid var(--stage-ink) !important;
  border-radius: 0 !important;
  background: var(--px-ink) !important;
  box-shadow: var(--px-shadow);
  color: var(--px-paper);
}

.lib-hero::before,
.lib-hero::after {
  display: none !important;
}

.library-kicker {
  font-family: inherit;
  font-size: 12px !important;
  letter-spacing: 0.18em !important;
  color: var(--px-lit) !important;
}

.lib-kicker-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.lib-level {
  padding: 0 6px;
  border: 2px solid var(--px-lit);
  border-radius: 0;
  color: var(--px-paper);
  font-family: inherit;
  font-size: 12px;
  letter-spacing: 0.06em;
}

.lib-hero h1 {
  margin: 8px 0 0 !important;
  color: var(--px-paper) !important;
  font-family: inherit !important;
  font-size: 36px !important;
  font-weight: 400 !important;
  line-height: 1.4 !important;
  letter-spacing: 0 !important;
}

.lib-hero-intro {
  max-width: 620px;
  margin: 6px 0 0 !important;
  color: #c3d1c3 !important;
  font-size: 12px !important;
  line-height: 2 !important;
}

.lib-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}

.lib-cta,
.lib-ghost {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 12px;
  border: 2px solid var(--px-ink);
  border-radius: 0;
  box-shadow: var(--px-shadow-sm);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: transform 0.1s ease, box-shadow 0.1s ease;
}

.lib-cta {
  background: var(--px-accent);
  color: var(--px-ink);
}

.lib-ghost {
  background: var(--px-paper);
  color: var(--px-ink);
}

.lib-cta:hover,
.lib-ghost:hover {
  transform: translate(1px, 1px);
  box-shadow: 2px 2px 0 var(--px-ink);
}

.lib-cta b {
  font-size: 12px;
}

/* 完成率：分格能量条 */
.lib-hero-side {
  display: flex;
  align-items: center;
  gap: 20px;
}

.lib-kpis {
  display: flex;
  gap: 18px;
  margin: 0 !important;
  padding-left: 20px;
  border-left: 2px solid #33513f;
}

.px-meter {
  display: grid;
  gap: 6px;
}

.px-meter-blocks {
  display: grid;
  grid-template-columns: repeat(10, 14px);
  gap: 3px;
}

.px-meter-blocks i {
  height: 22px;
  border: 2px solid #4a6553;
  background: #1b2b21;
}

.px-meter-blocks i.on {
  border-color: var(--px-ink);
  background: var(--px-accent);
}

.px-meter-label {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.px-meter-label strong {
  color: var(--px-paper);
  font-size: 24px;
  line-height: 1.2;
}

.px-meter-label span {
  color: #a9b8ab;
  font-size: 12px;
}

.lib-kpis div {
  display: grid;
  gap: 0;
}

.lib-kpis dt {
  margin: 0;
  color: #a9b8ab;
  font-size: 12px;
  line-height: 1.6;
}

.lib-kpis dd {
  margin: 0;
  color: var(--px-paper);
  font-size: 24px;
  line-height: 1.3;
}

/* ---------- 工具条 ---------- */
.lib-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 18px 0 0 !important;
  color: var(--px-muted);
  font-size: 12px;
}

.lib-search {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 8px;
  border: 2px solid var(--px-ink);
  background: var(--px-card);
  box-shadow: var(--px-shadow-sm);
  color: var(--px-muted);
}

.lib-search input {
  width: 180px;
  border: 0;
  background: transparent;
  color: var(--px-ink);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.catalog-empty {
  margin: 22px 0;
  padding: 16px;
  border: 2px dashed var(--px-ink);
  background: var(--px-card);
  color: var(--px-muted);
  font-size: 12px;
  text-align: center;
}

/* ---------- 像素地图 ---------- */
.quest-map {
  margin-top: 18px;
}

.quest-map-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding-bottom: 4px;
  border-bottom: 3px solid var(--px-ink);
}

.quest-map-title {
  color: var(--px-ink);
  font-size: 24px;
  line-height: 1.4;
}

.quest-map-count {
  color: var(--px-muted);
  font-size: 12px;
}

.quest-list {
  gap: 16px !important;
}

.quest-stage {
  grid-template-columns: 52px minmax(0, 1fr) !important;
  column-gap: 14px !important;
  align-items: start;
}

.quest-node {
  width: 36px !important;
  height: 36px !important;
  margin: 14px 0 0 6px !important;
  border: 3px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--stage-chip) !important;
  box-shadow: var(--px-shadow-sm);
  color: var(--stage-ink) !important;
  font-family: inherit !important;
  font-size: 12px !important;
}

.quest-stage.current .quest-node {
  background: var(--stage-accent) !important;
  border-color: var(--stage-ink) !important;
  color: var(--stage-ink) !important;
  box-shadow: 3px 3px 0 var(--stage-ink) !important;
}

.quest-stage.cleared .quest-node {
  background: var(--stage-accent) !important;
  border-color: var(--stage-ink) !important;
  color: var(--stage-ink) !important;
  font-size: 24px !important;
  line-height: 1 !important;
}

.quest-rail {
  top: 52px !important;
  bottom: -14px !important;
  left: 24px !important;
  width: 3px !important;
  background: repeating-linear-gradient(to bottom, var(--stage-accent) 0 4px, transparent 4px 10px) !important;
}

.quest-card {
  display: grid !important;
  grid-template-columns: minmax(170px, 0.75fr) minmax(0, 1.9fr) !important;
  gap: 20px !important;
  padding: 14px 16px !important;
  border: 3px solid var(--stage-ink) !important;
  border-radius: 0 !important;
  background: var(--stage-soft) !important;
  box-shadow: var(--px-shadow);
}

.quest-stage.current .quest-card {
  box-shadow: var(--px-shadow);
  border-color: var(--stage-ink) !important;
}

.quest-stage.cleared .quest-card {
  background: var(--stage-soft) !important;
}

.quest-info-top {
  gap: 8px;
}

.quest-stage-label {
  padding: 0 5px;
  border: 2px solid var(--stage-ink);
  background: var(--stage-surface);
  color: var(--stage-ink);
  font-family: inherit;
  font-size: 12px;
  letter-spacing: 0.1em;
}

.quest-stage-state {
  padding: 0 6px !important;
  border: 2px solid var(--stage-ink);
  border-radius: 0 !important;
  background: var(--stage-surface) !important;
  color: var(--stage-ink) !important;
  font-size: 12px !important;
}

.quest-stage-state.active {
  background: var(--stage-accent) !important;
  color: var(--stage-ink) !important;
}

.quest-stage-state.done {
  background: var(--stage-chip) !important;
  color: var(--stage-ink) !important;
}

.quest-info h2 {
  margin: 8px 0 0 !important;
  color: var(--stage-ink) !important;
  font-size: 24px !important;
  line-height: 1.4 !important;
  letter-spacing: 0 !important;
}

.quest-info p {
  margin: 4px 0 0 !important;
  color: color-mix(in srgb, var(--stage-ink) 72%, white) !important;
  font-size: 12px !important;
  line-height: 2 !important;
}

.quest-hint {
  margin: 8px 0 0 !important;
  color: var(--px-muted) !important;
  font-size: 12px !important;
}

.quest-progress {
  position: relative;
  gap: 8px !important;
  margin: 17px 0 0 !important;
}

.quest-progress-bar {
  height: 12px !important;
  border: 2px solid var(--stage-ink);
  border-radius: 0 !important;
  background: var(--stage-surface) !important;
  overflow: visible !important;
}

.quest-progress-bar i {
  border-radius: 0 !important;
  background: var(--stage-accent) !important;
}

.quest-progress-bar::after {
  content: '';
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(90deg, transparent 0 8px, var(--stage-surface) 8px 10px);
  pointer-events: none;
}

.chapter-monster {
  position: absolute;
  z-index: 3;
  top: -13px;
  width: 20px;
  height: 15px;
  border: 2px solid var(--stage-ink);
  background: var(--stage-accent);
  box-shadow: 2px 2px 0 var(--stage-ink);
  transform: translateX(-50%);
  transition: left 0.45s steps(8, end);
  animation: chapter-monster-hop 0.72s steps(2, end) infinite;
}

.chapter-monster::before {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 3px;
  height: 3px;
  background: var(--stage-ink);
  box-shadow: 8px 0 0 var(--stage-ink);
  content: '';
}

.chapter-monster::after {
  position: absolute;
  right: 2px;
  bottom: -6px;
  width: 5px;
  height: 4px;
  border: 2px solid var(--stage-ink);
  border-top: 0;
  background: var(--stage-chip);
  box-shadow: -10px 0 0 -2px var(--stage-chip);
  content: '';
}

.chapter-horn {
  position: absolute;
  top: -6px;
  left: 5px;
  width: 6px;
  height: 6px;
  border: 2px solid var(--stage-ink);
  background: var(--stage-chip);
}

.quest-progress small {
  color: var(--stage-ink) !important;
  font-size: 12px !important;
}

.quest-problems {
  gap: 8px !important;
}

.quest-problem {
  position: relative;
  grid-template-columns: 22px minmax(0, 1fr) auto auto !important;
  gap: 10px !important;
  padding: 4px 10px !important;
  border: 2px solid var(--stage-ink) !important;
  border-radius: 0 !important;
  background: var(--stage-surface) !important;
  box-shadow: 2px 2px 0 rgba(16, 24, 20, 0.28);
  transition: transform 0.08s ease, box-shadow 0.08s ease, background 0.12s ease;
}

.quest-problem:hover {
  background: var(--stage-soft) !important;
  transform: translate(-1px, -1px);
  box-shadow: var(--px-shadow-sm);
}

.quest-problem.current {
  background: var(--stage-surface) !important;
  box-shadow: var(--px-shadow-sm);
}

.quest-problem.current::before {
  display: none;
}

.quest-problem.done {
  background: var(--stage-surface) !important;
  box-shadow: 2px 2px 0 rgba(16, 24, 20, 0.28);
}

.qp-index {
  color: var(--stage-ink) !important;
  font-family: inherit !important;
  font-size: 12px !important;
}

.quest-problem.current .qp-index {
  color: var(--px-muted) !important;
}

.qp-main strong {
  color: var(--stage-ink) !important;
  font-size: 12px !important;
  font-weight: 400 !important;
}

.qp-main small {
  color: color-mix(in srgb, var(--stage-ink) 68%, white) !important;
  font-family: inherit !important;
  font-size: 12px !important;
}

.qp-level {
  padding: 0 6px !important;
  border: 2px solid var(--stage-ink);
  border-radius: 0 !important;
  background: var(--stage-chip) !important;
  color: var(--stage-ink) !important;
  font-size: 12px !important;
}

.qp-level[data-level='进阶'] {
  background: #f7e3c6 !important;
  color: var(--px-ink) !important;
}

.qp-action {
  color: var(--stage-ink) !important;
  font-size: 12px !important;
}

.quest-problem:hover .qp-action {
  color: var(--stage-ink) !important;
  text-decoration: underline;
}

/* Animated pixel hero */
.lib-hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background-color: #0a1320 !important;
  background-image:
    linear-gradient(rgba(102, 185, 255, 0.075) 1px, transparent 1px),
    linear-gradient(90deg, rgba(102, 185, 255, 0.075) 1px, transparent 1px),
    radial-gradient(circle at 78% 20%, rgba(102, 185, 255, 0.17), transparent 30%),
    linear-gradient(120deg, #0a1320 0%, #111b2a 55%, #0a111b 100%) !important;
  background-size: 24px 24px, 24px 24px, auto, auto !important;
  animation: pixel-grid-drift 12s linear infinite;
}

.pixel-motion-field {
  position: absolute;
  z-index: 0;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.pixel-float {
  position: absolute;
  width: 7px;
  height: 7px;
  border: 1px solid #111713;
  background: var(--pixel-color);
  box-shadow: 2px 2px 0 #070a08;
  opacity: 0.72;
  animation: pixel-float 7s steps(6, end) infinite;
}

.pixel-float:nth-child(3n) {
  width: 11px;
  height: 5px;
}

.pixel-float:nth-child(4n) {
  width: 5px;
  height: 11px;
}

.pixel-scanline {
  position: absolute;
  top: -30%;
  left: 0;
  width: 100%;
  height: 35%;
  background: linear-gradient(to bottom, transparent, rgba(102, 185, 255, 0.11), transparent);
  animation: pixel-scan 7s linear infinite;
}

.lib-hero-copy,
.lib-hero-side {
  position: relative;
  z-index: 2;
}

.monster-meter {
  min-width: 220px;
}

.monster-lane {
  position: relative;
  height: 38px;
  margin: 0 15px;
}

.monster-trail {
  position: absolute;
  top: 18px;
  left: 0;
  width: 100%;
  height: 8px;
  border: 2px solid #dce8df;
  background:
    repeating-linear-gradient(90deg, transparent 0 10px, rgba(255, 255, 255, 0.16) 10px 12px),
    #1b2a3a;
  box-shadow: 2px 2px 0 #050807;
}

.monster-trail i {
  display: block;
  height: 100%;
  background:
    repeating-linear-gradient(90deg, #ff9d64 0 8px, #ffbd7f 8px 12px);
  transition: width 0.55s steps(8, end);
}

.monster-sprite {
  position: absolute;
  z-index: 2;
  top: 0;
  width: 28px;
  height: 25px;
  border: 2px solid #07100b;
  border-radius: 1px;
  background: #ff9d64;
  box-shadow: 3px 3px 0 #07100b;
  transform: translateX(-50%);
  transition: left 0.65s steps(10, end);
  animation: monster-hop 0.72s steps(2, end) infinite;
}

.monster-sprite::before {
  position: absolute;
  top: 6px;
  left: -7px;
  width: 7px;
  height: 10px;
  background: #ff9d64;
  border: 2px solid #07100b;
  border-right: 0;
  content: '';
}

.monster-horn {
  position: absolute;
  top: -7px;
  left: 9px;
  width: 8px;
  height: 8px;
  border: 2px solid #07100b;
  background: #ff9d64;
}

.monster-eye {
  position: absolute;
  top: 7px;
  width: 4px;
  height: 4px;
  background: #07100b;
  animation: monster-blink 2.4s steps(1, end) infinite;
}

.monster-eye-left {
  left: 7px;
}

.monster-eye-right {
  right: 5px;
}

.monster-foot {
  position: absolute;
  bottom: -5px;
  width: 7px;
  height: 5px;
  border: 2px solid #07100b;
  background: #ff9d64;
}

.monster-foot-left {
  left: 2px;
  animation: monster-step-left 0.36s steps(2, end) infinite;
}

.monster-foot-right {
  right: 2px;
  animation: monster-step-right 0.36s steps(2, end) infinite;
}

.monster-goal {
  position: absolute;
  top: 1px;
  right: -15px;
  color: #f7d45d;
  font-size: 19px;
  line-height: 1;
  text-shadow: 2px 2px 0 #07100b;
}

.monster-meter .px-meter-label {
  margin-top: 4px;
}

.monster-meter .px-meter-label strong {
  color: #ffad73 !important;
}

.monster-meter .px-meter-label span {
  color: #c9d7e5 !important;
}

.lib-hero .library-kicker {
  color: #8fc3ea !important;
}

.lib-hero .lib-hero-intro {
  color: #d2dbe5 !important;
}

.lib-hero h1 {
  color: #f7f3e8 !important;
  text-shadow: 3px 3px 0 #304967, 6px 6px 0 rgba(102, 185, 255, 0.16);
  animation: pixel-title-breathe 3.8s steps(5, end) infinite;
}

.lib-cta,
.lib-ghost {
  transition: transform 0.12s steps(2, end), box-shadow 0.12s steps(2, end), background-color 0.15s ease;
}

.lib-cta:hover,
.lib-ghost:hover {
  transform: translate(-2px, -2px);
  box-shadow: 4px 4px 0 #050806 !important;
}

.lib-cta b {
  display: inline-block;
  animation: pixel-arrow 1.1s steps(2, end) infinite;
}

.px-meter-blocks i.on {
  animation: pixel-meter-pulse 1.8s steps(2, end) infinite;
}

@keyframes pixel-grid-drift {
  to {
    background-position: 24px 24px, 24px 24px, 0 0, 0 0;
  }
}

@keyframes pixel-float {
  0%,
  100% {
    transform: translate3d(0, 0, 0) rotate(0deg);
  }
  33% {
    transform: translate3d(9px, -12px, 0) rotate(90deg);
  }
  66% {
    transform: translate3d(-7px, -22px, 0) rotate(180deg);
  }
}

@keyframes pixel-scan {
  from {
    transform: translateY(-20%);
  }
  to {
    transform: translateY(390%);
  }
}

@keyframes pixel-title-breathe {
  0%,
  100% {
    transform: translateX(0);
  }
  48% {
    transform: translateX(0);
  }
  50% {
    transform: translateX(2px);
  }
  52% {
    transform: translateX(-1px);
  }
  54% {
    transform: translateX(0);
  }
}

@keyframes pixel-arrow {
  0%,
  100% {
    transform: translateX(0);
  }
  50% {
    transform: translateX(4px);
  }
}

@keyframes pixel-meter-pulse {
  0%,
  72%,
  100% {
    filter: brightness(1);
  }
  78% {
    filter: brightness(1.45);
  }
  84% {
    filter: brightness(1);
  }
}

@keyframes monster-hop {
  0%,
  100% {
    margin-top: 2px;
  }
  50% {
    margin-top: 0;
  }
}

@keyframes chapter-monster-hop {
  0%,
  100% {
    margin-top: 1px;
  }
  50% {
    margin-top: -3px;
  }
}

@keyframes monster-step-left {
  50% {
    transform: translateY(2px);
  }
}

@keyframes monster-step-right {
  50% {
    transform: translateY(-1px);
  }
}

@keyframes monster-blink {
  0%,
  92%,
  100% {
    height: 4px;
  }
  94%,
  98% {
    height: 1px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lib-hero,
  .pixel-float,
  .pixel-scanline,
  .lib-hero h1,
  .lib-cta b,
  .monster-sprite,
  .monster-eye,
  .monster-foot,
  .chapter-monster {
    animation: none !important;
  }
}

/* Anime atmosphere for the full coding module */
.coding-app {
  position: relative;
  isolation: isolate;
  background:
    radial-gradient(circle at 74% 12%, rgba(255, 178, 200, 0.34), transparent 22%),
    radial-gradient(circle at 18% 30%, rgba(103, 180, 255, 0.24), transparent 28%),
    linear-gradient(155deg, #182544 0%, #31486d 42%, #8b6681 72%, #f0a284 100%) !important;
}

.anime-atmosphere {
  position: absolute;
  z-index: 0;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.coding-library,
.coding-shell {
  position: relative;
  z-index: 1;
}

.coding-library {
  background: transparent !important;
}

.coding-shell {
  background: rgba(255, 253, 247, 0.93) !important;
  border-color: rgba(27, 36, 66, 0.82) !important;
  box-shadow: 5px 5px 0 rgba(17, 22, 42, 0.92), 0 18px 55px rgba(9, 14, 30, 0.22) !important;
  backdrop-filter: blur(14px) saturate(1.08);
}

.coding-type-tabs {
  background: rgba(255, 253, 247, 0.82) !important;
  backdrop-filter: blur(13px) saturate(1.1);
}

.lib-toolbar {
  padding: 10px 12px !important;
  border: 2px solid rgba(27, 36, 66, 0.78);
  background: rgba(255, 252, 246, 0.82);
  box-shadow: 3px 3px 0 rgba(27, 36, 66, 0.72);
  backdrop-filter: blur(12px);
}

.quest-map-head {
  padding: 8px 12px !important;
  border: 2px solid rgba(27, 36, 66, 0.75) !important;
  background: rgba(255, 252, 246, 0.84);
  box-shadow: 3px 3px 0 rgba(27, 36, 66, 0.7);
  backdrop-filter: blur(12px);
}

.anime-glow {
  position: absolute;
  top: -16%;
  right: 9%;
  width: min(42vw, 540px);
  aspect-ratio: 1;
  border-radius: 50%;
  background:
    radial-gradient(circle, rgba(255, 244, 205, 0.58) 0 9%, rgba(255, 192, 193, 0.24) 28%, transparent 69%);
  filter: blur(2px);
  animation: anime-glow-breathe 6s ease-in-out infinite;
}

.anime-moon {
  position: absolute;
  top: 34px;
  right: clamp(28px, 8vw, 128px);
  width: clamp(62px, 8vw, 108px);
  aspect-ratio: 1;
  border: 4px solid #f8e9cd;
  border-radius: 50%;
  background:
    radial-gradient(circle at 38% 35%, #fff9e9 0 7%, transparent 8%),
    linear-gradient(145deg, #fff7df, #ffd8ca);
  box-shadow: 0 0 0 8px rgba(255, 227, 197, 0.12), 0 0 38px rgba(255, 228, 202, 0.48);
  opacity: 0.9;
}

.anime-cloud {
  position: absolute;
  height: 22px;
  border-radius: 2px;
  background: rgba(244, 242, 255, 0.48);
  box-shadow:
    16px -12px 0 rgba(244, 242, 255, 0.4),
    38px -4px 0 rgba(244, 242, 255, 0.43),
    62px 3px 0 rgba(244, 242, 255, 0.3),
    86px -9px 0 rgba(244, 242, 255, 0.32);
  filter: drop-shadow(0 7px 8px rgba(42, 51, 82, 0.12));
}

.anime-cloud-one {
  top: 18%;
  left: -150px;
  width: 122px;
  animation: anime-cloud-drift 31s linear infinite;
}

.anime-cloud-two {
  top: 42%;
  left: -230px;
  width: 168px;
  opacity: 0.74;
  animation: anime-cloud-drift 42s linear infinite -13s;
}

.anime-cloud-three {
  top: 66%;
  left: -190px;
  width: 138px;
  opacity: 0.48;
  animation: anime-cloud-drift 36s linear infinite -24s;
}

.anime-horizon {
  position: absolute;
  right: 0;
  bottom: -52px;
  left: 0;
  height: 178px;
  opacity: 0.45;
  background:
    linear-gradient(135deg, transparent 0 8%, #17213d 8.2% 12%, transparent 12.2% 18%, #17213d 18.2% 22%, transparent 22.2% 31%, #17213d 31.2% 35%, transparent 35.2% 42%, #17213d 42.2% 47%, transparent 47.2% 53%, #17213d 53.2% 57%, transparent 57.2% 65%, #17213d 65.2% 69%, transparent 69.2% 76%, #17213d 76.2% 80%, transparent 80.2% 87%, #17213d 87.2% 91%, transparent 91.2%);
}

.anime-speed {
  position: absolute;
  width: 2px;
  height: 130px;
  background: linear-gradient(to bottom, transparent, rgba(255, 221, 192, 0.55), transparent);
  transform: rotate(27deg);
  animation: anime-speed-line 5.5s linear infinite;
}

.anime-speed-one {
  top: 9%;
  left: 13%;
}

.anime-speed-two {
  top: 40%;
  right: 18%;
  animation-delay: -2.2s;
}

.anime-speed-three {
  top: 67%;
  left: 72%;
  animation-delay: -4s;
}

.anime-petal {
  position: absolute;
  top: -30px;
  width: 9px;
  height: 5px;
  border-radius: 90% 5% 90% 5%;
  background: #ffc0ce;
  box-shadow: 1px 1px 0 rgba(100, 49, 68, 0.24);
  opacity: 0.76;
  transform: scale(var(--petal-scale));
  animation: anime-petal-fall 9s linear infinite;
}

.anime-petal:nth-of-type(4n) {
  background: #ffd6a8;
}

.anime-petal:nth-of-type(5n) {
  background: #c9dcff;
}

@keyframes anime-glow-breathe {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.74;
  }
  50% {
    transform: scale(1.08);
    opacity: 1;
  }
}

@keyframes anime-cloud-drift {
  to {
    transform: translateX(calc(100vw + 420px));
  }
}

@keyframes anime-speed-line {
  0% {
    transform: translate3d(-30px, -80px, 0) rotate(27deg);
    opacity: 0;
  }
  20%,
  70% {
    opacity: 0.75;
  }
  100% {
    transform: translate3d(80px, 180px, 0) rotate(27deg);
    opacity: 0;
  }
}

@keyframes anime-petal-fall {
  0% {
    transform: translate3d(0, -30px, 0) rotate(0deg) scale(var(--petal-scale));
  }
  45% {
    transform: translate3d(44px, 48vh, 0) rotate(170deg) scale(var(--petal-scale));
  }
  100% {
    transform: translate3d(-20px, calc(100vh + 80px), 0) rotate(360deg) scale(var(--petal-scale));
  }
}

@media (max-width: 760px) {
  .anime-moon {
    top: 24px;
    right: 20px;
    width: 56px;
  }

  .anime-cloud-two {
    opacity: 0.48;
  }

  .anime-petal:nth-of-type(n + 13) {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .anime-glow,
  .anime-cloud,
  .anime-speed,
  .anime-petal {
    animation: none !important;
  }
}

/* ---------- 做题工作区 ---------- */
.coding-shell {
  height: calc(100dvh - 68px);
  padding: 12px clamp(12px, 1.6vw, 20px);
  border: 0 !important;
  background: transparent !important;
}

.coding-main,
.workspace-grid {
  background: transparent !important;
}

.problem-tabs .next-question {
  margin-left: auto;
}

.problem-sidebar {
  border: 3px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-card) !important;
  box-shadow: var(--px-shadow);
}

.side-title {
  padding: 6px 10px !important;
  border-bottom: 3px solid var(--px-ink) !important;
}

.side-title strong {
  font-size: 12px !important;
}

.side-title span {
  font-size: 12px !important;
}

.set-switch,
.fav-switch {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-paper) !important;
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-ink) !important;
  box-shadow: 2px 2px 0 var(--px-ink) !important;
}

.set-switch:hover,
.fav-switch:hover {
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 var(--px-ink) !important;
}

.fav-switch.active {
  background: var(--px-accent) !important;
}

.problem-search {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-paper) !important;
}

.problem-search input {
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-ink) !important;
}

.category-list button {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-card) !important;
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-ink) !important;
}

.category-list button.active {
  background: var(--px-ink) !important;
  color: var(--px-paper) !important;
}

.category-list button span {
  color: inherit !important;
}

.problem-list-heading {
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-muted) !important;
}

.problem-item {
  border: 2px solid transparent !important;
  border-radius: 0 !important;
  background: transparent !important;
  font-family: inherit !important;
  color: var(--px-ink) !important;
}

.problem-item:hover {
  border-color: var(--px-ink) !important;
  background: var(--px-paper) !important;
}

.problem-item.selected {
  border-color: var(--px-ink) !important;
  background: var(--px-ink) !important;
  color: var(--px-paper) !important;
}

.problem-item.selected .problem-copy small,
.problem-item.selected .problem-state {
  color: var(--px-lit) !important;
}

.problem-copy strong {
  font-family: inherit !important;
  font-size: 12px !important;
  font-weight: 400 !important;
}

.problem-copy small {
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-muted) !important;
}

.problem-state {
  font-size: 12px !important;
  color: var(--px-muted) !important;
}

.problem-state.solved {
  color: var(--px-green) !important;
}

.empty-problems {
  font-size: 12px !important;
  color: var(--px-muted) !important;
}

.problem-tabs {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 0 10px !important;
  border-bottom: 0 !important;
  background: transparent !important;
}

.problem-tabs button {
  padding: 2px 10px !important;
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-card) !important;
  box-shadow: 2px 2px 0 var(--px-ink);
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-ink) !important;
  cursor: pointer;
}

.problem-tabs button:hover:not(:disabled) {
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 var(--px-ink);
}

.problem-tabs button:disabled {
  color: var(--px-muted) !important;
  box-shadow: none;
  cursor: not-allowed;
}

.question-list-popover {
  border: 3px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-card) !important;
  box-shadow: var(--px-shadow) !important;
}

.workspace-grid {
  gap: 12px !important;
}

.statement-panel,
.editor-panel,
.result-panel {
  border: 3px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-card) !important;
  box-shadow: var(--px-shadow);
}

.problem-title-row {
  padding: 10px 14px 6px !important;
  border-bottom: 2px solid var(--px-ink);
}

.problem-id {
  padding: 0 6px !important;
  border: 2px solid var(--px-ink);
  border-radius: 0 !important;
  background: var(--px-paper) !important;
  color: var(--px-ink) !important;
  font-family: inherit !important;
  font-size: 12px !important;
}

.problem-title-row h1 {
  font-family: inherit !important;
  font-size: 24px !important;
  font-weight: 400 !important;
  line-height: 1.4 !important;
  color: var(--px-ink) !important;
}

.icon-action {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-paper) !important;
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-ink) !important;
}

.detail-tabs {
  gap: 0 !important;
  border-bottom: 2px solid var(--px-ink) !important;
}

.detail-tabs button {
  border-radius: 0 !important;
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-muted) !important;
}

.detail-tabs button.active {
  background: var(--px-ink) !important;
  color: var(--px-paper) !important;
}

.statement-scroll {
  font-size: 12px !important;
  color: var(--px-ink) !important;
}

.metadata {
  font-size: 12px !important;
  color: var(--px-muted) !important;
}

.difficulty-pill {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-lit) !important;
  color: var(--px-ink) !important;
  font-size: 12px !important;
}

.difficulty-pill.进阶,
.difficulty-pill.困难 {
  background: var(--px-accent) !important;
}

.knowledge {
  font-size: 12px !important;
}

.knowledge i {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-paper) !important;
  color: var(--px-ink) !important;
  font-size: 12px !important;
}

.statement-content h2 {
  font-family: inherit !important;
  font-size: 24px !important;
  font-weight: 400 !important;
  color: var(--px-ink) !important;
}

.statement-content p,
.statement-content li {
  font-size: 12px !important;
  line-height: 2.1 !important;
}

.sample,
.sql-table-block,
.secondary-detail {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-paper) !important;
}

.sample pre,
.sample code {
  font-family: 'Cascadia Mono', Consolas, monospace !important;
  font-size: 12px !important;
}

.hint-text,
.sample-empty {
  color: var(--px-muted) !important;
  font-size: 12px !important;
}

.sql-data-table th,
.sql-data-table td {
  border-color: var(--px-ink) !important;
  font-size: 12px !important;
}

.sql-data-table th {
  background: var(--px-ink) !important;
  color: var(--px-paper) !important;
}

.editor-toolbar {
  padding: 6px 12px !important;
  border-bottom: 2px solid var(--px-ink) !important;
  background: var(--px-paper) !important;
}

.editor-file strong,
.editor-file span {
  font-family: inherit !important;
  font-size: 12px !important;
}

.file-mark {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-accent) !important;
  color: var(--px-ink) !important;
  font-size: 12px !important;
}

.editor-tools button,
.editor-language button {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-card) !important;
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-ink) !important;
}

.editor-language {
  border-bottom: 2px solid var(--px-ink) !important;
  background: var(--px-paper) !important;
  font-size: 12px !important;
}

.editor-language select {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-card) !important;
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-ink) !important;
}

.lang-status {
  font-size: 12px !important;
  color: var(--px-green) !important;
}

.lang-status.off {
  color: var(--px-muted) !important;
}

.code-area {
  background: #121a15 !important;
}

.line-numbers {
  border-right: 2px solid #2b3a30 !important;
  background: #121a15 !important;
  color: #55705f !important;
  font-family: 'Cascadia Mono', Consolas, monospace !important;
  font-size: 12px !important;
}

.code-area textarea {
  background: #121a15 !important;
  color: #d3e6cf !important;
  font-family: 'Cascadia Mono', Consolas, monospace !important;
  font-size: 12px !important;
  line-height: 1.9 !important;
}

.editor-note {
  border-top: 2px solid var(--px-ink) !important;
  background: var(--px-paper) !important;
  font-size: 12px !important;
  color: var(--px-muted) !important;
}

.console-heading {
  border-bottom: 2px solid var(--px-ink) !important;
  background: var(--px-paper) !important;
}

.result-tabs button {
  border-radius: 0 !important;
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-muted) !important;
}

.result-tabs button.active {
  background: var(--px-ink) !important;
  color: var(--px-paper) !important;
}

.secondary-action,
.primary-action,
.collapse-console {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  box-shadow: 2px 2px 0 var(--px-ink);
  font-family: inherit !important;
  font-size: 12px !important;
  cursor: pointer;
}

.secondary-action {
  background: var(--px-card) !important;
  color: var(--px-ink) !important;
}

.primary-action {
  background: var(--px-accent) !important;
  color: var(--px-ink) !important;
}

.collapse-console {
  background: var(--px-paper) !important;
  color: var(--px-ink) !important;
}

.secondary-action:hover,
.primary-action:hover,
.collapse-console:hover {
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 var(--px-ink);
}

.primary-action:disabled {
  background: var(--px-deep) !important;
  color: var(--px-muted) !important;
  box-shadow: none;
  cursor: not-allowed;
}

.result-content,
.test-results,
.custom-tests,
.submission-list,
.debugger-panel {
  font-size: 12px !important;
  color: var(--px-ink) !important;
}

.result-empty {
  color: var(--px-muted) !important;
  font-size: 12px !important;
}

.test-row,
.submission-row {
  border-bottom: 2px dashed var(--px-deep) !important;
  font-size: 12px !important;
}

.test-row code,
.submission-row code {
  font-family: 'Cascadia Mono', Consolas, monospace !important;
  font-size: 12px !important;
}

.status-pass {
  color: var(--px-green) !important;
}

.status-fail {
  color: #b4472c !important;
}

.custom-tests textarea,
.discussion-input {
  border: 2px solid var(--px-ink) !important;
  border-radius: 0 !important;
  background: var(--px-paper) !important;
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-ink) !important;
}

.workspace-footer {
  border: 0 !important;
  background: transparent !important;
  font-size: 12px !important;
  color: var(--px-muted) !important;
}

@media (max-width: 1080px) {
  .lib-hero {
    grid-template-columns: 1fr;
  }
  .lib-hero-side {
    align-items: flex-start;
  }
  .quest-card {
    grid-template-columns: 1fr !important;
  }
  .quest-stage {
    grid-template-columns: 40px minmax(0, 1fr) !important;
  }
}

/* 搜索框也走像素框，别再是胶囊 */
.lib-search {
  border-radius: 0 !important;
  border: 2px solid var(--px-ink) !important;
  background: var(--px-card) !important;
  box-shadow: 2px 2px 0 var(--px-ink);
}

.lib-search input {
  border-radius: 0 !important;
  background: transparent !important;
  font-family: inherit !important;
  font-size: 12px !important;
  color: var(--px-ink) !important;
}

.lib-search input::placeholder {
  color: var(--px-muted) !important;
}

/* Main quest mechanics */
.quest-stage.locked .quest-card {
  position: relative;
  background: #e7e4ef !important;
  filter: saturate(.55);
}
.quest-stage.locked .quest-card::after {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(135deg, transparent 0 12px, #25254108 12px 16px);
  content: '';
  pointer-events: none;
}
.quest-stage-state.locked {
  border-color: #85839b !important;
  background: #e7e4ef !important;
  color: #66647c !important;
}
.stage-lock-hint {
  padding: 6px 8px;
  border: 2px dashed #8a87a0;
  color: #66647c !important;
}
.quest-problem.locked {
  background: #eeedf2 !important;
  color: #818094 !important;
  cursor: not-allowed;
  box-shadow: 2px 2px 0 #77758b !important;
}
.quest-problem.locked .qp-main strong,
.quest-problem.locked .qp-action {
  color: #77758b !important;
}
.mission-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 7px 13px;
  border-bottom: 2px solid var(--px-ink);
  background: #fff5c6;
  color: var(--px-ink);
}
.mission-pixel {
  display: grid;
  place-items: center;
  width: 27px;
  height: 27px;
  border: 2px solid var(--px-ink);
  background: var(--px-accent);
  box-shadow: 2px 2px 0 var(--px-ink);
}
.mission-banner>div {
  display: grid;
  gap: 3px;
  min-width: 0;
}
.mission-banner strong {
  overflow: hidden;
  font-size: 12px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mission-banner small {
  color: var(--px-muted);
  font-size: 10px;
}
.mission-reward {
  flex: none;
  margin-left: auto;
  padding: 4px 7px;
  border: 2px solid var(--px-ink);
  background: var(--px-card);
  font-size: 10px;
  font-weight: 700;
}
@media(max-width:760px) {
  .mission-banner { gap: 7px; padding: 6px 9px; }
  .mission-banner strong { font-size: 10px; }
  .mission-banner small { font-size: 9px; }
  .mission-reward { padding: 3px 5px; font-size: 8px; }
}

</style>
