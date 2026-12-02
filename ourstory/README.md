# 二人世界 · OurStory

情侣私密生活记录项目骨架。仅双人访问，无公开分享。H5 + 微信/支付宝/抖音小程序一套代码。

> 状态：**已在本机实际启动并跑通**（2026-12-02 复验）。后端 API + Postgres 全链路冒烟通过，前端 H5 为「暖屿」设计系统（温暖奶油/珊瑚玫瑰风）。业务闭环：建档 → 日记图文视频 → 回忆录 → AI。

### 当前运行实例（本机实测）
| 服务 | 本机地址 | 局域网地址（手机用） | 状态 |
|---|---|---|---|
| **H5 前端** | http://localhost:5180 | **http://172.20.10.10:5180** | ✅ 运行中（**注意不是 5173——被本机其它项目占用**） |
| 后端 API | http://localhost:3000 | http://172.20.10.10:3000 | ✅ 运行中 |
| Postgres | localhost:5432 | — | ✅ healthy，9 张表已建 |
| MinIO | localhost:9000 | — | ⚠️ 未启动（镜像源拉不到，素材上传暂不可用；已降级为告警不崩溃） |

> 架构说明：Redis 已移除（后端未实际使用），现由 **db + server 两个容器**组成，`docker compose up -d` 一条命令管理全部。

测试账号：昵称 `阿泽` / 密码 `test123456`（邀请码 `K-3zv2T5Xf`）。DeepSeek 未配 Key，AI 走 mock 模式。

### 📱 手机局域网访问（两台手机）
1. 两台手机与本机连**同一个 WiFi**（或本机开热点让手机连）。
2. 手机浏览器打开：**http://172.20.10.10:5180**
3. 用上面的测试账号登录即可。

**自动适配原理**：前端 `web/src/api/index.ts` 的 `resolveBaseUrl()` 按来源判断——本机访问走 `localhost:3000`，IP 访问走 `同IP:3000`，域名访问走同源；后端 CORS 通过 `CORS_LAN=true` 放行私有网段任意端口。所以换 WiFi 后 IP 变了也能用，只需把 URL 里的 IP 换成新的。

**换网络后查本机 IP**：`ifconfig en0 | grep 'inet '`（取 `inet` 后面的地址，通常是 `192.168.x.x` / `10.x.x.x` / `172.20.x.x`）。

**手机连不上排查顺序**：①是否同一 WiFi；②本机 IP 是否变了；③macOS 系统设置 → 网络 → 防火墙是否拦截了 node/Docker（可临时关闭防火墙验证）。

**手机端调试（vConsole）**：开发模式下页面右下角有绿色 `vConsole` 按钮，点开可看 Log / Network / Storage / System，方便手机局域网调试。URL 加 `?vconsole=0` 可关闭按钮，`?vconsole=1` 可在生产构建强制开启。仅 H5 端接入，小程序端不受影响（条件编译隔离）。实现见 `web/src/main.ts`。

### 档案页编辑 + 邀请码分享（2026-12-02）
- **档案页可编辑**：登录后在「我的档案」页，本人卡片右上角 ✎ 可改亲密称呼/身高/体重/生日/星座/喜好；「我们的锚点」✎ 可改确定关系日/初见日/异地；纪念日与共同清单各有「＋添加」及删除（清单可点方框勾选完成）；「私密小档案」轻触解锁后可编辑保存（AES 加密）。
- **邀请码分享**：档案页顶部粉色卡片显示邀请码 + 「📋 复制」按钮，复制到剪贴板。对方在登录页选「加入」，填邀请码 + 昵称 + 密码即可入住（一个关系空间最多 2 人）。
- 后端相关接口：`PATCH /profiles/member|couple|sensitive`、`POST/PATCH/DELETE /profiles/anniversaries`、`POST/PATCH/DELETE /profiles/bucket`、`PATCH /profiles/bucket/:id/toggle`；`GET /profiles/me` 返回 `me`(当前成员id) 与 `couple.invite_code`。

