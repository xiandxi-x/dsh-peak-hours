<p align="center"><img src="packages/dsh-peak-indicator/icon.svg" width="72" height="72" alt="DSH Peak Hours icon"></p>

<h1 align="center">DSH Peak Hours · 峰谷指示</h1>

<p align="center">DeepSeek Harness 的 DeepSeek 峰谷计价时段指示插件：平时只在输入框下方显示一枚小芯片，点开才看倒计时。</p>

[English](README.en.md) · [更新日志](CHANGELOG.md)

> 非官方社区项目，与 DeepSeek 无隶属关系。价格与时段仅作提示，不构成计费依据；实际费用以 DeepSeek 官方账单为准。

## 功能

- **芯片常驻，只显示时段**：输入框下方显示 `● 高峰 · 2 倍计价 ▾` 或 `● 谷时 · 半价 ▾`，不在芯片上逐秒跳数字。
- **点击展开小窗**：大号倒计时、下一次切换的本地时刻、完整峰谷规则、两档模型的当前单价。
- **仅在需要时工作**：关闭小窗时没有逐秒定时器，也没有周期轮询；芯片只在时段切换边界重新读取快照。小窗打开期间才运行每秒倒计时，关闭（再次点击芯片、点击小窗外部或按 Esc）即停止。
- **跟随宿主主题**：使用 DSH 主题令牌，明暗外观自动适配；中英文文案跟随界面语言。
- **本地数据，无遥测**：不联网查询 DeepSeek，不读取会话内容或用量记录。Host 只用自己的时钟与内置规则计算；页面只请求同源的 DSH Host 路由。

## 界面预览

```text
输入区域
────────────────────────────────────────────────
│ 输入消息…                                      │
└────────────────────────────────────────────────┘
● 高峰 · 2 倍计价 ▾                              ← 芯片（点开后才会出现下面小窗）

        ┌────────────────────────────────────┐
        │ DeepSeek 计价时段          [2 倍计价] │
        ├────────────────────────────────────┤
        │ 距高峰结束        结束时刻            │
        │ 01:27:06          12:00             │
        ├────────────────────────────────────┤
        │ 高峰时段：北京时间周一至周五 …         │
        │ 模型单价与说明…                       │
        └────────────────────────────────────┘
```

上图为文字示意；实际字号、间距和颜色使用 DSH 当前主题。英文界面会显示对应英文标签。

## 计价口径

北京时间（UTC+8）**周一至周五 09:00–12:00、14:00–18:00** 为高峰，其他时间为空闲；对应 UTC 01:00–04:00、06:00–10:00。周末及中国法定节假日全天按空闲计费，调休上班的周六、周日也按周末规则处理。高峰计价为空闲的两倍。

| 模型 ID | 时段 | 缓存命中（元 / 百万 tokens） | 缓存未命中 | 输出 |
|---|---|---:|---:|---:|
| `deepseek-flash` | 高峰 | 0.04 | 2 | 8 |
| `deepseek-flash` | 空闲 | 0.02 | 1 | 4 |
| `deepseek-v4-pro` | 高峰 | 0.3 | 9 | 27 |
| `deepseek-v4-pro` | 空闲 | 0.15 | 4.5 | 13.5 |

**已知限制**

- 时段规则与本仓库的价目表是静态数据，编写时整理自 DeepSeek 公开文档。价格调整后需要更新 `dsh-peak-host`；它不是实时账单。
- 内置 2025–2026 年中国法定节假日表。2027 年及以后尚未纳入的年份，工作日节假日不会被识别，会按普通工作日显示；新一年放假安排公布后需要补表。
- 插件假定北京时间固定为 UTC+8；界面上的“结束时刻”按浏览器本地时区显示。
- 倒计时以浏览器本地时钟推进，Host 时钟明显偏差时可能有少量误差。

## 仓库结构

```text
.
├─ packages/
│  ├─ dsh-peak-host/        # Host 数据服务：时段时钟、价目表、同源 JSON 路由（无浏览器半）
│  └─ dsh-peak-indicator/   # Web UI：状态栏芯片与点击小窗（Host 入口为空）
├─ test/                    # Node 内置测试：时段边界、价格快照、构建一致性与清单
├─ .github/workflows/ci.yml
└─ package.json             # 仅用于构建 / 测试，不需要安装依赖
```

