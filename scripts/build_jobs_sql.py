import json
import re
import datetime

rows = json.load(open("D:/temp/netease_all.json", encoding="utf-8"))

NOISE = re.compile(r"[\s!-/:-@\[-`{-~，。、；：？！“”‘’（）【】《》·…]+")


def fnv(s):
    h = 0xcbf29ce484222325
    b = s.encode("utf-16-le")
    for i in range(0, len(b), 2):
        c = b[i] | (b[i + 1] << 8)
        h = ((h ^ c) * 0x100000001b3) & 0xFFFFFFFFFFFFFFFF
    return h


def simhash_hex(text):
    clean = NOISE.sub("", text.lower())
    if not clean:
        return "0" * 16
    grams = [clean] if len(clean) <= 3 else [clean[i:i + 3] for i in range(len(clean) - 2)]
    v = [0] * 64
    for g in grams:
        h = fnv(g)
        for i in range(64):
            v[i] += 1 if (h >> i) & 1 else -1
    f = 0
    for i in range(64):
        if v[i] > 0:
            f |= 1 << i
    return "%016x" % f


def esc(s):
    if s is None:
        return "NULL"
    s = str(s).replace("\\", "\\\\").replace("'", "''")
    s = s.replace("\r\n", "\n").replace("\r", "\n")
    return "'" + s + "'"


def brand(p):
    p = (p or "").strip()
    if not p or p == "其他":
        return "网易"
    return p


values = []
skipped = 0
for r in rows:
    title = (r.get("name") or "").strip()
    if not title:
        skipped += 1
        continue

    company = brand(r.get("productName"))
    city = (r.get("workPlaceNameList") or ["未知"])[0].rstrip("市") or "未知"
    category = (r.get("firstPostTypeName") or "").strip() or None
    desc = (r.get("description") or "").strip()
    req = (r.get("requirement") or "").strip()
    edu = (r.get("reqEducationName") or "").strip() or None
    ts = r.get("updateTime")
    pub = datetime.datetime.fromtimestamp(ts / 1000).strftime("%Y-%m-%d %H:%M:%S") if ts else None
    fp = simhash_hex("|".join([title, company, city, desc]))
    url = f"https://hr.163.com/position/detail?id={r['id']}"

    values.append("(" + ",".join([
        esc(title), esc(company), esc(city), esc(category), esc(edu), esc(desc), esc(req),
        esc(url), esc(pub), esc(fp), "1", "0", "1",
    ]) + ")")

print("rows:", len(values), "skipped:", skipped)

header = """-- ============================================================
-- 真实岗位数据导入（来源：网易招聘官网 hr.163.com 公开实习岗位）
-- 采集时间：2026-11-20    采集条数：%d
-- 说明：仅采集公开可见的岗位信息，字段与官网一致。
--       官网不公开薪资，故 salary_min/salary_max 留空，前端显示“面议”。
-- ============================================================
USE intern_platform;

SET FOREIGN_KEY_CHECKS = 0;
DELETE FROM t_job_tag;
DELETE FROM t_favorite;
DELETE FROM t_apply_record;
DELETE FROM t_notice;
DELETE FROM t_subscription;
DELETE FROM t_job;
SET FOREIGN_KEY_CHECKS = 1;

-- 数据来源
DELETE FROM t_job_source;
INSERT INTO t_job_source (id, name, base_url, type, last_crawl_time, job_count) VALUES
  (1, '网易招聘官网', 'https://hr.163.com', 'CRAWL', NOW(), %d);

INSERT INTO t_job
(title, company_name, city, category, edu_require, description, requirement,
 source_url, publish_time, fingerprint, status, view_count, merged_count)
VALUES
""" % (len(values), len(values))

footer = """;

UPDATE t_job_source SET job_count = (SELECT COUNT(*) FROM t_job) WHERE id = 1;
SELECT COUNT(*) AS imported, MIN(publish_time) AS oldest, MAX(publish_time) AS newest FROM t_job;
"""

with open("D:/temp/intern-platform/sql/real_jobs.sql", "w", encoding="utf-8") as f:
    f.write(header + ",\n".join(values) + footer)

print("written -> sql/real_jobs.sql")
