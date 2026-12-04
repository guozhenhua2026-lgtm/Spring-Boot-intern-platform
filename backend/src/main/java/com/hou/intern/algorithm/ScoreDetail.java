package com.hou.intern.algorithm;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Data
@AllArgsConstructor
public class ScoreDetail {

    /** 总分 0~100 */
    private double total;

    /** 各维度得分，按固定顺序输出，方便前端画雷达图 */
    private Map<String, Double> parts;

    /** 给用户看的推荐理由 */
    private List<String> reasons;

    /** 各维度满分，用于前端展示进度条 */
    private Map<String, Double> fullMarks;

    public static ScoreDetail empty() {
        return new ScoreDetail(0, new LinkedHashMap<>(), new ArrayList<>(), new LinkedHashMap<>());
    }

    public static Map<String, Double> fullMarksOf(MatchWeights w) {
        Map<String, Double> m = new LinkedHashMap<>();
        m.put("技能", w.skill);
        m.put("城市", w.city);
        m.put("薪资", w.salary);
        m.put("出勤", w.days);
        m.put("新鲜度", w.freshness);
        m.put("热度", w.popularity);
        return m;
    }
}
