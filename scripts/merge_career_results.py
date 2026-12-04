"""Merge rendered Chinese internship directories into the Scrapling CSV export."""
import csv
import json
from pathlib import Path

root = Path("sql/raw")
def read_csv(name):
    with (root/name).open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))

def save_csv(name, records):
    target=root/name
    temp=target.with_suffix(".tmp")
    with temp.open("w",encoding="utf-8-sig",newline="") as file:
        writer=csv.DictWriter(file,fieldnames=list(records[0]))
        writer.writeheader()
        writer.writerows(records)
    temp.replace(target)

records={row["官网原文"]:row for row in read_csv("官网实习岗位.csv")}
audit=read_csv("官网采集覆盖.csv")
for name,site in [("bytedance","https://jobs.bytedance.com"),("bilibili","https://jobs.bilibili.com"),("kuaishou","https://zhaopin.kuaishou.cn")]:
    postings=json.loads((root/f"{name}_internships.json").read_text(encoding="utf-8-sig"))
    for j in postings:
        records[j["url"]]=dict(公司=j["company"],岗位=j["title"],地点=j["city"],职责=j["description"],要求=j.get("requirement",""),官网原文=j["url"])
    for row in audit:
        if row["入口"]==site:
            row["采集岗位数"]=str(len(postings))
            row["采集情况"]="官网动态列表采集，按实习类型、城市和职位编号筛选去重"
save_csv("官网实习岗位.csv",list(records.values()))
save_csv("官网采集覆盖.csv",audit)
print("exported",len(records))
