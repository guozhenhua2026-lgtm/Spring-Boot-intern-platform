package com.hou.intern.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import java.time.LocalTime;
import java.time.ZoneId;

@Service
@RequiredArgsConstructor
public class JobSyncTask {
    private final JobHealthService sync;
    @Value("${app.crawler.auto-sync:true}")
    private boolean enabled;

    @EventListener(ApplicationReadyEvent.class)
    public void startup() {
        if(enabled) sync.start(false);
    }

    @Scheduled(cron="0 0,30 * * * ?", zone="Asia/Shanghai")
    public void refresh() {
        var now=LocalTime.now(ZoneId.of("Asia/Shanghai"));
        if(enabled && !sync.isRunning()) sync.start(now.getHour()==3 && now.getMinute()==30);
    }
}
