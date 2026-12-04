package com.hou.intern.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hou.intern.algorithm.TagExtractor;
import com.hou.intern.common.BizException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import java.net.URI;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
@RequiredArgsConstructor
@Slf4j
public class JobHealthService {
    private record Source(String key,String name,String origin,String postingPrefix) {
        Source(String key,String name,String origin){this(key,name,origin,origin+"/");}
    }
    private static Source board(String key,String name,String prefix){
        return new Source(key,name,"https://boards-api.greenhouse.io/v1/boards/"+key+"/jobs",prefix);
    }
    private static final List<Source> SOURCES = List.of(
        new Source("netease","网易","https://hr.163.com"),new Source("amazon","亚马逊","https://www.amazon.jobs"),
        new Source("sika","西卡","https://www.sika.com"),new Source("continental","大陆集团","https://jobs.continental.com"),
        new Source("bilibili","哔哩哔哩","https://jobs.bilibili.com"),new Source("kuaishou","快手","https://zhaopin.kuaishou.cn"),
        new Source("bytedance","字节跳动","https://jobs.bytedance.com"),
        new Source("shanbay","扇贝","https://app.mokahr.com/social-recruitment/shanbay/187942","https://app.mokahr.com/social-recruitment/shanbay/187942#/job/"),
        board("worldquant","WorldQuant","https://job-boards.greenhouse.io/worldquant/jobs/"),
        board("imc","IMC","https://job-boards.eu.greenhouse.io/imc/jobs/"),
        board("flowtraders","Flow Traders","https://job-boards.greenhouse.io/flowtraders/jobs/"),
        board("quberesearchandtechnologies","Qube Research & Technologies","https://job-boards.greenhouse.io/quberesearchandtechnologies/jobs/"),
        board("jumptrading","Jump Trading","https://www.jumptrading.com/hr/job?gh_jid="),
        board("towerresearchcapital","Tower Research Capital","https://www.tower-research.com/open-positions/?gh_jid="));
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final TagExtractor tags;
    private final TransactionTemplate transactions;
    private final AtomicBoolean running = new AtomicBoolean();
    private final Map<String,String> states = new java.util.concurrent.ConcurrentHashMap<>();
    private volatile LocalDateTime lastRunTime;
    @Value("${app.crawler.script:../frontend/sync-careers.mjs}")
    private String script;

