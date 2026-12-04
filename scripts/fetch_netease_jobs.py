import json
import time
import urllib.request
import urllib.error

API = "https://hr.163.com/api/hr163/position/queryPage"
HEADERS = {
    "Content-Type": "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    "Referer": "https://hr.163.com/",
    "Origin": "https://hr.163.com",
}


def fetch(page, size=20):
    body = json.dumps({"currentPage": page, "pageSize": size, "keyword": "实习"}).encode()
    req = urllib.request.Request(API, data=body, headers=HEADERS, method="POST")
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))


all_rows = []
page = 1
total_pages = 1
while page <= total_pages:
    try:
        res = fetch(page)
    except Exception as e:
        print(f"page {page} failed: {e}")
        break
    if res.get("code") != 200:
        print(f"page {page} bad code {res.get('code')}")
        break
    data = res["data"]
    total_pages = data["pages"]
    for p in data["list"]:
        all_rows.append(p)
    print(f"page {page}/{total_pages} -> {len(data['list'])} (accum {len(all_rows)})")
    page += 1
    time.sleep(0.35)

with open("D:/temp/netease_raw.json", "w", encoding="utf-8") as f:
    json.dump(all_rows, f, ensure_ascii=False, indent=1)

print("TOTAL", len(all_rows))
print("SAMPLE:")
for k, v in all_rows[0].items():
    print(" ", k, "=", str(v)[:80])
