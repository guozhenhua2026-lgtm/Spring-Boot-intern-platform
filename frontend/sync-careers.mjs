import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'

const [site, mode, output] = process.argv.slice(2)
const full = mode === 'full'
const rows = []
const seen = new Set()
let complete = false
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const plain = s => (s || '').replace(/<br\s*\/?>|<\/p>/gi,'\n').replace(/<[^>]+>/g,'').replaceAll('&nbsp;',' ').trim()
function add(url,title,company,city,category,description,requirement,date) {
  if (!title || !city || !description || !url || !company) throw Error('Incomplete posting')
  rows.push({url,title,company,city,category,description:plain(description),requirement:plain(requirement),date})
}
async function get(url, options) {
  const res = await fetch(url,{...options,signal:AbortSignal.timeout(25000)})
  if (!res.ok) throw Error('HTTP '+res.status)
  return res
}
async function networkSource() {
  let offset=0,page=1
  while(true) {
    let list,total
    if(site==='netease'){
      const data=(await (await get('https://hr.163.com/api/hr163/position/queryPage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({currentPage:page,pageSize:50,workType:1})})).json()).data
      list=data.list;total=data.total
      for(const j of list){
        seen.add(String(j.id))
        if(Number(j.workType)===1)add('https://hr.163.com/position/detail?id='+j.id,j.name,j.productName,j.workPlaceNameList.map(s=>s.replace(/市$/,'')).join('、'),j.firstPostTypeName,j.description,j.requirement,j.updateTime)
      }
    }else{
      const data=await (await get('https://www.amazon.jobs/en/search.json?country=CHN&base_query=intern&result_limit=100&offset='+offset)).json()
      list=data.jobs;total=data.hits
      for(const j of list){
        seen.add(j.job_path)
        if(j.country_code==='CHN' && /\bintern(ship)?\b/i.test(j.title))add('https://www.amazon.jobs'+j.job_path,j.title,j.company_name,({Shanghai:'上海',Shenzhen:'深圳',Beijing:'北京'})[j.city]||j.city,j.job_category==='Solutions Architect'?'解决方案架构':'软件开发',j.description,j.basic_qualifications,Date.parse(j.posted_date+' UTC'))
      }
    }
    offset+=list.length
    if(!Number.isInteger(Number(total)) || !list.length && offset<total)throw Error('Incomplete page')
    if(offset>=total){complete=seen.size===Number(total);break}
    if(!full && page>=3)break
    page++
    await sleep(600)
  }
}
async function boardSource(){
  const sika=site==='sika'
  const tenant=sika?'SikaAG':'Continental'
  const api='https://api.smartrecruiters.com/v1/companies/'+tenant+'/postings'
  const index=new Map()
  if(sika){
    let offset=0
    do{
      const d=await (await get('https://www.sika.com/en/career/jobs/_jcr_content/content/layoutcontainer_1337473725/first/jobposting.listing.json?country=cn&offset='+offset)).json()
      for(const item of d.items) index.set(item.title+'|'+item.location,item.url)
      if(offset+d.items.length>=d.totalItems)break
      if(!d.items.length || d.nextOffset<=offset)throw Error('Incomplete Sika catalogue')
      offset=d.nextOffset
    }while(true)
  }else{
    const html=await (await get('https://jobs.continental.com/en/a-z-liste/')).text()
    for(const m of html.matchAll(/href="(https:\/\/jobs\.continental\.com\/en\/detail-page\/job-detail\/(REF\w+)-[^"]+)"/g))index.set(m[2],m[1])
  }
  let offset=0
  while(true){
    const d=await (await get(api+'?country=cn&limit=100&offset='+offset)).json()
    for(const j of d.content){
      seen.add(j.id)
      if(j.location.country?.toLowerCase()!=='cn'||!(/\bintern(ship)?\b|实习/i.test(j.name)||j.typeOfEmployment?.id==='intern'))continue
      const detail=await (await get(api+'/'+j.id)).json()
      const matches=[...index.entries()].filter(([key])=>key.startsWith(j.name+'|'))
      const url=sika?(matches.find(([key])=>key.includes(j.location.city)) || (matches.length===1 && matches[0]))?.[1]:index.get(detail.refNumber)
      if(!url)throw Error('Official detail link unavailable')
      add(url,j.name,sika?'西卡':'大陆集团',({'He Fei Shi':'合肥','Yang Pu Qu':'上海',Wuhan:'武汉'})[j.location.city]||j.location.city,({Research:'研发',Purchasing:'采购','Customer Service':'客户服务',Other:'其他'})[detail.function?.label]||detail.function?.label,detail.jobAd.sections.jobDescription.text,detail.jobAd.sections.qualifications?.text,Date.parse(detail.releasedDate))
    }
    offset+=d.content.length
    if(offset>=d.totalFound){complete=seen.size===d.totalFound;break}
    if(!d.content.length)throw Error('Incomplete company catalogue')
    await sleep(600)
  }
}
const browserConfig={
  bytedance:['https://jobs.bytedance.com/campus/position','/search/job/posts','atsx'],
  bilibili:['https://jobs.bilibili.com/campus/positions?type=0','/position/positionList','ant'],
  kuaishou:['https://zhaopin.kuaishou.cn/#/official/trainee/','/positions/simple','ant']
}
const domestic=/^(北京|上海|深圳|广州|杭州|成都|武汉|西安|南京|苏州|厦门|长沙|重庆|合肥|天津|济南|青岛|珠海|福州|大连|无锡|东莞|郑州|石家庄|南宁|贵阳|昆明|沈阳|宁波|温州|南昌|哈尔滨|长春|香港|台北|澳门|铜仁)市?$/
async function browserSource(){
  const [url,endpoint,prefix]=browserConfig[site]
  const browser=await chromium.launch({channel:process.env.CAREERS_BROWSER_CHANNEL || 'msedge'})
  try{
    const p=await browser.newPage()
    const response=()=>p.waitForResponse(r=>r.url().includes(endpoint)&&r.status()===200,{timeout:30000})
    let [res]=await Promise.all([response(),p.goto(url)])
    let expected,offset=0
    for(let page=1;;page++){
      const json=await res.json()
      const d=json.data||json.result
      const list=d.job_post_list||d.list
      const total=Number(d.count??d.total)
      if(!Array.isArray(list)||!Number.isInteger(total)||(!list.length&&offset<total))throw Error('Incomplete browser page')
      expected??=total
      let cells=[]
      if(site==='kuaishou' && list.length){
        await p.waitForFunction(name=>[...document.querySelectorAll('tbody tr')].some(tr=>tr.innerText.includes(name)),list[0].name,{timeout:12000})
        cells=await p.locator('tbody tr').evaluateAll(rs=>rs.map(r=>[...r.querySelectorAll('td')].map(td=>td.innerText.trim())))
      }
      for(const j of list){
        seen.add(String(j.id))
        if(site==='bytedance'){
          const city=(j.city_list?.length?j.city_list:[j.city_info]).map(c=>c?.name).filter(c=>domestic.test(c)).join('、')
          if(city&&j.recruit_type?.name==='实习')add(url+'/'+j.id+'/detail',j.title,'字节跳动',city,j.job_category?.name,j.description,j.requirement,j.publish_time)
        }else if(site==='bilibili'){
          if(j.workLocation?.split(/[,，/、]/).some(c=>domestic.test(c)))add(url.split('?')[0]+'/'+j.id,j.positionName,'哔哩哔哩',j.workLocation,j.postCodeName,j.positionDescription,'',j.pushTime)
        }else{
          const c=cells.find(c=>c[0]===j.name)
          if(!c)throw Error('Incomplete position table')
          if(j.positionNatureCode==='C002' && c[2].split(/[,，/、]/).some(city=>domestic.test(city)))add(url+'job-info/'+j.id,j.name,'快手',c[2],c[1],j.description,j.positionDemand,j.updateTime)
        }
      }
      offset+=list.length
      if(offset>=total){complete=total===expected&&seen.size===total;break}
      if(!full&&page>=3)break
      await sleep(650)
      const a=p.locator('li.'+prefix+'-pagination-item-'+(page+1)+' a')
      await a.waitFor({timeout:10000})
      ;[res]=await Promise.all([response(),a.evaluate(el=>el.click())])
    }
  }finally{await browser.close()}
}
async function shanbaySource(){
  const base='https://app.mokahr.com/social-recruitment/shanbay/187942'
  const browser=await chromium.launch({channel:'msedge'})
  try {
    const page=await browser.newPage()
    await page.goto(base+'#/jobs')
    async function resultCount(){
      await page.waitForFunction(()=>/\d+\s*结果/.test(document.body.innerText))
      return Number((await page.locator('body').innerText()).match(/(\d+)\s*结果/)[1])
    }
    const cards=page.locator('div[class*="card-content-"]')
    await cards.first().waitFor()
    const total=await resultCount()
    if(total<1)throw Error('Unconfirmed empty catalogue')
    let scanned=0
    for(let pageNumber=1;scanned<total;pageNumber++){
      const count=await cards.count()
      if(!count)throw Error('Missing job cards')
      for(let i=0;i<count;i++){
        const card=cards.nth(i)
        const title=await card.locator('span[class^="title-"]').innerText()
        const info=await card.innerText()
        if(!info.includes('实习'))continue
        await card.locator('span[class^="title-"]').click()
        await page.waitForURL(url=>url.hash.startsWith('#/job/'))
        const url=page.url()
        if(seen.has(url))throw Error('Repeated posting')
        seen.add(url)
        const published=info.match(/发布于\s*(\d{4}-\d{2}-\d{2})/)
        rows.push({title,url,city:'官网未注明',company:'扇贝',date:published?Date.parse(published[1]+'T00:00:00+08:00'):null})
        await page.goBack()
        await resultCount()
      }
      scanned+=count
      if(scanned<total)await page.getByText(String(pageNumber+1),{exact:true}).last().click()
    }
    complete=scanned===total && await resultCount()===total
    if(!complete)throw Error('Catalogue changed')
  } finally { await browser.close() }
}
if(site==='shanbay')await shanbaySource()
else if(browserConfig[site])await browserSource()
else if(['sika','continental'].includes(site))await boardSource()
else await networkSource()
const verifiedCatalogue=site==='shanbay' && complete
if(!rows.length && !verifiedCatalogue)throw Error('No verified internship listings')
writeFileSync(output,JSON.stringify({complete,verifiedCatalogue,rows}))
