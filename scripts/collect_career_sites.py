"""Collect public internship listings and record the coverage of each career site."""
import csv
import json
import logging
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser

from scrapling.fetchers import Fetcher

logging.getLogger("scrapling").setLevel(logging.ERROR)
ROOT = Path("sql/raw")
AGENT = "InternPlatformBot"
HEADERS = {"User-Agent": AGENT}
INTERNSHIP = re.compile(r"实习|實習|\bintern(?:ship)?\b", re.I)
CAREER = re.compile(r"招聘|加入我们|career|campus|intern|实习|职位", re.I)


def collect(item):
    url, companies = item
    origin = "https://" + urlsplit(url).netloc
    jobs = []
    notes = []
    policy = RobotFileParser()
    def fetch(address, body=None):
        if not policy.can_fetch(AGENT, address):
            raise ValueError("robots.txt 限制此路径")
        time.sleep(max(0.5, policy.crawl_delay(AGENT) or 0))
        opts = dict(headers=HEADERS, timeout=12, retries=0)
        response = Fetcher.post(address, json=body, **opts) if body is not None else Fetcher.get(address, **opts)
        if response.status != 200:
            raise ValueError("HTTP " + str(response.status))
        return response
    def add(title, city, link, desc, requirement=""):
        if title and city and desc and link.startswith(origin + "/"):
            jobs.append(dict(公司=companies[0], 岗位=title, 地点=city, 职责=desc, 要求=requirement, 官网原文=link))
    try:
        rules = Fetcher.get(origin+"/robots.txt", headers=HEADERS, timeout=10, retries=0)
        if rules.status not in (200,404,410):
            raise ValueError("robots.txt HTTP " + str(rules.status))
        policy.parse(rules.body.decode("utf8","replace").splitlines() if rules.status == 200 else [])
        if origin == "https://hr.163.com":
            page = 1
            while True:
                resp = fetch(origin+"/api/hr163/position/queryPage", {"currentPage":page,"pageSize":50,"workType":1}).json()["data"]
                for row in resp["list"]:
                    if str(row.get("workType"))=="1":
                        add(row["name"],"、".join(row["workPlaceNameList"]),origin+"/position/detail?id="+str(row["id"]),row["description"],row.get("requirement"))
                        if jobs and jobs[-1]["官网原文"].endswith("="+str(row["id"])):
                            jobs[-1]["公司"]=row.get("productName") or "网易"
                if page>=resp["pages"]: break
                page+=1
            notes.append("已遍历接口分页")
        elif origin == "https://www.amazon.jobs":
            offset=0
            while True:
                data=fetch(origin+"/en/search.json?country=CHN&base_query=intern&result_limit=100&offset="+str(offset)).json()
                for row in data["jobs"]:
                    if row["country_code"]=="CHN" and INTERNSHIP.search(row["title"]):
                        add(row["title"],row["city"],origin+row["job_path"],row["description"],row["basic_qualifications"])
                offset+=len(data["jobs"])
                if offset>=data["hits"] or not data["jobs"]: break
            notes.append("已遍历实习搜索分页")
        else:
            seen=set()
            queue=[url]
            while queue and len(seen)<12:
                link=queue.pop(0)
                if link in seen: continue
                seen.add(link)
                page=fetch(link)
                for script in page.css('script[type="application/ld+json"]::text').getall():
                    try: nodes=json.loads(script)
                    except ValueError: continue
                    if isinstance(nodes,dict): nodes=nodes.get("@graph",[nodes])
                    for node in nodes if isinstance(nodes,list) else []:
                        if not isinstance(node,dict) or node.get("@type")!="JobPosting" or not INTERNSHIP.search(node.get("title","")): continue
                        loc=node.get("jobLocation",[])
                        for place in (loc if isinstance(loc,list) else [loc]):
                            addr=place.get("address",{}) if isinstance(place,dict) else {}
                            if isinstance(addr,dict) and re.search(r'China|中国|"CN"',json.dumps(addr.get("addressCountry"),ensure_ascii=False),re.I):
                                add(node["title"],addr.get("addressLocality"),urljoin(link,node.get("url") or link),node.get("description"))
                for a in page.css("a[href]"):
                    target=urljoin(page.url,a.attrib["href"]).split("#")[0]
                    label=a.get_all_text(strip=True)
                    if target.startswith(origin+"/") and target not in seen and target not in queue and CAREER.search(label+" "+target):
                        if INTERNSHIP.search(label): queue.insert(0,target)
                        else: queue.append(target)
            notes.append(f"检查 {len(seen)} 页，待解析 {len(queue)} 条入口；完整度未确认")
    except Exception as exc:
        notes.append(str(exc)[:220])
    return companies,url,jobs," / ".join(notes)


def main():
    sites={}
    for name,career,home in csv.reader(Path(sys.argv[1]).read_text(encoding="utf-8-sig").splitlines(),delimiter="\t"):
        url=career if career.startswith("https://") else home
        if url.startswith("https://"): sites.setdefault(url,[]).append(name)
    sites.update({"https://www.amazon.jobs":["亚马逊"],"https://jobs.continental.com/en/a-z-liste/":["大陆集团"],"https://www.sika.com/en/career/jobs.html":["西卡"]})
    rows={}
    with (ROOT/"官网采集覆盖.csv").open("w",encoding="utf-8-sig",newline="") as out, (ROOT/"官网实习岗位.csv").open("w",encoding="utf-8-sig",newline="") as listings:
        audit=csv.writer(out); audit.writerow(["企业","入口","采集岗位数","采集情况"])
        writer=csv.DictWriter(listings,fieldnames=["公司","岗位","地点","职责","要求","官网原文"]);writer.writeheader()
        with ThreadPoolExecutor(max_workers=10) as pool:
            for names,url,found,status in pool.map(collect,sites.items()):
                unique={r["官网原文"]:r for r in found}
                for link,row in unique.items():
                    if link not in rows:
                        writer.writerow(row);rows[link]=row
                audit.writerow(["、".join(names),url,len(unique),status]);out.flush();listings.flush()
    print("sites",len(sites),"jobs",len(rows))

if __name__=="__main__":
    main()
