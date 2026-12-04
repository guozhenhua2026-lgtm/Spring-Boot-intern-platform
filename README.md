# 拾职 · 实习岗位聚合与求职训练平台

拾职是一个面向大学生的实习岗位聚合、个性化推荐和面试训练项目。后端使用 Spring Boot，前端使用 Vue 3。项目包含公开岗位采集、岗位去重、简历解析、岗位匹配、招聘日程、AI 模拟面试、计算机题库和在线编程等模块。

## 功能

- 岗位广场：按专业大类、小类、城市和来源筛选企业官网公开岗位。
- 个性化推荐：结合技能、城市、薪资、出勤、新鲜度和站内浏览数据计算匹配度。
- 岗位去重：使用 SimHash 和公司一致性约束识别重复发布。
- 简历管理：支持教育经历、实习经历、项目经历、技能标签和 PDF 文本解析。
- 投递追踪：记录投递状态、提醒和漏斗数据。
- AI 模拟面试：根据岗位描述、简历和题库生成问题，支持视频回答、语音转写和面试报告。
- 面试报告：保存每场面试的岗位、时间、问答和总结，并可按原题重新练习。
- 计算机八股与在线编程：包含分类题库、收藏、掌握状态和多语言判题入口。

## 技术栈

| 层 | 技术 |
|---|---|
| 后端 | Java 17、Spring Boot 3.2、MyBatis-Plus、JWT、BCrypt |
| 数据库 | MySQL 8 |
| 前端 | Vue 3、Vite 5、Vue Router、Element Plus、ECharts、Three.js |
| 语音 | Vosk Browser 与中文离线模型 |
| 大模型 | 任意 OpenAI 兼容接口，默认关闭 |
| 测试与 CI | JUnit 5、Maven Verify、GitHub Actions |

## 目录

```text
intern-platform/
├── backend/                  Spring Boot API
├── frontend/                 Vue 3 应用
│   ├── src/data/bank/        计算机题库
│   ├── src/views/            页面
│   └── public/speech/        本地中文语音模型
├── scripts/                  企业官网采集、快照导入与数据整理脚本
├── sql/                      建表、标签和公开岗位快照
├── .github/workflows/ci.yml  持续集成
├── .env.example              环境变量模板
└── SECURITY.md               部署与漏洞报告说明
```

## 本地启动

### 1. 准备环境

- JDK 17
- Maven 3.9 或更高版本
- Node.js 20 或更高版本
- MySQL 8

### 2. 初始化数据库

```powershell
mysql -u root -p < sql/schema.sql
mysql -u root -p intern_platform < sql/tags_expand.sql
```

已有数据库升级时，再按需执行 `sql/chat.sql`、`sql/migrate_resume_sections.sql` 和 `sql/fix_*.sql`。

公开岗位快照可按下面的“岗位数据”章节导入。没有岗位快照时，系统仍可注册账号并使用题库与面试训练功能。

### 3. 配置环境变量

复制 `.env.example` 中的变量名，在当前 PowerShell 会话中设置。`JWT_SECRET` 必须使用至少 32 个字符的随机值。

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/intern_platform?useUnicode=true&characterEncoding=utf-8&useSSL=false&serverTimezone=Asia/Shanghai&allowPublicKeyRetrieval=true"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="你的数据库密码"
$env:JWT_SECRET="至少32位的随机构造密钥"
$env:CORS_ALLOWED_ORIGINS="http://localhost:5173"
$env:APP_DEMO_DATA_ENABLED="true"
```

`APP_DEMO_DATA_ENABLED=true` 只建议用于本地演示，它会创建公开示例账号。面向外部访问时保持 `false`。

### 4. 启动后端

```powershell
cd backend
mvn spring-boot:run
```

API 默认监听 `http://localhost:8090`。

### 5. 启动前端

```powershell
cd frontend
npm ci
npm run dev
```

打开 `http://localhost:5173`。

启用示例数据后可使用：

- 学生：`student / 123456`
- 管理员：`admin / 123456`

## 大模型与语音

大模型默认关闭。启用 OpenAI 兼容服务时设置：

```powershell
$env:LLM_ENABLED="true"
$env:LLM_BASE_URL="https://api.deepseek.com/v1"
$env:LLM_API_KEY="你的服务端密钥"
$env:LLM_MODEL="deepseek-chat"
```

不要把密钥写入 `application.yml`、前端代码或 Git。未配置模型时，面试、题库和标签功能会使用本地规则与内置内容。

中文语音识别模型位于 `frontend/public/speech/zh-cn-0.22.tar.gz`，首次进入面试时由浏览器加载。麦克风和摄像头权限由浏览器管理。

## 岗位数据

项目只保留企业官网公开岗位数据和对应来源链接。原始快照位于 `sql/raw/`，覆盖报告位于 `sql/raw/官网采集覆盖.csv`。

从仓库根目录导入官方快照：

```powershell
node scripts/official_jobs.mjs | mysql -u root -p intern_platform
node scripts/import_public_openings.mjs | mysql -u root -p intern_platform
```

后端默认会在启动后和企业官网同步任务中检查岗位是否仍然存在。已撤下的岗位会标记为下线，未完整核验的采集结果不会用于批量下线。同步逻辑需要 Node.js 和 `frontend/sync-careers.mjs`。

`sql/legacy/seed.sql` 是早期演示数据。早期工作区中的第三方招聘平台快照和专用采集脚本已通过 `.gitignore` 排除，不属于公开发布的数据集。

## 测试与构建

```powershell
cd frontend
npm ci
npm run build

cd ..\backend
mvn verify
```

GitHub Actions 会对 `main` 和 `master` 分支执行同样的前端构建和后端测试。

## 部署边界

- 在线判题会执行用户提交的代码。公开部署前必须把执行环境放入隔离容器，限制 CPU、内存、运行时间、文件系统、网络和系统调用。
- 当前 SQL 判题直接使用应用数据库连接，只适合可信的本地或受控环境。
- CORS 来源由 `CORS_ALLOWED_ORIGINS` 控制。生产环境应填写实际前端域名。
- 简历、面试录像、上传文件和本地日志不应进入 Git。
- 公开岗位同步应遵守来源网站条款和访问频率限制。

更完整的安全说明见 [SECURITY.md](SECURITY.md)。

## 第三方资源

React Bits 适配组件、Vosk 和 Fusion Pixel 字体的来源及许可说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 许可证

原创代码采用 [MIT License](LICENSE)。你可以使用、复制、修改、合并、发布、分发、再许可和销售本项目，但需要保留版权声明与许可证文本。

项目包含的 React Bits 适配组件、Vosk、Fusion Pixel 字体和其他第三方资源继续适用各自许可证，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
