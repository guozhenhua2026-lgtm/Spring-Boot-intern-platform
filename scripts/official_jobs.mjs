// Run from the repository root. Pipe the SQL output to the project MySQL database.
import fs from 'node:fs'
const raw = JSON.parse(fs.readFileSync('sql/raw/netease_current.json','utf8').replace(/^\uFEFF/,''))
const jobs = raw.filter(row => Number(row.workType) === 1)
if (!jobs.length || jobs.some(j => !j.id || !j.name || !j.workPlaceNameList?.length || !j.productName))
  throw new Error('Incomplete official snapshot')
const hex = value => value == null || value === '' ? 'NULL' : "CONVERT(X'" + Buffer.from(String(value)).toString('hex') + "' USING utf8mb4)"
const columns = ['title','company_name','city','category','edu_require','exp_require','description','requirement','source_url','publish_time']
console.log('SET NAMES utf8mb4; START TRANSACTION; CREATE TEMPORARY TABLE official LIKE t_job; ALTER TABLE official ADD INDEX idx_official_url (source_url); START TRANSACTION;')
for (const j of jobs) {
  const date = new Date(j.updateTime + 8*3600000).toISOString().slice(0,19).replace('T',' ')
  const row = [j.name.trim(),j.productName,j.workPlaceNameList.map(city=>city.replace(/市$/,'')).join('、'),j.firstPostTypeName,j.reqEducationName,j.reqWorkYearsName,j.description,j.requirement,'https://hr.163.com/position/detail?id='+j.id,date]
  console.log('INSERT INTO official ('+columns.join(',')+') VALUES ('+row.map(hex).join(',')+');')
}
const amazon = JSON.parse(fs.readFileSync('sql/raw/amazon_candidates.json','utf8').replace(/^\uFEFF/,''))
for (const j of amazon) {
  if (j.country_code !== 'CHN' || !/\bintern\b/i.test(j.title) || !/^\/en\/jobs\/\d+\/[\w-]+$/.test(j.job_path)) continue
  const clean = text => (text || '').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,'').trim()
  const city = {Beijing:'北京',Shanghai:'上海',Shenzhen:'深圳'}[j.city] || j.city
  const row = [j.title,j.company_name,city,j.job_category==='Solutions Architect'?'解决方案架构':'软件开发',null,null,clean(j.description),clean([j.basic_qualifications,j.preferred_qualifications].join('\n')),'https://www.amazon.jobs'+j.job_path,new Date(j.posted_date+' UTC').toISOString().slice(0,10)]
  console.log('INSERT INTO official ('+columns.join(',')+') VALUES ('+row.map(hex).join(',')+');')
}
const boards = JSON.parse(fs.readFileSync('sql/raw/company_boards.json','utf8').replace(/^\uFEFF/,''))
const employers = {Continental:['大陆集团','https://jobs.continental.com'], SikaAG:['西卡','https://www.sika.com']}
for (const [name, origin] of Object.values(employers)) {
  console.log("INSERT INTO t_job_source(name,base_url,type) SELECT "+hex(name+'招聘官网')+","+hex(origin)+",'CRAWL' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM t_job_source WHERE BINARY base_url="+hex(origin)+");")
}
for (const job of boards) {
  const [name, origin] = employers[job.tenant]
  if (new URL(job.url).origin !== origin) throw new Error('Invalid employer URL')
  const plain = html => (html || '').replace(/<\/p>|<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').trim()
  const city = {'He Fei Shi':'合肥','Yang Pu Qu':'上海',Wuhan:'武汉'}[job.city] || job.city
  const category = {Research:'研发',Purchasing:'采购','Customer Service':'客户服务', Other:'其他'}[job.category] || job.category
  const row = [job.name,name,city,category,null,null,plain(job.description),plain(job.requirement),job.url, new Date(job.date).toISOString().slice(0,10)]
  console.log('INSERT INTO official ('+columns.join(',')+') VALUES ('+row.map(hex).join(',')+');')
}
for (const [file, name, origin, path] of [
  ['bytedance_internships','字节跳动','https://jobs.bytedance.com','/campus/position/'],
  ['kuaishou_internships','快手','https://zhaopin.kuaishou.cn','/#/official/trainee/job-info/'],
  ['bilibili_internships','哔哩哔哩','https://jobs.bilibili.com','/campus/positions/']
]) {
  const postings = JSON.parse(fs.readFileSync('sql/raw/'+file+'.json','utf8'))
  console.log("INSERT INTO t_job_source(name,base_url,type) SELECT "+hex(name+'招聘官网')+","+hex(origin)+",'CRAWL' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM t_job_source WHERE BINARY base_url="+hex(origin)+");")
  for (const j of postings) {
    if (!j.url.startsWith(origin+path) || !j.description || !j.city) throw new Error('Invalid job: '+j.url)
    const date = typeof j.published === 'number' ? new Date(j.published+8*3600000).toISOString().slice(0,19).replace('T',' ') : j.published
    const row=[j.title,name,j.city,j.category,null,null,j.description,j.requirement,j.url,date]
    console.log('INSERT INTO official ('+columns.join(',')+') VALUES ('+row.map(hex).join(',')+');')
  }
}
const sourceId = "(SELECT MIN(s.id) FROM t_job_source s WHERE BINARY o.source_url LIKE CONCAT(s.base_url,'/%'))"
console.log(`
INSERT INTO t_job_source(name,base_url,type) SELECT '亚马逊招聘官网','https://www.amazon.jobs','CRAWL' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM t_job_source WHERE base_url='https://www.amazon.jobs');
SET @amazon=(SELECT id FROM t_job_source WHERE base_url='https://www.amazon.jobs' LIMIT 1);
SET @source=(SELECT id FROM t_job_source WHERE base_url='https://hr.163.com' LIMIT 1);
INSERT INTO t_job (${columns.join(',')},source_id,last_check_time)
 SELECT ${columns.map(c=>'o.'+c).join(',')},${sourceId},NOW() FROM official o
 LEFT JOIN t_job j ON j.source_url=o.source_url WHERE j.id IS NULL;
SELECT ROW_COUNT() AS new_records;
UPDATE t_job j JOIN official o ON j.source_url=o.source_url SET
 ${columns.filter(c=>c!=='source_url').map(c=>'j.'+c+'=o.'+c).join(',')},
 j.source_id=${sourceId},j.status=1,j.offline_reason=NULL,j.offline_time=NULL,j.last_check_time=NOW();
UPDATE t_job j LEFT JOIN official o ON j.source_url=o.source_url SET j.status=0,j.offline_time=NOW(),
 j.offline_reason=IF(j.source_id=@source,'本次官网实习列表未收录','历史第三方来源')
 WHERE j.status=1 AND o.id IS NULL AND (j.source_id=@source OR j.source_id IN(SELECT id FROM t_job_source WHERE base_url LIKE '%shixiseng.com%'));
INSERT IGNORE INTO t_job_tag(job_id,tag_id,weight)
 SELECT j.id,t.id,2 FROM t_job j JOIN official o ON o.source_url=j.source_url JOIN t_tag t
 ON t.category='SKILL' AND LOCATE(LOWER(t.name),LOWER(CONCAT_WS(' ',o.title,o.requirement,o.description)))>0
 AND (t.name NOT IN ('Go','Java') OR LOWER(CONCAT_WS(' ',o.title,o.requirement,o.description)) REGEXP CONCAT('(^|[^a-z])',LOWER(t.name),'([^a-z]|$)'));
UPDATE t_job_source s SET job_count=(SELECT COUNT(*) FROM t_job j WHERE j.source_id=s.id AND j.status=1);
UPDATE t_job_source SET last_crawl_time=NOW() WHERE id IN (@source,@amazon);
COMMIT;`)
