package com.hou.intern.llm;

import com.hou.intern.entity.Job;
import com.hou.intern.llm.InterviewPrepService.Answer;
import java.util.List;
import java.util.regex.Pattern;

/** The same interview agenda guides live generation and offline practice. */
final class InterviewFlow {
    record Stage(String label, String focus, String coaching) {}
    static final List<Stage> STAGES = List.of(
            new Stage("开场", "自我介绍", "用一分钟把你的方向、一段相关经历和想做的工作串起来。"),
            new Stage("专业基础", "选一个岗位核心概念，用具体例子考察原理和边界", "用一个例子解释概念，再说明它的适用条件。"),
            new Stage("专业实操", "换一个岗位知识点，给定输入和目标，要求具体实现", "说清输入、操作步骤和预期输出。"),
            new Stage("方案取舍", "针对上题中的方法，改变一个条件，比较两种专业方案", "指出改变哪个条件会影响你的选择，并解释原因。"),
            new Stage("结果验证", "用岗位专业方法验证结果，区分两个可能原因", "给一个可核对的基准和能区分原因的验证步骤。"),
            new Stage("岗位专业题", "用岗位领域的实际问题考察专业方法", "把处理过程拆成第一步、判断依据和验收方式。"),
            new Stage("专业追问", "检验上一题回答的假设或适用边界", "挑一个方案可能失效的条件，说明你会观察什么信号。"),
            new Stage("工作情景", "给出一个贴合岗位职责的情景，观察问题拆解", "从现有信息出发，指出还缺哪条证据以及如何取得。"),
            new Stage("情景追问", "给上题增加时间或资源约束，追问取舍", "明确保留什么、推迟什么，以及你愿意承担的风险。"),
            new Stage("候选人反问", "邀请候选人提问", "问一个能帮助你判断岗位是否合适的问题，例如第一项交付怎样验收。")
    );

    private record Case(String terms, String craft, String scenario) {}
    private static final List<Case> CASES = List.of(
            new Case("全栈|full.?stack", "数据库有一张收藏表，两个客户端同时收藏同一条内容。如何设计唯一约束和接口返回值，使重试仍得到一致结果？", "搜索框连续输入两个词，旧请求最后才返回，页面却显示旧结果。你如何设计前端状态更新并验证修复？"),
            new Case("审计|会计|财务", "一笔十二月收款对应明年交付的服务，本期现金流和收入分别怎么处理，依据是什么？", "期末应收账款明细与总账有差异，你会怎样追到原始凭证并确认差异所属期间？"),
            new Case("电气|硬件|电子工程", "采样一条带有高频噪声的传感器信号，怎样选择采样率和滤波位置以避免混叠？", "传感器读数随负载切换产生尖峰，你会在哪里测量以区分供电扰动与信号线耦合？"),
            new Case("音游|音乐游戏|谱面", "同一首曲子要做普通和困难两张谱面，你会怎样拉开难度，同时保留同一种节奏感？", "试玩时，新手大多在副歌前退出，熟练玩家却觉得太简单。你会先看哪段游玩记录？"),
            new Case("作者社群|创作者激励", "如果要提高合作作者的投稿积极性，你会怎样区分投稿流程的阻力和激励不足？", "核心作者发稿变少，但群里答疑的消息变多。你会查哪一段投稿流程？"),
            new Case("游戏策划|系统策划|游戏设计", "设计一个新手任务，你会用什么办法判断玩家真正学会了核心操作？", "一个奖励活动上线后参与人数上升，次日回来的玩家却少了。你会怎么查？"),
            new Case("数据分析|商业分析|数据科学", "要向团队汇报次日留存，你会怎样定义用户群、时间窗口和分母？", "看板里的留存突然下降，但各渠道都说流量正常。拿到明细后你先查什么？"),
            new Case("前端|前端开发|web开发", "列表页在低端手机上滚动卡顿，你会怎样定位开销最大的环节？", "一个页面在开发机上打开很快，线上用户却频繁遇到白屏。你会怎样缩小排查范围？"),
            new Case("后端|服务端|java开发|软件开发|研发工程", "一次请求变慢了，你怎样把耗时定位到应用、数据库或外部依赖？", "活动开始后用户连续点击导致重复订单，你准备怎样保证处理结果一致？"),
            new Case("产品经理|产品实习|产品助理", "用户反复提出一个功能，你怎么判断他们真正想解决的问题？", "新流程点击率提高了，最终完成率却下降了。你会怎样决定要不要继续放量？"),
            new Case("运营|市场营销|新媒体", "策划一次拉新活动时，你会用什么办法区分新增用户和本来就会来的用户？", "内容曝光翻倍，报名人数却没变。你会先检查转化过程中的哪一步？"),
            new Case("视觉设计|交互设计|用户体验|ui设计", "同一个任务有两版交互方案，你会如何组织一次有区分度的可用性测试？", "测试时用户都说界面好用，却反复点错下一步。你会怎样找出原因？"),
            new Case("测试开发|软件测试|测试工程", "需求只给了一条主流程，你会怎样选出首批最值得覆盖的边界用例？", "一个缺陷只在少数用户设备上出现，现有日志又不足。你会怎样推进定位？")
    );
    private static final Pattern NUMBER = Pattern.compile("[0-9０-９]+(?:[.．][0-9０-９]+)?[%％万倍条人天秒次个]?");

