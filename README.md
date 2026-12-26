# DeepSeek API 用量统计插件（DSH）

在 [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) 中直接查看 **DeepSeek 官方开放平台** 的 API 月度用量、官方计费、每日趋势与账户余额，同时提供只读智能体工具 `deepseek_api_usage` 供对话查询。

- 默认仅集成在 **设置 → DeepSeek 用量** 页面，不占用左侧边栏空间。
- 设置页内提供 **「在左侧边栏显示入口」** 开关（默认关闭），可随时按需开启或隐藏独立宽屏入口。
- 零外部依赖，无需构建，支持中 / 英文自动切换并原生适配 DSH 主题变量。

---

## 效果展示

### 1. 默认入口：设置 → DeepSeek 用量

打开左下角菜单 **设置 → DeepSeek 用量** 即可直接查看当月（或切换历史月份）的官方消费、总 Tokens、缓存命中率、请求数、账户余额（含充值与赠送余额）、按模型明细表以及按天（UTC）趋势柱状图。默认状态下左侧边栏保持干净，不添加额外入口。

![设置页默认视图](docs/settings-usage.png)

### 2. 可选左侧边栏快捷入口（独立宽屏视图）

在设置页顶部打开 **「在左侧边栏显示入口」** 后，左侧导航栏会立即出现 **DeepSeek 用量** 快捷入口（偏好持久化在本地浏览器，随时可关闭），点击后可在主区域宽屏查看完整按模型明细、按费用 / 按 Tokens 柱状图切换以及按天（UTC）明细列表。

![开启侧边栏入口后的独立视图](docs/sidebar-usage.png)

### 3. 仅配置 API Key 模式（官方余额降级视图）

未登录 DeepSeek 账号、仅配置 DeepSeek API Key 时，插件自动回退调用官方 `GET https://api.deepseek.com/user/balance` 接口展示总余额、充值余额、赠送余额与 API 可用状态，并清晰提示登录账号后可解锁完整月度用量与账单明细。

![仅 API Key 余额视图](docs/apikey-balance.png)

---

## 核心功能

- **月度计费与用量总览**：官方计费金额、总 Tokens、缓存命中率、API 请求数、充值余额与赠送余额。
- **按模型细分统计**：逐模型列出请求数、总 Tokens、缓存命中/未命中 Tokens、命中率、输出 Tokens 与费用，按费用降序排列。
- **按天趋势与明细**：按平台记录的 UTC 日期绘制柱状图，支持一键切换 **按费用 / 按 Tokens** 视图，并附带每日明细表与月份翻页。
- **双认证模式与容错降级**：
  - **已登录 DeepSeek 账号**（设置 → 账号）：读取 `platform.deepseek.com` 官方月度用量（`/api/v0/usage/amount`）、计费（`/api/v0/usage/cost`）与账户钱包余额；若月度用量接口暂时不可用但余额成功，自动降级展示余额并保留提示。
  - **仅配置 DeepSeek API Key**（设置 → 模型）：自动通过 `ctx.deepseekAuth` 读取 `GET https://api.deepseek.com/user/balance` 展示官方余额。
- **智能体工具 `deepseek_api_usage`**：在对话中直接问「帮我看一下这个月的 DeepSeek API 用量和余额」或指定年月，智能体即可调用该只读工具返回结构化统计结果。
- **安全边界**：RPC 通道 `/deepseek-api-usage` 仅允许 `owner` 主体访问；凭证与 Token 始终保留在 Host 侧，不向浏览器暴露。

---

## 安装方式

### 方式一：从 npmjs 安装（推荐）

```bash
dsh plugin --profile web add dsh-deepseek-api-usage
```

### 方式二：直接从 GitHub 安装

```bash
dsh plugin --profile web add github:songtianlun/dsh-deepseek-api-usage
```

> 如需安装到其他 profile（如 `desktop`），将 `--profile web` 替换为对应名称即可。安装完成后重启 DSH 服务并刷新浏览器即可生效。

### 方式三：本地克隆并打包安装

```bash
git clone git@github.com:songtianlun/dsh-deepseek-api-usage.git
cd dsh-deepseek-api-usage
npm pack
dsh plugin --profile web add "$(pwd)/dsh-deepseek-api-usage-1.1.1.tgz"
```

---

## 发布到 npmjs

仓库已内置 [`.github/workflows/publish.yml`](.github/workflows/publish.yml)，发布前会自动执行 `npm test`：

1. **方式 A（npm Trusted Publishing，推荐无密钥）**：在 npmjs.org 为 `dsh-deepseek-api-usage` 绑定 GitHub 仓库 `songtianlun/dsh-deepseek-api-usage` 与工作流 `publish.yml`。
2. **方式 B（`NPM_TOKEN` Secret）**：在 GitHub 仓库 `Settings → Secrets and variables → Actions` 中添加 `NPM_TOKEN`（需具备发布权限的 Granular Access Token）。
3. **触发发布**：
   - 在 GitHub 仓库 **Actions → Publish to npm → Run workflow** 手动触发（支持先勾选 `dry_run` 预检）；或
   - 推送与 `package.json` 版本一致的标签，例如：`git tag v1.1.1 && git push origin v1.1.1`。

---

## 本地测试

插件不依赖第三方运行库，可直接使用 Node.js 内置测试运行器执行全部单元测试：

```bash
npm test
```

测试覆盖月份校验、平台响应解包、用量与费用聚合、API Key 余额解析、账号/Bearer 鉴权回退、余额降级、无效 API Key 错误映射、owner-only RPC 鉴权、工具文本渲染以及客户端设置页/侧边栏开关动态注册逻辑。

---

## 注意事项与局限

- 月度用量与费用数据来自 DeepSeek 开放平台控制台所使用的接口（`/api/v0/usage/amount`、`/api/v0/usage/cost`，非公开 API），若后续官方控制台接口调整可能会受影响；实际计费请以 [DeepSeek 开放平台](https://platform.deepseek.com/usage) 为准。
- 每日统计日期为平台记录的 **UTC 日期**。
- DeepSeek 官方未对 API Key 开放按模型/按天用量明细，仅配置 API Key 时只能查看账户余额；如需完整月度统计请在 DSH「设置 → 账号」中登录 DeepSeek 账号。

---

## License

[MIT](LICENSE)
