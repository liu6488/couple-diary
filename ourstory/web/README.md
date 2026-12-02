# ourstory-web（多端前端）

## 依赖版本说明（重要）

uni-app 的编译器包版本必须成套一致，且 npm 的 `latest` tag 停留在老 alpha，**不要手写版本号**。本项目依赖由官方工具自动填充：

```bash
# 1) 用官方 TS 模板初始化依赖（会覆盖本目录的 package.json 依赖段，业务代码 src/ 不受影响）
cd web
npx @dcloudio/uvm@latest          # 更新编译器依赖到最新正式版（自动写入 package.json）

# 或者全新拉取模板：
# npx degit dcloudio/uni-preset-vue#vite-ts web
# cd web && npx @dcloudio/uvm@latest && npm install
```

Node 要求 18+ / 20+。

## 运行

```bash
npm install
npm run dev:h5            # H5，浏览器打开终端提示的地址
npm run dev:mp-weixin     # 微信小程序（用微信开发者工具打开 dist/dev/mp-weixin）
npm run dev:mp-alipay     # 支付宝小程序
npm run dev:mp-toutiao    # 抖音小程序
```

## 域名未备案时的开发策略

小程序端需要「已备案 HTTPS 域名 + 平台服务器域名白名单」，备案下来前无法真机联网调试。因此：

- **现阶段**：用 H5 跑全部功能，API 指向 `http://localhost:3000`（见 `src/api/index.ts` 的 `BASE_URL`）。
- **备案后**：把 `BASE_URL` 改为 `https://你的域名`，在小程平台后台配置 request/uploadFile 合法域名，再编译三端。

业务代码无需改动，平台差异已封装在 `src/platform/`。
