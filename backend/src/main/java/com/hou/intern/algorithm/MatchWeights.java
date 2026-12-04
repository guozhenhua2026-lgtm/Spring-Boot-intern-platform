package com.hou.intern.algorithm;

/**
 * 匹配权重。默认值即论文中使用的权重方案，
 * 前端可以通过接口传参动态调整，用于演示不同权重下的排序差异。
 */
public class MatchWeights {

    public double skill = 40;
    public double city = 15;
    public double salary = 15;
    public double days = 10;
    public double freshness = 10;
    public double popularity = 10;

    public static MatchWeights defaults() {
        return new MatchWeights();
    }

    /**
     * 归一化，保证各项之和为 100，防止前端传参后分数溢出
     */
    public MatchWeights normalize() {
        double sum = skill + city + salary + days + freshness + popularity;
        if (sum <= 0) {
            return defaults();
        }
        MatchWeights w = new MatchWeights();
        double k = 100.0 / sum;
        w.skill = skill * k;
        w.city = city * k;
        w.salary = salary * k;
        w.days = days * k;
        w.freshness = freshness * k;
        w.popularity = popularity * k;
        return w;
    }
}
