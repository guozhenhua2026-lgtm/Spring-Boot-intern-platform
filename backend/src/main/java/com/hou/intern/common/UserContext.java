package com.hou.intern.common;

/**
 * 当前登录用户上下文，请求结束后必须 clear，避免线程池复用导致串号。
 */
public class UserContext {

    private static final ThreadLocal<LoginUser> HOLDER = new ThreadLocal<>();

    public record LoginUser(Long id, String username, String role) {
        public boolean isAdmin() {
            return "ADMIN".equals(role);
        }
    }

    public static void set(LoginUser user) {
        HOLDER.set(user);
    }

    public static LoginUser get() {
        LoginUser user = HOLDER.get();
        if (user == null) {
            throw new BizException(401, "登录已失效，请重新登录");
        }
        return user;
    }

    public static Long userId() {
        return get().id();
    }

    /** 管理员接口守卫 */
    public static void requireAdmin() {
        if (!get().isAdmin()) {
            throw new BizException(403, "这个操作需要管理员权限");
        }
    }

    public static void clear() {
        HOLDER.remove();
    }
}