    public List<Map<String,Object>> sources(){
        List<Map<String,Object>> list=new ArrayList<>();
        for(Source s:SOURCES){
            var row=new LinkedHashMap<String,Object>();
            row.put("name",s.name());
            var times=db.queryForList("select last_crawl_time from t_job_source where base_url=? order by id limit 1",s.origin());
            row.put("lastSuccess",times.isEmpty()?null:times.get(0).get("last_crawl_time"));
            row.put("state",states.getOrDefault(s.key(),"等待同步"));
            list.add(row);
        }
        return list;
    }
    public Map<String,Object> status(){
        var out=new LinkedHashMap<String,Object>();
        out.put("running",running.get());out.put("lastRunTime",lastRunTime);out.put("sources",sources());
        return out;
    }
    public boolean isRunning(){return running.get();}
    public Map<String,Object> checkAsync(){return start(false);}
    public Map<String,Object> start(boolean full){
        if(!running.compareAndSet(false,true)) throw new BizException(409,"官网同步正在进行中");
        Thread worker=new Thread(()->{
            try{
                for(Source s:SOURCES){
                    states.put(s.key(),"同步中");
                    try{
                        JsonNode batch=collect(s,full);
                        transactions.executeWithoutResult(tx->apply(s,batch,full));
                        states.put(s.key(),full && !batch.path("complete").asBoolean()?"分页有变动，仅更新已核实岗位":"同步成功");
                    }catch(Exception ex){
                        states.put(s.key(),"本次失败，保留上次数据");
                        log.warn("官网同步失败 {}",s.name(),ex);
                    }
                }
                lastRunTime=LocalDateTime.now();
            }finally{running.set(false);}
        },"official-job-sync");
        worker.setDaemon(true);
        worker.start();
        return status();
    }
    private JsonNode collect(Source source,boolean full) throws Exception {
        if(source.origin().startsWith("https://boards-api.greenhouse.io/")) return collectPublicBoard(source);
        Path out=Files.createTempFile("official-jobs-", ".json");
        Process child=null;
        try{
            child=new ProcessBuilder("node",Path.of(script).toAbsolutePath().normalize().toString(),
                source.key(),full?"full":"latest",out.toString()).redirectError(ProcessBuilder.Redirect.INHERIT).start();
            if(!child.waitFor(full?50:3,TimeUnit.MINUTES)||child.exitValue()!=0) throw new IllegalStateException("采集未完成");
            var batch=json.readTree(out.toFile());
            if(batch==null||!batch.path("rows").isArray()||(batch.path("rows").isEmpty() && !batch.path("verifiedCatalogue").asBoolean()))throw new IllegalArgumentException("没有可核验岗位");
            return batch;
        }finally{
            if(child!=null && child.isAlive()){child.descendants().forEach(ProcessHandle::destroyForcibly);child.destroyForcibly();}
            Files.deleteIfExists(out);
        }
    }
    private JsonNode collectPublicBoard(Source source) throws Exception {
        var connection = (java.net.HttpURLConnection) URI.create(source.origin()).toURL().openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(25000);
        connection.setInstanceFollowRedirects(false);
        JsonNode catalogue;
        try {
            if(connection.getResponseCode()!=200) throw new IllegalStateException("公开目录读取失败");
            try(var input=connection.getInputStream()){ catalogue=json.readTree(input); }
        } finally { connection.disconnect(); }
        var jobs=catalogue.path("jobs");
        if(!jobs.isArray() || jobs.size()!=catalogue.path("meta").path("total").asInt(-1))
            throw new IllegalArgumentException("公开目录不完整");
        var batch=json.createObjectNode();
        var rows=batch.putArray("rows");
        Set<Long> ids=new HashSet<>();
        for(var job:jobs){
            String title=job.path("title").asText(""), city=job.path("location").path("name").asText("");
            if(!job.path("id").isIntegralNumber() || !ids.add(job.get("id").asLong()) || title.isBlank() || city.isBlank())
                throw new IllegalArgumentException("职位记录不完整");
            if(!title.matches("(?is).*(\\bintern(?:ship)?s?\\b|实习|實習).*") ||
               !city.matches("(?is).*(Hong Kong|Shanghai|Beijing|Shenzhen|Guangzhou|China|香港|上海|北京|深圳|广州).*")) continue;
            var row=rows.addObject();
            row.put("title",title).put("company",source.name()).put("city",city)
                .put("url",job.path("absolute_url").asText());
            String published=job.path("first_published").asText("");
            if(!published.isBlank())row.put("date",OffsetDateTime.parse(published).toInstant().toEpochMilli());
        }
        return batch.put("complete",true).put("verifiedCatalogue",true);
    }
    private void apply(Source s,JsonNode batch,boolean full){
        var ids=db.queryForList("select id from t_job_source where base_url=? for update",Long.class,s.origin());
        if(ids.isEmpty()){
            db.update("insert into t_job_source(name,base_url,type) values(?,?,'CRAWL')",s.name()+"招聘官网",s.origin());
            ids=db.queryForList("select id from t_job_source where base_url=?",Long.class,s.origin());
        }
        long source=ids.get(0);
        Map<String,Long> existing=new HashMap<>();
        db.query("select id,source_url from t_job where source_id=?",rs->{existing.put(rs.getString(2),rs.getLong(1));},source);
        Set<String> present=new HashSet<>();
        for(JsonNode j:batch.path("rows")){
            String url=j.path("url").asText();
            if(!url.startsWith(s.postingPrefix())||!present.add(url))throw new IllegalArgumentException("来源链接不匹配或重复");
            String title=j.path("title").asText(), company=j.path("company").asText(),city=j.path("city").asText();
            String category=j.path("category").asText("其他"),desc=j.path("description").asText(),req=j.path("requirement").asText("");
            LocalDateTime date=null;
            JsonNode raw=j.path("date");
            if(raw.isNumber())date=LocalDateTime.ofInstant(Instant.ofEpochMilli(raw.asLong()),ZoneId.of("Asia/Shanghai"));
            else if(raw.isTextual() && raw.asText().length()>=19)date=LocalDateTime.parse(raw.asText().substring(0,19).replace(' ','T'));
            Long id=existing.get(url);
            if(id==null){
                db.update("insert into t_job(title,company_name,city,category,description,requirement,publish_time,source_id,source_url,last_check_time) values(?,?,?,?,?,?,?,?,?,now())",title,company,city,category,desc,req,date,source,url);
                id=db.queryForObject("select last_insert_id()",Long.class);
                for(var tag:tags.extract(title,desc,req).entrySet())db.update("insert into t_job_tag(job_id,tag_id,weight) values(?,?,?)",id,tag.getKey(),tag.getValue());
            }else db.update("update t_job set title=?,company_name=?,city=?,category=?,description=?,requirement=?,publish_time=coalesce(?,publish_time),status=1,offline_reason=null,offline_time=null,last_check_time=now() where id=?",title,company,city,category,desc,req,date,id);
        }
        if(present.isEmpty() && !batch.path("verifiedCatalogue").asBoolean())throw new IllegalStateException("来源链接不匹配");
        if((full || batch.path("verifiedCatalogue").asBoolean()) && batch.path("complete").asBoolean()){
            existing.keySet().removeAll(present);
            for(long id:existing.values())db.update("update t_job set status=0,offline_reason='官网完整目录已撤下',offline_time=now() where id=? and status=1",id);
        }
        db.update("update t_job_source set last_crawl_time=now(),job_count=(select count(*) from t_job where source_id=? and status=1) where id=?",source,source);
    }
}
