# 成都火锅文化数字展示与体验平台

> Chengdu Hotpot Culture Digital Display & Experience Platform

以 **知识图谱** 为核心，把成都火锅背后的食材、产地、技艺、老字号与非遗传承关联成可探索的数字文化空间；同时提供 DIY 底料模拟、涮煮计时、高德地图导览与趣味问答等沉浸式体验。

[功能一览](#核心功能) · [技术架构](#技术架构) · [快速开始](#快速开始) · [部署指南](#部署指南) · [目录结构](#目录结构) · [开源许可](#开源许可)

---

## 项目亮点

| 能力 | 说明 |
| :--- | :--- |
| 交互式知识图谱 | Neo4j 存图，支持子图加载、邻居扩展、最短路径发现与力导向可视化 |
| 多媒体文化百科 | 时间轴、食材溯源、实体详情与百科列表 |
| DIY 互动实验室 | 底料配比模拟 + 2D 涮煮计时助手 |
| 数字化火锅地图 | 高德地图标注老字号与文化地标 |
| 成长与用户体系 | 注册登录（JWT）、等级经验与个人中心 |

面向文化爱好者、游客与教学场景，在浏览器内即可完成「看—探—玩」闭环。

---

## 核心功能

- **知识图谱探索**（`PROTOTYPES/graph-explorer.html`）  
  种子子图、节点扩展、路径查询、过滤与详情抽屉。
- **文化百科与时间轴**  
  百科列表、实体详情、火锅史记、食材溯源专题。
- **DIY 与游戏化**  
  底料配方、涮煮计时、知识问答、探索报告。
- **地图导览**  
  数字化火锅地图（高德 JS API）。
- **用户中心**  
  注册 / 登录、个人主页。

前端原型位于 `PROTOTYPES/`，可直接用静态服务器打开；图谱与鉴权等接口由 `BACKEND/` 提供。

---

## 技术架构

```
[ Web 原型 PROTOTYPES ]  ──REST──►  [ Spring Boot 3 /api/v1 ]
                                         │
                    ┌────────────────────┼────────────────────┐
                    ▼                    ▼                    ▼
                 MySQL              Neo4j                 高德地图
            用户 / 百科等         知识图谱节点与边         JS API 配置
```

| 层级 | 技术选型 |
| :--- | :--- |
| 前端原型 | HTML / CSS / JS，D3 力导向图谱，Three.js 首页氛围 |
| 后端 | Java 17、Spring Boot 3.2、Spring Security + JWT、Spring Data JPA / Neo4j |
| 关系库 | MySQL 8（当前默认；仓库亦提供 PostgreSQL 脚本备选） |
| 图数据库 | Neo4j 5.x（Bolt `7687`） |
| 地图 | 高德 Maps JS API 2.0 |

主要开放接口（context-path：`/api/v1`）：

| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| GET | `/system/health` | 健康检查 |
| GET | `/system/map-config` | 地图前端配置 |
| POST | `/auth/register` | 注册 |
| POST | `/auth/login` | 登录，返回 JWT |
| GET | `/graph/subgraph` | 以中心节点取子图 |
| GET | `/graph/expand/{id}` | 扩展邻居 |
| GET | `/graph/path` | 最短路径 |

更完整的需求与架构说明见 `DOCS/md/`。

---

## 环境要求

- **JDK 17+**
- **Maven 3.8+**
- **MySQL 8+**
- **Neo4j 5+**（需开启 Bolt，默认端口 `7687`）
- （可选）本地静态服务器：Python 3 / Node `npx serve` 等

---

## 快速开始

### 1. 克隆仓库

```bash
git clone https://github.com/Waterym-sym/Hotpot_Immersive_Platform.git
cd Hotpot_Immersive_Platform
```

### 2. 初始化 MySQL

```bash
mysql -u root -p < DATABASE/init_mysql.sql
```

按需修改 `BACKEND/src/main/resources/application.yml` 中的数据源账号密码（默认库名 `hotpot_db`）。

### 3. 初始化 Neo4j

1. 启动 Neo4j，确认用户名/密码与 `application.yml` 中 `spring.neo4j` 一致（示例为 `neo4j` / `12345678`）。
2. 在 Neo4j Browser 或 `cypher-shell` 中执行：

```bash
# 示例：使用 cypher-shell
cypher-shell -u neo4j -p 你的密码 -f DATABASE/init_neo4j.cypher
```

脚本会清空当前图并写入演示节点与关系。如需重新生成 Cypher，可在 `DATABASE/` 下运行：

```bash
python generate_init.py
```

### 4. 启动后端

```bash
cd BACKEND
mvn spring-boot:run
```

启动成功后：

- API 根路径：`http://localhost:8080/api/v1`
- 健康检查：`http://localhost:8080/api/v1/system/health`

### 5. 打开前端原型

推荐用静态服务托管 `PROTOTYPES`（避免部分浏览器对 `file://` 的限制）：

```bash
# Python
cd PROTOTYPES
python -m http.server 5500
```

浏览器访问：`http://localhost:5500/index.html`  
图谱页会请求 `http://127.0.0.1:8080/api/v1`（见 `PROTOTYPES/js/graphApi.js`）。

---

## 部署指南

### 配置说明

核心配置文件：`BACKEND/src/main/resources/application.yml`

| 配置项 | 含义 | 生产建议 |
| :--- | :--- | :--- |
| `spring.datasource.*` | MySQL 连接 | 使用强密码；勿提交真实生产口令 |
| `spring.neo4j.*` | Neo4j Bolt 与认证 | 限制网络访问；定期备份图数据 |
| `spring.security.jwt.secret` | JWT 签名密钥 | 更换为足够长的随机串 |
| `server.port` / `context-path` | 默认 `8080`，`/api/v1` | 可前置 Nginx 反代 |
| `map.amap.*` | 高德 Key / 安全密钥 | 用环境变量覆盖：`AMAP_JS_API_KEY`、`AMAP_SECURITY_JS_CODE` |

示例（Linux / macOS）：

```bash
export AMAP_JS_API_KEY=你的Key
export AMAP_SECURITY_JS_CODE=你的安全密钥
cd BACKEND && mvn -DskipTests package
java -jar target/culture-platform-0.0.1-SNAPSHOT.jar
```

Windows PowerShell：

```powershell
$env:AMAP_JS_API_KEY="你的Key"
$env:AMAP_SECURITY_JS_CODE="你的安全密钥"
cd BACKEND
mvn -DskipTests package
java -jar target/culture-platform-0.0.1-SNAPSHOT.jar
```

### 推荐生产拓扑

1. **MySQL / Neo4j**：独立主机或容器，仅内网对应用开放。
2. **后端**：`mvn package` 后以 `java -jar` 或 systemd / Docker 守护进程运行。
3. **前端**：将 `PROTOTYPES/` 部署到 Nginx / CDN 静态目录。
4. **反向代理示例（Nginx）**：

```nginx
server {
    listen 80;
    server_name your.domain.com;

    location / {
        root /var/www/hotpot/PROTOTYPES;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    location /api/v1/ {
        proxy_pass http://127.0.0.1:8080/api/v1/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

若前后端不同源，请收紧 `WebConfig` 中的 CORS（当前开发环境为 `*`），并将 `graphApi.js` 的 API Base 改为实际后端地址。

### 数据库备选

- 当前后端默认连接 **MySQL**（与 `init_mysql.sql` 对齐）。
- `DATABASE/init_postgres.sql` 为 PostgreSQL 版本脚本；若改用 PostgreSQL，需同步修改 `pom.xml` 驱动与 `application.yml` 数据源方言。

### 验证清单

- [ ] `GET /api/v1/system/health` 返回 `UP`
- [ ] Neo4j 中存在演示节点（如食材、地点）
- [ ] 打开 `graph-explorer.html` 可加载子图并可扩展节点
- [ ] 注册 / 登录流程可用
- [ ] 地图页能正常加载高德底图（已配置有效 Key）

---

## 目录结构

```
Hotpot_Immersive_Platform/
├── BACKEND/                 # Spring Boot 后端
│   ├── pom.xml
│   └── src/main/java/com/hotpot/culture/
├── DATABASE/                # MySQL / PostgreSQL / Neo4j 初始化脚本
├── DOCS/md/                 # 需求、功能、架构、UI 等设计文档
├── PROTOTYPES/              # 可交互 Web 原型（入口 index.html）
├── LICENSE
└── README.md
```

演示视频等大型媒体文件默认不纳入 Git，请本地另行存放。

---

## 文档索引

| 文档 | 路径 |
| :--- | :--- |
| 需求规格说明书 | `DOCS/md/需求文档.md` |
| 功能详细设计 | `DOCS/md/功能文档.md` |
| 技术架构 | `DOCS/md/技术架构文档.md` |
| 流程与用例 | `DOCS/md/流程与用例文档.md` |
| UI 设计 | `DOCS/md/UI设计文档.md` |
| 任务清单 | `DOCS/md/Tasks.md` |

---

## 开源许可

本项目采用 [MIT License](LICENSE) 开源。欢迎 Issue / PR 共同完善图谱数据、交互体验与部署方案。

---

## 致谢

感谢成都火锅文化研究者、非遗传承人及相关开源社区（Spring、Neo4j、D3.js 等）为本项目提供的灵感与基础设施。