拆成两个 bundle 是为了让数据服务和界面互不牵连：`dsh-peak-host` 不声明 `dsh.client`，不会进入浏览器客户端模块表；`dsh-peak-indicator` 只负责界面，就算它没有加载，也只会少一个芯片，不会影响聊天界面或 Host 服务。

```mermaid
flowchart LR
  UI["dsh-peak-indicator<br/>浏览器状态栏芯片 + 小窗"] -->|"同源 GET /plugins/dsh-peak-host/status"| HOST["dsh-peak-host<br/>时段时钟 + 价目表（Host）"]
```

## 安装

**前提**：可运行的 DeepSeek Harness Desktop / Web。当前清单声明并验证的环境是 **DSH 0.3.0-rc.3、Windows Desktop**；其他版本未作兼容承诺。需要 Node.js ≥ 22.19.0（仅开发/构建时需要；运行时由 DSH 提供）。当前面向本地目录安装，未发布到 npm。

1. 克隆仓库（或下载 ZIP 并解压）：

   ```sh
   git clone https://github.com/xiandxi-x/dsh-peak-hours.git
   ```

2. 在 DSH 打开 **Plugins（插件）→ Add plugin（添加插件）**，依次选择本仓库里这两个本地包目录：

   ```text
   packages/dsh-peak-host
   packages/dsh-peak-indicator
   ```

3. 确认两个 bundle 都处于启用状态。若界面没有立即出现芯片，重新打开页面或重启 DSH，再新建或打开一个会话查看输入框下方。

4. 只装 `dsh-peak-indicator` 不够：没有 `dsh-peak-host` 时芯片取不到快照，只能显示加载/错误提示。若不需要界面、只要数据接口，可以只启用 `dsh-peak-host`。

卸载时在插件页移除/禁用这两个包即可；不要把无关的官方 bundle 或第三方插件一起移除。

## 使用

- 空闲时只看到小芯片，没有倒计时跳动。
- **点击芯片**展开小窗：倒计时每秒刷新，显示结束/开始时刻和当前时段单价。
- **再次点击、点击小窗外部或按 Esc** 关闭小窗；倒计时定时器随之清理。
- 时段切换瞬间，即使小窗关着，芯片也会自动重新读取并更新峰/谷显示。若那次请求失败，会间隔 30 秒重试，不会忙循环。

### Host JSON 接口（可选）

`dsh-peak-host` 在 DSH Web 服务上注册：

```http
GET /plugins/dsh-peak-host/status
GET /plugins/dsh-peak-host/status?at=2026-10-19T10:30:00%2B08:00
```

`at` 可查询任意 ISO 8601 时刻；省略则使用当前时刻。路由受同源策略与 DSH 自身的访问控制保护，不是公网 API。响应示例：

```json
{
  "source": "dsh-peak-host",
  "peak": true,
  "boundaryMs": 1792382400000,
  "boundaryInMs": 7200000,
  "nowMs": 1792375200000,
  "date": "2026-10-19",
  "windows": [{ "from": 540, "to": 720 }, { "from": 840, "to": 1080 }],
  "rows": [
    { "id": "deepseek-flash", "label": "V4.1-Flash", "cacheHit": 0.04, "inputMiss": 2, "output": 8 },
    { "id": "deepseek-v4-pro", "label": "V4-Pro", "cacheHit": 0.3, "inputMiss": 9, "output": 27 }
  ]
}
```

`peak` 表示当前时段；`boundaryMs` 是当前时段结束/下一时段开始的 Unix 毫秒时刻；`windows` 的 `from`/`to` 是北京时间当日分钟数（左闭右开）。`rows` 是当前时段列的人民币每百万 tokens 价格。

## 开发

无需安装依赖，使用 Node.js 内置测试运行器与构建脚本：

```sh
npm run build    # 将 locale/*.json 内联进 client.js
npm test         # 启动边界、节假日、价格、清单与产物一致性测试
npm run verify   # build + test
```

- 改界面请编辑 `packages/dsh-peak-indicator/client.src.js`，再运行 `npm run build` 并提交更新后的 `client.js`。`client.js` 是 DSH 客户端模块表加载的自包含脚本，不要手改。
- 改时段/价格请编辑 `packages/dsh-peak-host/index.js` 并补充 `test/host-clock.test.mjs`。
- CI 会运行 `npm run verify`，并检查提交的 `client.js` 与重新构建结果一致。

## 许可证

[MIT](LICENSE)。图标为本项目原创。DeepSeek、DeepSeek Harness 等名称归其各自权利人所有。
