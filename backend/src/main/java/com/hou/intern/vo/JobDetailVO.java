package com.hou.intern.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;

@Data
@EqualsAndHashCode(callSuper = true)
public class JobDetailVO extends JobCardVO {

    private String description;
    private String requirement;
    private String sourceName;
    private String sourceUrl;
    private String expRequire;
    /** 下线原因：有值说明是源站撤下，为空说明是被去重合并掉了 */
    private String offlineReason;
    /** 该岗位的标签及权重，用于详情页展示 */
    private java.util.List<TagWeightVO> tagWeights;

    @Data
    public static class TagWeightVO {
        private Long tagId;
        private String name;
        private Integer weight;

        public TagWeightVO(Long tagId, String name, Integer weight) {
            this.tagId = tagId;
            this.name = name;
            this.weight = weight;
        }
    }
}