### 2026-11-25 晚间修复（登录 + UI 重做）
- **登录失败根因**：前端 API 封装多写了 `/api` 前缀（后端无此全局前缀），所有请求 404；且 H5 端口 5173 被本机另一项目（JobNavigator）占用，浏览器实际打开的是错误页面。已修：去掉 `/api`、端口改 5180（在 `src/manifest.json` 的 `h5.devServer.port` 配置，uni-app CLI 会忽略 vite.config 的 server.port 与 `--port` 参数）。
- **UI 全面重做**：从冷灰 `#F2F1F4` 换成「暖屿」设计系统——奶油暖白底 `#FDF9F5` + 珊瑚赤陶主色 + 雾玫瑰/暖杏/鼠尾草辅助色；暖色光晕、柔和卡片阴影、情感化文案与 emoji、双心 logo 呼吸动效。设计 token 见 `web/src/styles/tokens.css`。七个页面全部重做。
- 全局加 `box-sizing: border-box` 修复 uni-app H5 下 padding 撑破视口的问题。

---

## 一、5 项决策在本项目的落点

| 决策 | 落点 |
|---|---|
| 成熟产品字段补全 | `server/src/db/init.sql` 的 members / couples / anniversaries / bucket_list；`docs/设计系统-配色定稿.md` 之外见方案文档 |
| iOS 26 风格 | `web/src/styles/tokens.css`（玻璃仅用于控制层、同心圆角、深色/无障碍降级）；原型见 `../方案-v2-iOS26风格.html` |
| 私有云 | `docker-compose.yml`（Postgres + Server；MinIO 可选 profile），全私有组件，无公共云盘 |
| H5 + 三端小程序 | `web/` uni-app Vue3+TS，`web/src/platform/index.ts` 平台差异层 |
| DeepSeek 按量 | `server/src/modules/ai/deepseek.provider.ts` 含 2026-11 最新模型名与价格表、缓存命中计价、高峰翻倍、月度额度 |

**DeepSeek 现状（2026-11 核实，直接影响代码）**
- 模型名用 `deepseek-flash`（V4.1-Flash，1M 上下文，**原生图像理解**）与 `deepseek-v4-pro`。旧的 `deepseek-chat` / `deepseek-reasoner` 已退役，**代码中没有使用旧名**。
- 回忆录文本 → `deepseek-flash`；图片裁剪建议 → `deepseek-flash` 视觉理解，实际裁剪在前端 Canvas 本地完成。
- **DeepSeek 没有视频生成 API** → `video.provider.ts` 是适配器占位，当前返回 `not_enabled`。要开视频生成需另接可灵/即梦等，接口已预留、业务层无需改。
- 价格（元/百万 token，空闲时段）：flash 输入未命中 ¥1 / 命中 ¥0.02 / 输出 ¥4；高峰（工作日 9-12、14-18 北京时间）翻倍，代码自动计算并写入 `ai_usage` 账本。

---

## 二、本地启动（域名未备案阶段）

### 前置
- Node 18+ / 20+，Docker + Docker Compose
- （可选）DeepSeek API Key：没有也能跑，AI 会自动进入 **mock 模式**，全链路可联调

### 1. 启动后端依赖与服务
```bash
cp .env.example .env
# 编辑 .env：至少改 JWT_SECRET；有 Key 就填 DEEPSEEK_API_KEY

docker compose up -d --build
```
服务：
- API：`http://localhost:3000`
- MinIO 控制台：`http://localhost:9001`（账号密码见 .env）
- Postgres：`localhost:5432`，Redis：`localhost:6379`

首次启动会自动执行 `server/src/db/init.sql` 建表。

### 2. 启动前端 H5
```bash
cd web
npm install                  # 依赖版本已固定在 package.json（官方模板成套版本 3.0.0-5030420261029002）
npm run dev:h5               # 浏览器打开 http://localhost:5180（端口见 src/manifest.json h5.devServer.port）
```

