package com.hou.intern.algorithm;

import java.util.ArrayList;
import java.util.List;

/**
 * SimHash 文本指纹。
 * 原理：把文本切成 n-gram，每个片段哈希成 64 位，按位加权投票，
 * 最终得到一串 64 位指纹。两段文本越相似，指纹的汉明距离越小。
 * 用途：识别同一岗位在多个平台重复发布的情况。
 */
public final class SimHash {

    private static final int BITS = 64;
    private static final int N_GRAM = 3;
    private static final String NOISE = "[\\s\\p{Punct}，。、；：？！“”‘’（）【】《》·…]+";

    private SimHash() {
    }

    public static long hash(String text) {
        if (text == null || text.isBlank()) {
            return 0L;
        }
        List<String> tokens = tokens(text);
        int[] vector = new int[BITS];
        for (String token : tokens) {
            long h = fnv1a64(token);
            for (int i = 0; i < BITS; i++) {
                if (((h >>> i) & 1L) == 1L) {
                    vector[i]++;
                } else {
                    vector[i]--;
                }
            }
        }
        long fingerprint = 0L;
        for (int i = 0; i < BITS; i++) {
            if (vector[i] > 0) {
                fingerprint |= (1L << i);
            }
        }
        return fingerprint;
    }

    public static String hashHex(String text) {
        return String.format("%016x", hash(text));
    }

    public static int hamming(long a, long b) {
        return Long.bitCount(a ^ b);
    }

    /**
     * 相似度 0~1，1 表示完全一致
     */
    public static double similarity(long a, long b) {
        return 1.0 - (double) hamming(a, b) / BITS;
    }

    public static double similarity(String textA, String textB) {
        return similarity(hash(textA), hash(textB));
    }

    private static List<String> tokens(String text) {
        String clean = text.toLowerCase().replaceAll(NOISE, "");
        List<String> list = new ArrayList<>();
        if (clean.length() <= N_GRAM) {
            list.add(clean);
            return list;
        }
        for (int i = 0; i + N_GRAM <= clean.length(); i++) {
            list.add(clean.substring(i, i + N_GRAM));
        }
        return list;
    }

    /**
     * FNV-1a 64 位哈希，比 String.hashCode 分布更均匀
     */
    private static long fnv1a64(String s) {
        long hash = 0xcbf29ce484222325L;
        for (int i = 0; i < s.length(); i++) {
            hash ^= s.charAt(i);
            hash *= 0x100000001b3L;
        }
        return hash;
    }
}