    static String localQuestion(Job job, List<Answer> history) {
        int i = history.size();
        String last = i == 0 ? "" : history.get(i - 1).answer().strip();
        String quote = "你刚才说“" + InterviewPrepService.excerpt(last, 36) + "”。";
        String task = detail(job.getDescription(), i, job.getTitle());
        return switch (i) {
            case 0 -> "岗位提到「" + task + "」。挑一段最接近这项工作的经历，说说你交付了什么？";
            case 1 -> roleCase(job, 5, task);
            case 2 -> roleCase(job, 7, task);
            case 3 -> quote + "如果不能使用你刚才选择的方法，另一种实现需要改变哪些输入或步骤，代价是什么？";
            case 4 -> {
                var number = NUMBER.matcher(last);
                if (number.find()) yield "针对「" + task + "」，你提到“" + number.group() + "”。这个数字是怎么得出的，有什么可以用来对照？";
                yield "针对「" + task + "」，" + quote + "你后来看到什么变化，让你判断当时的做法有效？";
            }
            case 5 -> "针对「" + task + "」，选一项容易被忽视的边界条件。你会构造什么样本来检验它，预期看到什么结果？";
            case 7 -> "执行「" + task + "」后出现间歇性错误。你会记录哪些中间结果，以区分输入异常和处理步骤出错？";
            case 6 -> {
                if (uncertain(last)) yield "我们把范围缩小。只做一个最小实验，你想先确认哪个未知条件？";
                if (last.matches("(?s).*(访谈|反馈|问卷|用户说).*")) yield quote + "如果用户说的和他们实际做的不一致，你打算怎样核实？";
                yield quote + "什么现象会让你放弃这个判断，改查另一个方向？";
            }
            case 8 -> uncertain(last) ? "假设明天就要给负责人一个初步判断，你今天能先找谁、拿到什么信息？"
                    : quote + "现在只剩半天，而且只能找一位同事帮忙。你会先保留哪一步？";
            case 9 -> "关于「" + task + "」的目标、协作或验收，你最希望向团队确认什么？";
            default -> throw new IllegalArgumentException("面试已结束");
        };
    }

    private static String detail(String text, int index, String fallback) {
        if (text == null || text.isBlank()) return fallback;
        var lines = Pattern.compile("[。；;\\r\\n]+").splitAsStream(text)
                .map(line -> line.strip().replaceFirst("^(?:岗位职责|任职要求|工作内容)[：:]\\s*|^[0-9]+[、.．)）]\\s*", ""))
                .filter(line -> line.length() >= 4 && !line.endsWith("："))
                .toList();
        return lines.isEmpty() ? fallback : InterviewPrepService.excerpt(lines.get(index % lines.size()), 55);
    }

    static String closing(Job job, String question) {
        if (question.matches("(?s).*(没什么想问|没有问题|没有其他问题|暂时没有|没有了).*"))
            return "好的，感谢你今天的分享。我们一起回看刚才的几个回答。";
        if (question.matches("(?s).*(出勤|每周|几天|实习期|几个月|多久).*")) {
            String days = job.getDaysPerWeek() == null ? "" : "每周出勤 " + job.getDaysPerWeek() + " 天";
            String months = job.getDurationMonths() == null ? "" : "实习周期 " + job.getDurationMonths() + " 个月";
            String terms = String.join("，", java.util.stream.Stream.of(days, months).filter(s -> !s.isEmpty()).toList());
            return terms.isEmpty() ? "招聘信息里没有列出具体的出勤安排，这一点可以留到和招聘方沟通时确认。"
                    : "这份岗位公开的实习安排是：" + terms + "。具体开始日期可以和招聘方确认。";
        }
        String duty = InterviewPrepService.firstTask(job.getDescription());
        if (!duty.isEmpty() && question.matches("(?s).*(日常|主要工作|主要做|工作内容|具体工作).*"))
            return "岗位说明中列出的一项日常工作是“" + duty + "”。实际项目分工需要向团队确认。";
        return "这个问题可以带到正式面试中向团队确认。感谢你今天的分享，接下来一起回看你的作答。";
    }

    static boolean uncertain(String words) {
        return words.matches("(?s).*(不知道|不会做|没做过|没有经验|不清楚|想不到|不太会|没经验).*");
    }

    static String roleCase(Job job, int turn, String task) {
        String title = job.getTitle().toLowerCase(java.util.Locale.ROOT);
        String description = (title + " " + job.getDescription() + " " + job.getRequirement()).toLowerCase(java.util.Locale.ROOT);
        for (String scope : List.of(title, task, description)) {
            for (Case item : CASES) {
                if (Pattern.compile(item.terms()).matcher(scope).find()) return "结合「" + task + "」，" + (turn == 5 ? item.craft() : item.scenario());
            }
        }
        if (turn == 5) return "接到“" + task + "”这项任务后，你会先拿到哪些输入，怎样判断第一版交付合格？";
        return "假设你交付了第一版“" + task + "”，使用方反馈和预期不一致。你会怎样查出偏差发生在哪里？";
    }
}
