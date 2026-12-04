"""Inspect rendered navigation for public internship listings on previously checked sites."""
import csv
import json
import re
import sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from scrapling.fetchers import Fetcher, StealthyFetcher

root=Path("sql/raw")
def inspect(row):
    url=row["入口"]
    web=urlsplit(url)
    origin=web.scheme+"://"+web.netloc
    links=[]
    try:
        r=Fetcher.get(origin+"/robots.txt",timeout=8,retries=0)
        if r.status not in (200,404,410): return []
        policy=RobotFileParser()
        policy.parse(r.body.decode("utf8","replace").splitlines() if r.status==200 else [])
        if not policy.can_fetch("InternPlatformBot",url): return []
        page=StealthyFetcher.fetch(url, executable_path=sys.argv[1],headless=True,
            solve_cloudflare=False,timeout=14000,wait=1000,load_dom=True)
        for a in page.css("a[href]"):
            label=a.get_all_text(strip=True)
            dest=urljoin(page.url,a.attrib["href"])
            if re.search(r"实习|實習|internship",label,re.I) and dest.startswith("https://") and len(label)<250:
                links.append(dict(企业=row["企业"],入口=url,链接文字=label,链接=dest))
    except Exception as e:
        print(web.netloc,str(e)[:85],flush=True)
    return links

rows=list(csv.DictReader((root/"官网采集覆盖.csv").open(encoding="utf-8-sig")))
with (root/"动态官网实习入口.csv").open("w",encoding="utf-8-sig",newline="") as f:
    w=csv.DictWriter(f,fieldnames=["企业","入口","链接文字","链接"])
    w.writeheader()
    with ThreadPoolExecutor(max_workers=3) as pool:
        for results in pool.map(inspect,[r for r in rows if r["采集情况"].startswith("检查") and r["采集岗位数"]=="0"]):
            w.writerows(results);f.flush()