> 为什么版本写死：uni-app 编译器包必须成套同版本，npm 的 `latest` tag 停留在老 alpha，手写或让 npm 自动解析极易装出跑不起来的组合。本项目已按官方 `uni-preset-vue#vite-ts` 模板锁定版本，`npm install` 即可。`--host 0.0.0.0` 已写入 dev:h5 脚本，确保浏览器能从 IPv4 访问。

### 3. 走通一遍
1. H5 打开 → 注册（创建小宇宙）→ 复制邀请码
2. 另一浏览器/无痕窗口 → 加入伴侣 → 填入邀请码（验证「最多双人」限制）
3. 首页看恋爱天数 → 记一笔（加图/视频）→ 碎片列表
4. 回忆录页选时间段 → 生成草稿 → 保存定稿
5. 档案页看字段分级；敏感信息点击后从 AES-GCM 解密读取

---

## 三、域名备案下来后如何切到小程序

1. 把私有云部署到**有公网 IP 的服务器**，域名完成 ICP 备案，配 HTTPS（Let's Encrypt）。
2. `.env` 的 `PUBLIC_BASE_URL` 改为 `https://你的域名`；收紧 CORS 为该域名。
3. `web/src/api/index.ts` 中非 H5 分支的 `https://你的备案域名` 替换为真实域名。
4. 各小程序后台配置 request / uploadFile 合法域名白名单：
   - 微信：开发管理 → 开发设置 → 服务器域名
   - 支付宝：小程序后台 → 设置 → 域名白名单
   - 抖音：开发者后台 → 设置 → 服务器域名
5. `web/src/manifest.json` 填入三方 AppID，编译：
   ```bash
   npm run build:mp-weixin && npm run build:mp-alipay && npm run build:mp-toutiao
   ```
6. 各端分别提审（抖音内容审核较严，类目选工具类）。业务代码无需改动。

---

## 四、目录结构
```
ourstory/
├── docker-compose.yml          # Postgres + Redis + MinIO + Server
├── .env.example                # 含 DeepSeek 配置与价格相关参数
├── docs/
│   └── 设计系统-配色定稿.md     # iOS 26 风格配色 token
├── server/
│   ├── Dockerfile
│   └── src/
│       ├── db/init.sql         # 全部表结构（含 L3 加密字段、AI 账本）
│       ├── common/             # env / db / crypto(AES-GCM) / auth(JWT)
│       └── modules/
│           ├── auth/           # 注册/邀请加入(限双人)/登录
│           ├── profiles/       # 档案、纪念日、共同清单、敏感字段
│           ├── diary/          # 日记 CRUD（严格按 couple_id 隔离）
│           ├── storage/        # MinIO 私有桶预签名上传/鉴权代理读
│           └── ai/             # deepseek.provider / video.provider / 回忆录 / 成本账本
└── web/
    ├── src/styles/tokens.css   # 配色定稿落地
    ├── src/platform/index.ts   # 平台差异层（登录/选素材/订阅消息）
    ├── src/api/index.ts        # API 封装
    └── src/pages/              # auth / index / diary(list,edit,detail) / memoir / profile
```

## 五、已知边界（务实说明）
- 视频生成未启用：DeepSeek 无此能力，需另接供应商；当前接口明确返回「不可用」而非假装成功。
- 玻璃质感是 CSS 近似，非 SwiftUI 原生液态玻璃；安卓端支持不足时降级纯色。
- AI 会把文本/图片传给 DeepSeek；已做数据最小化与月度额度，但「素材离开私有云」这一点无法回避。
- 备份需在部署到公网前补充（MinIO 版本控制 + 第二存储加密备份），骨架尚未包含自动备份脚本。
- 这是骨架：表单校验、美化、单元测试、订阅消息模板等留待下一轮。
