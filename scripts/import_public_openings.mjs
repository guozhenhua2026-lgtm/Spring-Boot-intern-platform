import fs from 'node:fs'
const rows = JSON.parse(fs.readFileSync('sql/raw/employer_public_openings.json','utf8').replace(/^\uFEFF/,''))
const literal = value => value == null ? 'NULL' : "CONVERT(X'" + Buffer.from(String(value)).toString('hex') + "' USING utf8mb4)"
console.log('START TRANSACTION;')
for(const j of rows){
  if(new URL(j.url).protocol !== 'https:' || new URL(j.source).protocol !== 'https:') throw Error('无效职位地址')
  const cities = Object.entries({'Hong Kong':'香港',Shanghai:'上海',Beijing:'北京',Shenzhen:'深圳'}).filter(([name])=>j.city.includes(name)).map(([,city])=>city)
  const city = cities.join('、') || j.city
  const category = /research|研究/i.test(j.title)?'研究':/developer|software|engineer/i.test(j.title)?'技术':/trad/i.test(j.title)?'金融财务':/编辑/.test(j.title)?'内容':'运营'
  const source = literal(j.source)
  console.log("INSERT INTO t_job_source(name,base_url,type) SELECT "+literal(j.company+'官方招聘专页')+","+source+",'CRAWL' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM t_job_source WHERE BINARY base_url="+source+");")
  const values=[j.title.trim(),j.company,city,category,j.date?.slice(0,10),j.url].map(literal).join(',')
  console.log("INSERT INTO t_job(title,company_name,city,category,publish_time,source_url,source_id,last_check_time) SELECT "+values+",id,NOW() FROM t_job_source WHERE BINARY base_url="+source+" AND NOT EXISTS(SELECT 1 FROM t_job WHERE BINARY source_url="+literal(j.url)+") LIMIT 1;")
  console.log("UPDATE t_job_source SET last_crawl_time=NOW(),job_count=(SELECT COUNT(*) FROM t_job WHERE source_id=t_job_source.id AND status=1) WHERE BINARY base_url="+source+";")
}
console.log('COMMIT;')
