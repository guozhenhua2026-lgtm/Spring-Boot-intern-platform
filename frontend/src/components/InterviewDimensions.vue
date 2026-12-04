<template>
  <p class="stamp">生成时间　{{ generated }}</p>
  <section class="evaluation">
    <h2>综合评价</h2>
    <p class="note">按本场回答中可识别的文字要点评估，分数表示要点覆盖率。</p>
    <div class="layout"><dl>
      <template v-for="item in dimensions" :key="item.name">
        <dt>{{ item.name }} <b>{{ item.score }} 分</b></dt><dd>{{ item.description }}。</dd>
      </template>
    </dl>
    <svg viewBox="0 0 360 310" role="img" aria-label="本场面试五维要点覆盖率雷达图">
      <polygon v-for="n in 5" :key="n" :points="polygon(Array(5).fill(n * 20))" fill="none" stroke="#dae4eb" />
      <line v-for="(_,i) in dimensions" :key="i" x1="180" y1="155" :x2="point(i,100)[0]" :y2="point(i,100)[1]" stroke="#e1e7ee"/>
      <polygon :points="polygon(dimensions.map(item => item.score))" fill="#5089f04f" stroke="#407de3" stroke-width="2"/>
      <g v-for="(d,i) in dimensions" :key="d.name"><circle :cx="point(i,d.score)[0]" :cy="point(i,d.score)[1]" r="3" fill="#407de3"/>
        <text :x="point(i,135)[0]" :y="point(i,135)[1]" text-anchor="middle">{{ d.name }}</text></g>
    </svg></div>
  </section>
</template>
<script setup>
import { computed } from 'vue'
const props = defineProps({ rounds: Array, tags: Array, jobTitle: String, generated: String })
const dimensions = computed(() => {
  const text = props.rounds.map(r => r.answer).join('\n')
  const keywords = props.tags?.length ? props.tags : [props.jobTitle]
  const hits = keywords.filter(word => word && text.toLowerCase().includes(word.toLowerCase()))
  function coverage(name, checks) {
    const matched = checks.filter(([,pattern]) => pattern.test(text)).map(([label]) => label)
    const missing = checks.map(([label]) => label).filter(label => !matched.includes(label))
    const parts = []
    if (matched.length) parts.push('已识别' + matched.join('、'))
    if (missing.length) parts.push('可补充' + missing.join('、'))
    return { name, score: Math.round(matched.length / checks.length * 100), description: parts.join('；') }
  }
  return [
    {name:'岗位相关度',score:Math.round(100 * hits.length / keywords.length),description:'提及 ' + hits.length + ' / ' + keywords.length + ' 个岗位关键词' + (hits.length ? '，包括' + hits.join('、') : '，可结合「' + keywords[0] + '」举例')},
    coverage('项目专业度',[['方案选择',/方案|选型|对比|权衡/],['实施方法',/实现|设计|实施|搭建|开发|调研/],['验证方法',/验证|测试|实验|复核|评估/]]),
    coverage('项目完整性',[['背景',/背景|当时|场景|需求/],['任务',/目标|任务|负责/],['行动',/我.{0,12}(做|分析|设计|实现|组织|完成)/],['结果',/结果|最终|提升|降低|达成/]]),
    coverage('回答质量',[['具体案例',/例如|比如|举例|有一次|项目中/],['原因',/因为|原因|考虑到|由于/],['效果依据',/指标|反馈|数据表明|\d+\s*[%％]/]]),
    coverage('表达清晰度',[['顺序',/首先|第一步|先.{1,30}再/],['衔接',/其次|然后|接着|因此|所以/],['归纳',/最后|总结|总体|综上|总之/]])
  ]
})
function point(index, percent) {
  const angle = index * Math.PI * 2 / 5 - Math.PI / 2
  return [180 + Math.cos(angle) * percent, 155 + Math.sin(angle) * percent]
}
function polygon(scores) { return scores.map((score,i) => point(i,score).join(',')).join(' ') }
</script>
<style scoped>
.stamp,.note,dd {font-size:13px;color:#576677;line-height:1.65}.evaluation{background:white;border:1px solid #e1e7ed;border-radius:16px;padding:clamp(16px,3vw,32px)}h2{font-size:20px;margin:0}.note{margin:6px 0 15px}.layout{display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:16px}dt{font-weight:650;color:#293b4e}dt b{color:#326dd1;margin-left:8px}dd{margin:4px 0 12px}dl{margin:0}svg{width:100%;max-height:370px}text{font-size:12px;fill:#526376}
@media(max-width:660px){.layout{grid-template-columns:1fr}.layout svg{max-height:260px}}
</style>
