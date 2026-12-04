const alternatives = {
  开场: ['如果简历上只能保留一段经历来申请「岗位」，你会留下哪一段，为什么？','假设今天是你在「岗位」的第一天，团队应该先了解你的哪项能力？请举个例子。'],
  求职动机: ['在「岗位」的几项职责中，哪一项会让你愿意长期投入？你尝试过什么？','和其他实习相比，你选择「岗位」时最看重什么？你用什么信息做判断？'],
  项目经历: ['挑一个差点延期的项目。目标是什么，你亲自改变了哪个环节？','讲一项你从零交付的任务。接手时有什么，交付时多了什么？'],
  项目追问: ['回到刚才的项目，如果去掉你负责的部分，结果会有什么不同？','刚才那段经历里，哪一个决定最难？你放弃了什么方案？'],
  结果验证: ['如果让另一位同事复核刚才的结果，你能提供哪些原始记录？','你的项目结果还可能由哪些外部因素造成？如何区分？'],
  岗位专业题: ['如果让你为「技能」相关的交付设计验收标准，你会优先检查哪三项？','请用「技能」相关的实际任务举例，比较两种做法的成本和适用条件。'],
  专业追问: ['刚才的方案依赖哪个关键假设？如何用最低成本验证？','如果第二天发现结果和预期相反，你会先查执行过程还是原有判断？为什么？'],
  工作情景: ['负责「岗位」的一项交付时，两位同事给出了相冲突的要求。你会如何明确验收条件？','你接手了「岗位」的一项半成品任务，文档已经过期。你会怎样判断能否按期交付？'],
  情景追问: ['如果刚才的方案只能投入原定一半的时间，你会把哪部分拆到下一期？','如果不能获得刚才提到的资源，你会怎样调整方案并告诉负责人？'],
  团队协作: ['举一次你主动向同事求助的例子。你怎么让对方快速理解问题？','讲一次你收到负面反馈后改变做法的经历。后来如何确认改动有效？'],
  实习安排: ['如果实习中遇到考试周，你会如何提前安排出勤和交接？','结合课表，介绍一下你能稳定投入的时段，以及最早到岗日期。'],
  候选人反问: ['如果可以和未来的导师聊五分钟，你会问哪两个问题来了解「岗位」？','关于这个团队怎样带实习生、怎样评价交付，你还想确认什么？']
}

export function chooseInterviewQuestion(turn, recent, job, skill, description, index) {
  if (turn.source === 'LLM') return turn
  const tasks = (description || '').split(/[。；;\r\n]+/u).map(line => line.trim().replace(/^\d+[、.．)）]\s*/u,'')).filter(line => line.length >= 4)
  const focus = tasks.length ? tasks[index % tasks.length].slice(0, 55) : skill || job
  const choices = [turn.question, ...(alternatives[turn.stage] || []).map(text =>
    ('针对「' + focus + '」，' + text.replaceAll('「岗位」', job).replaceAll('「技能」', skill || job)))]
  const lastSeen = text => recent.lastIndexOf(text)
  if (lastSeen(turn.question) < 0) return turn
  const oldest = Math.min(...choices.map(lastSeen))
  const pool = choices.filter(text => lastSeen(text) === oldest)
  return { ...turn, question: pool[Math.floor(Math.random() * pool.length)] }
}
