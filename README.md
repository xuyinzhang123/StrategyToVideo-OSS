# StrategyToVideo

**把交易策略回测，变成动态视频。**  
*Turn Trading Strategy Backtests into Animated Videos.*

StrategyToVideo 是一个**开源、本地优先（local-first）**的策略可视化与视频生成项目：输入股票代码与回测区间、选择或组合交易策略，自动获取历史行情、执行回测，并把资金曲线、交易信号与指标面板绘成 MP4。计算、回测、渲染和视频保存都在本机完成，通过**本地网页**操作；不依赖付费 AI API。

> **English TL;DR:** StrategyToVideo is a local-first strategy visualization and video generation tool for Windows. Enter a stock code and a backtest range, choose or compose a strategy, and it fetches historical daily bars, runs the backtest, and renders an animated MP4 — all through a local web page, with **no paid AI API**. **V0.1** (released): a fixed MACD demo on **SIMULATED data**. **V0.2.0** (released): user-provided CSV import for time series, cross-section, and stock daily OHLC (USER_IMPORT labeled). **V0.3.0** (released): **strategy card channel** — enter code + range + template, and the tool auto-fetches unadjusted daily bars (Eastmoney public HTTP), runs a deterministic backtest, and renders a strategy video, with **no CSV to prepare**; supports two templates plus composed entry/exit components. **V0.4.0** (released): **describe a strategy in one Chinese sentence** — a local, fully offline parser maps it onto the same four components, shows a read-only rule summary plus editable numeric parameters and any defaults it filled in, and **requires explicit confirmation** before the parameters are applied. No LLM, no API call, no network; anything outside the four components is rejected rather than guessed. **V0.5.0** (released): **multi-condition AND entry** (e.g. MA cross **and** N-day breakout must hold on the same day) and a **trailing-stop** exit measured from the highest close while holding; both are also recognized by the offline one-sentence parser. **V0.5.1** (released patch): adds offline CI gates for pull requests, exposes the 9:25 auction-gap filter in the strategy card form, and ships a strategy-fit guide backed by a single-stock study; backtest semantics are unchanged. **V0.6.0** (released): six one-click preset cards that reuse the same offline parser-and-confirm gate (no parameter bypass), plus in-app fit hints computed from real backtest results — zero-trade explanations, auction HOLD-count risk guidance and composition caveats; backtest semantics are unchanged. Data modes are distinct: **SIMULATED** demo data, **USER_IMPORT** CSV, and **auto-fetched historical daily bars** (network + a public data interface required). Nothing here is real-time quotes. **Supported stock data: unadjusted prices only** (qfq/hfq are actively rejected), **main-board A-shares only** (600/601/603/605 and 000/001/002/003), with **dividends supplied in a separate CSV** — without it the result excludes cash dividends and ex-right gaps are treated as ordinary price drops. The tool checks format and internal consistency, **not** whether data is real, complete, or matches your broker; backtest amounts are a local simulation, not real fills, and not investment advice. Windows is the only verified platform.

**为什么选择本地运行？** 尽可能减少对云服务和付费 API 的依赖，降低重复制作视频的成本，并让数据、流程和生成结果更容易复现。回测计算与视频渲染**不需要 AI 模型或付费 API**，依赖安装完成后可离线进行；但**自动取数模式需要联网**访问东方财富公开历史行情接口（详见下文数据来源）。本地网页使用的 HTTP API 只在本机提供服务，并非云端网站。

> **当前版本状态：**
> - **V0.1 已发布** —— **模拟数据** + 固定 MACD 策略演示（金叉买/死叉卖 vs 长期持有），生成演示视频。
> - **V0.2 已发布（v0.2.0）** —— **用户 CSV 导入**（时间序列 / 分类对比 / 股票日线），网页选文件、映射字段出片，无需改源码。
> - **V0.3 已发布（v0.3.0）** —— **策略卡通道**：网页填证券代码 + 回测区间 + 策略模板即可出片，**无需准备 CSV**；后端自动取真实未复权日线 → 统一门禁 → 确定性回测 → 通用策略视频。支持 `macd_cross`、`close_buy_open_sell` 两张模板，以及均线交叉 / N 日突破 / 固定持有 / 止盈止损四个可组合组件。网页路径实测 20/20 验收、815/815 溯源。**自动取数依赖网络**；服务仍为本机 127.0.0.1，未做公开部署。
> - **V0.4 已发布（v0.4.0）** —— **自然语言描述策略**：在策略卡表单里用一句中文描述策略，本机**离线**解析成策略卡参数，展示只读规则串与可编辑数值参数、列出被填的默认值，**必须勾选确认后**才填入表单。解析不联网、不调用任何 AI 模型或 API，只识别四个已发布组件；条件没说到就拒绝，绝不自动补全。
> - **V0.5 已发布（v0.5.1）** —— **多条件「与」入场**（两个条件必须同一天成立才买入）与**移动止损**（从持仓期的最高收盘价回撤达阈值即退出），自然语言入口同步识别「且」与「移动止损」。`v0.5.0` 是首个发布版；**`v0.5.1` 是补丁版**，补入 PR 离线门禁、网页表单的 9:25 竞价跳空阈值、策略适配指南与 002184 实证。两版回测语义完全相同。
> - **V0.6 已发布（v0.6.0）** —— **预设策略卡 + 应用内适配提示**：表单顶部新增 6 张可一键套用的预设卡（均线金叉持 5 日、突破止盈止损、移动止损、双条件「与」、MACD、尾盘买次日开盘卖），每张只是一句中文描述，点击后走**完全相同的离线解析 → 核对默认值 → 勾选确认**流程，没有任何参数旁路；结果区会按真实回测结果显示 0 笔交易说明、竞价过滤 HOLD 次数风险提示与组合策略注意事项。**不新增回测语义**，v0.5.x 的样例卡与验收结果仍适用。
> - **下载到的是哪个版本？** GitHub 首页的 **Download ZIP** 和默认 `git clone` 拿到的是 `main` = **v0.6.0**，已包含多条件「与」、移动止损、v0.5.1 补丁与预设卡/适配提示。要复现早期版本，请切换到 tag `v0.5.1`、`v0.5.0` 或 `v0.4.0`。
>
> 网页端任意自定义策略**尚不支持**；V0.4 的自然语言输入是**受限词表**（仅四组件白名单，超出一律拒绝），并非通用策略理解，也不是 AI 生成。复权口径只支持未复权 + 分红表。
> - **不知道该选什么策略、参数该不该开？** 见 [`docs/STRATEGY_FIT_GUIDE.md`](docs/STRATEGY_FIT_GUIDE.md)：用两个真实对照说明同一个竞价过滤开关为何结论相反，并给出「该不该开」的三步试跑法。

## 看看它能生成什么

![StrategyToVideo V0.1 使用模拟数据生成的真实视频画面：资产曲线、买卖事件、MACD 指标与当日快照](assets/preview.png)

*图为 V0.1 实际生成的视频画面，使用 SIMULATED 模拟数据，不是真实证券行情或投资收益。视频采用 1920×1080、30fps，约 52.8 秒；MP4 不随源码包附带，可在本地自行生成。*

## 现在能做什么

**V0.1 已发布（固定 MACD 演示）**

- **本地安装、本地网页操作：** 下载 ZIP 或克隆代码，在 Windows 上启动 `http://127.0.0.1:8080/`，无需部署在线服务。
- **回测与对比：** 使用随包提供的可复现模拟数据，运行固定的 MACD(12,26,9) 策略，并与长期持有进行对比。
- **自动生成视频：** 展示资产曲线、金叉/死叉与买卖事件、MACD 指标、当日快照和期末结果。
- **预览与导出：** 在本地网页查看任务进度，预览、下载 MP4；服务重启后可查询已有任务。
- **结果校验：** 自动执行数据与视频的一致性验收，检查金额、信号、日期和画面等关键内容。

**V0.2 已发布（v0.2.0，从源码运行即可用）**

- **导入自己的 CSV：** 在网页内选择本地 CSV 文件，先看前几行预览，确认后再提交。
- **字段映射，不改源码：** 目标字段（如 `date` / `value` / `label`）与 CSV 列名的对应关系在界面里点选；列名不必和示例文字一致，中英文表头都能用。
- **三类用户数据：** 时间序列（折线动画，可含多条序列对比）、分类对比（条形动画，含负值、可选分组与第二数值列、占比标注），以及股票日线 OHLC（校验 → MACD 回测 → V1.2.3 渲染 → 独立验收，未通过不交付）。
- **契约先行、错误可读：** 完整输入契约见 [`docs/DATA_SPEC.md`](docs/DATA_SPEC.md)，样例与预期结果见 [`docs/samples/`](docs/samples/)。格式不合法时会返回**明确错误码与行号**（如千分位未加引号、行字段数不一致、日期乱序、重复标签），而不是静默出错。
- **数据来源标注：** 导入类视频画面会标注文件名、导入时间与“用户导入”徽标，不会把用户文件伪装成官方行情。

**V0.3 已发布（v0.3.0，策略卡直出片）**

- 网页里选「策略回测视频（自动取数）」，填**证券代码 + 区间 + 策略模板**，点击执行即可：
  后端自动取真实未复权日线 → 统一门禁 → 确定性回测 → 策略视频，**不需要你准备 CSV**。
- 内置两张策略模板：`macd_cross`（金叉买入 / 死叉卖出，并与长期持有对照）与
  `close_buy_open_sell`（尾盘买入 / 次日开盘卖出，可带开盘跳空过滤）。
- 四个可组合组件可拼成策略：均线交叉（`maCross`，入场/退出）、N 日突破（`breakout`，入场）、
  固定持有天数（`fixedHolding`，退出）、止盈止损（`returnThreshold`，退出）；
  组合为「一个入场 + 1~3 个退出（任一触发即退出）」，信号收盘确认、下一交易日开盘成交。
- 视频只读统一 `backtest_result.json`：价格曲线、买卖标记、持仓区间、策略资产、当前/期末指标与来源/免责声明。
- 任务仍是「创建 → 人工确认执行」两步；执行完可预览/下载 MP4，并可下载本次实际使用的日线 CSV
  与逐行溯源清单。
- 边界：仅沪深主板；复权口径固定未复权；不提供分红表时结果不含现金分红；取数依赖东方财富公开接口
  （网络不可用时任务直接失败，不会产出空片）；仍是**本机 127.0.0.1**，未做公开部署。

**V0.4 已发布（v0.4.0，用一句话描述策略）**

- 策略卡表单顶部新增「用一句话描述策略」：输入中文描述 → 点「解析」→ 看到
  **只读规则串 + 可编辑的数值参数 + 被填入的默认值清单** → 勾选确认后才写进表单。
- 例：`5日均线上穿20日均线买入，持有5个交易日卖出，涨10%止盈` → 均线交叉(5/20) 入场 +
  固定持有(5 日) 与止盈(+10%) 两个退出条件，任一触发即退出。
- **完全离线、确定性**：不联网、不调用任何 AI 模型或付费 API，是受控词表匹配，同一句话永远得到同一结果。
  只有四个已发布组件可识别（均线交叉 / N 日突破 / 固定持有 / 止盈止损），其他指标（如 KDJ、RSI）
  或复杂逻辑（加仓、分批止盈、任意布尔组合）**直接拒绝并说明原因**。
- **不猜、不补**：只说了入场没说出场 → 报「缺少退出条件」；只说涨 10% 止盈 → 止损保持为空，
  不会替你补一个止损；只说「金叉」不说明是均线还是 MACD → 报歧义，让你说清。
- **确认前不生效**：解析结果只是预览，不建任务、不取数、不出片；改动描述、模板或入场/退出条件，
  已确认的参数立即作废，必须重新解析确认。
- 边界：确认页只允许改**数值**（周期、天数、止盈止损比例等），不允许借改参增删条件——
  要换条件得改描述重新解析。

**V0.6.0 已发布（含 V0.5.x 能力）**

- **预设策略卡**：表单顶部 6 张预设卡一键填入中文描述，复用离线解析器与确认门禁，默认参数必须勾选核对才生效；不接受任何绕过门禁的参数注入。
- **应用内适配提示**：结果区按真实回测结果给出 0 笔交易说明、竞价过滤触发 HOLD 次数的风险提示（口径与 `docs/STRATEGY_FIT_GUIDE.md` 一致）与组合策略注意事项；提示由服务端纯函数生成，前端只渲染。引擎 auction 指标经适配器透传。
- **门禁**：新增 `npm run check:presets` 24/24；既有机门全绿（引擎 27/27、组合 16/16、卡接口 36/36、翻译 30/30、确认 16/16、样例 30/30、api 6/6）。**回测与成交语义零改动**。

**V0.5.1 已发布（含 V0.5.0 能力）**

- **补丁版新增**：GitHub PR 自动跑 161 项离线门禁；「尾盘买入 · 次日开盘卖出」模板的网页表单可直接填入场信号与 9:25 开盘跳空阈值（此前引擎已支持，只是表单没暴露）；新增 [`docs/STRATEGY_FIT_GUIDE.md`](docs/STRATEGY_FIT_GUIDE.md) 与 002184 竞价过滤五年实证。**不改回测与成交语义**，`v0.5.0` 的样例卡与验收结果仍适用。
- **多条件「与」入场**：一条策略可以要求两个入场条件**同一天**成立，例如
  「5 日均线上穿 20 日均线 **且** 突破前 250 日最高价」。表单里「入场条件 2」选上即为与关系。
- **移动止损**：以**持仓期最高收盘价**为基准，回撤达到阈值（如 8%）即退出，基准随股价上移，
  不是固定在买入价上。峰值只累加已收盘价，**当日创新高时该条件必然不成立**，因此不存在未来函数。
  信号照旧**收盘确认、下一交易日开盘成交**。
- **自然语言同步支持**：`5日均线上穿20日均线且突破前5日最高价买入，从最高点回撤8%卖出`
  能解析成「多条件与 + 移动止损」；两个入场条件**没说清是「且」还是「或」时直接拒绝**（`E_MULTI_ENTRY`），
  不替你猜；「回撤 8% 止损」仍按原来的**固定止损**理解，不会被移动止损抢走语义。
- **严格「与」很容易一次都不触发**：例如 5/20 金叉与 250 日突破在部分区间从不同日出现，结果就是 0 笔。
  引擎不报错、不伪造信号，期末资产恒等于初始资金；网页结果区会明确写出「本区间内没有任何一笔交易成立，
  这不是运行失败」，并提示放宽或去掉一个条件。该行为已固化为组合验收第 16 项。
- 边界：入场最多 3 个子条件、退出最多 3 个；**仍不做「或」入场、加仓、分批止盈与选股池**。
- **策略怎么选、参数怎么判断？** 见 [`docs/STRATEGY_FIT_GUIDE.md`](docs/STRATEGY_FIT_GUIDE.md)——尤其是「尾盘买 / 次日开盘卖」的竞价跳空阈值，实证显示它在跳空频繁的标的上可能稳定拖累，该不该开要按标的试跑判断。

这是一套**流程演示与视频生成工具**，不是已支持任意策略的量化交易平台。V0.1 的标的、时间区间、本金和策略参数均为固定配置；V0.2 支持**通用图表类**与**股票日线（USER_IMPORT）**数据的导入出片，股票通道由 V1.2.3 独立验收把关；V0.3 的**策略卡通道**已接入本机网页，支持两张内置模板与组件组合自动取数出片（未通过独立验收则不交付）；V0.4 在策略卡之上加了**受限词表的自然语言入口**，它只负责把你的话翻译成同一套组件参数，回测计算仍由确定性代码完成。

**你需要准备什么样的数据**

| 想要的视频 | 必须的列 | 可选的列 | 生成结果 |
| --- | --- | --- | --- |
| 时间序列折线 | `date` + 至少一条数值列（最多 6 条序列） | 序列名列 | 折线生长动画 |
| 分类对比条形 | `label` + `value` | `group`（分组）、`value2`（对照值） | 条形动画 |
| 股票日线（MACD 回测） | `date`、`open`、`high`、`low`、`close` | `volume`、`amount` | 回测 + V1.2.3 视频 |
| 现金分红（可选，独立 CSV） | `ex_date`、`record_date`、`pay_date`、`cash_per_share` | `share_ratio`、`plan` | 计入股票回测 |

列名不必与上表完全一致，界面上可以点选「字段 → 列名」的映射，中英文表头都能识别。文件要求：**UTF-8 编码、逗号分隔、单文件 ≤ 2 MiB**（约 4 万行以内；股票日线通常远小于此）；用 Excel 导出时请选「另存为 → CSV UTF-8（逗号分隔）」，GBK 等编码会直接被提示无法解码，不会静默出错。

股票数据的额外条件（代码范围、复权口径、最短数据长度、分红表规则）以及生成结果的解读方式，见下文 **「股票日线：需要什么、结果意味着什么」**。

## 下载与本地运行

**系统要求：** Windows、Node.js ≥18、Python ≥3.11。目前**只在 Windows 上验证过**：Linux/macOS 的字体、路径与编码环境尚未适配验证，不承诺可用。网页不需要额外安装 npm 第三方依赖；Python 依赖见 [`requirements.txt`](requirements.txt)。目前提供的是**源码安装**，不是双击即用的 `.exe` 安装包。

1. 在 GitHub 点击 **Code → Download ZIP**，解压；或使用 `git clone` 下载仓库。
2. 在终端进入解压后的**项目根目录**（包含 `README.md`、`package.json` 和 `requirements.txt`）。
3. 执行：

```powershell
python -m pip install --target deps -r requirements.txt
npm start
```

4. 在浏览器打开 **http://127.0.0.1:8080/**。

**安装自检（约 30 秒）：** 先确认渲染环境就绪，再跑两条不需要联网的断言：

```powershell
curl http://127.0.0.1:8080/api/health   # 期望 "ok": true 且 "renderEnv": { "ready": true }
npm run check:samples                    # 期望 30/30 通过
npm run check:api                        # 期望 6/6 通过
```

若 `renderEnv.ready` 为 `false`，说明 Python 依赖没有装到项目根目录的 `deps/`，请回到第 3 步重装。注意网页服务**不需要 `npm install`**。

5. 选择 **MACD 演示策略（模拟数据）** → **创建任务** → **确认并生成视频**。完成后即可在本地网页预览或下载 MP4。
6. （V0.2）也可选择 **导入 CSV · 时间序列**、**导入 CSV · 分类对比** 或 **导入 CSV · 股票日线**，选一个本地 CSV，确认字段映射后创建任务。股票日线还需填写 6 位证券代码（**仅沪深主板**，如 600000）、复权口径（**仅未复权**）与可选分红 CSV。想先试通流程，可直接用 [`docs/samples/`](docs/samples/) 里的样例文件。
7. （V0.2）出片后，工作区会显示**数据溯源**：时间序列/分类对比的每个数据点、股票日线的每根 K 线与每条分红记录，都对应留档 CSV 的第几行、原样内容是什么，并可下载留档的原始 CSV。股票视频里的金额与信号是回测按这些输入推导的，不是 CSV 里的原始数字——溯源清单核对的是输入本身。删除任务会连同原始 CSV 与视频一起清理。
8. （V0.3）也可选择 **策略回测视频（自动取数）**：填证券代码（如 600000）、回测区间与策略模板，确认后创建任务并执行。后端会**联网**从东方财富取该区间的未复权日线（自动向前多取一段做指标预热），走统一门禁与确定性回测后生成视频。出片后可预览/下载 MP4，并下载本次实际使用的日线 CSV 与逐行溯源清单。**首次使用需联网**；若无需自动取数，可继续用第 6 步的 CSV 导入通道（该通道离线可用）。
9. （V0.4）在这个表单最上方还有**「用一句话描述策略」**：写下如 `5日均线上穿20日均线买入，持有5个交易日卖出，涨10%止盈`，点「解析」会看到只读规则串、可改的数值参数与系统补的默认值；勾选「我已核对默认值」并点确认，参数才会填进表单，然后照第 8 步建任务。解析在**本机离线**完成，不联网、不调用 AI；描述超出四组件范围或缺少退出条件时会被直接拒绝并说明原因——按提示改写描述即可，或在下面手动选组件。

数据留档与可复现性：创建任务时，原始 CSV 会原样存到 `web/tasks/<任务ID>/source.csv`（只在本机，已被 `.gitignore` 排除），并计算 SHA-256；视频页脚显示该指纹前 12 位。**在同一台机器、同一套依赖下**，同一份 CSV 重复出片应得到**逐字节相同**的 MP4，可用 `npm run check:determinism` 自行对拍；换机器或换系统字体版本可能出现像素级差异（画面内容、金额与验收结论不变）。样例规则与股票溯源的断言入口是 `npm run check:samples`，`/api/health` 能力口径的断言入口是 `npm run check:api`。

**任务 ID 与产物目录名不是一回事：** 网页「查询任务」里填的是创建任务时返回的 **UUID 格式 `taskId`**（形如 `8ffbeb42-8cb4-41cb-ac75-7dd54124dd74`）。结果里的 `runId`（形如 `web_8ffbeb428cb441cbac757dd54124dd74`）只是 `output/` 下的产物目录名，填进查询框会得到 `E_TASK_ID_INVALID`。任务状态持久化在 `web/tasks/<taskId>/status.json`，**服务重启后仍可凭 taskId 查询**；运行中被重启打断的任务会标记为 `E_INTERRUPTED`，不会伪装成成功。

安装时会从 PyPI 获取 Pillow 和 imageio-ffmpeg；**依赖安装完成后，回测、渲染和视频生成均可离线进行**。渲染器会通过 `imageio_ffmpeg.get_ffmpeg_exe()` 查找编码器，无需手工配置 FFmpeg 的 PATH。建议按上述命令将依赖装入项目内的 `deps/`，否则 `/api/health` 的 `renderEnv.ready` 状态可能显示 `false`。

需要离线安装依赖时，请先自行从 PyPI 下载与 `requirements.txt` 版本一致、且匹配本机 Windows 与 Python 版本的 wheel 文件（Pillow 13.0.0、imageio-ffmpeg 0.8.1），放到项目根目录下自行建立的本地目录（例如 `wheels/`），然后执行：

```powershell
python -m pip install --target deps --no-index --find-links wheels -r requirements.txt
```

`wheels` 请换成你实际存放 wheel 文件的目录名。

模拟数据已经随包提供。若想按固定种子重新生成：

```powershell
node tools/gen_demo_data.cjs
```

## 接下来准备做什么

| 阶段 | 方向 | 状态 |
| --- | --- | --- |
| **V0.1** | 本地网页 + 固定 MACD 回测 + 模拟数据自动出片 | 已发布 |
| **V0.2** | 允许导入自己的 CSV 数据，沿用现有模板生成视频 | **已发布 v0.2.0**（时间序列 / 分类对比 / 股票日线均可出片；股票日线走 V1.2.3 渲染/验收，复权口径仅支持未复权 + 分红表，见下） |
| **V0.3** | 策略卡 → 自动取数 → 统一回测 → 通用策略视频 | **已发布 v0.3.0**（两张模板 + 四个可组合组件；真实 600000 网页路径 20/20 验收、815/815 溯源）；公开部署未做 |
| **V0.4** | 自然语言 → 结构化策略卡 → 用户确认 → 回测 → 视频 | **已发布 v0.4.0**（本机**离线**受限词表解析器 + 网页确认界面；默认值必须勾选确认，条件缺失直接拒绝，超白名单一律拒绝；解析器 24/24、确认层 13/13；未接任何 LLM） |
| **V0.5** | 多条件「与」入场 + 移动止损退出 | **已发布 v0.5.0，补丁版 v0.5.1**（组合验收 16/16、翻译层 30/30、确认层 16/16；四张旧组合卡的 `resultSha256` 与 v0.4.0 逐字节一致；v0.5.1 另含 CI、表单竞价阈值与适配指南） |
| **V0.6** | 预设策略卡 + 应用内适配提示 | **已发布 v0.6.0**（6 张预设卡复用离线解析+确认门禁，零参数旁路；结果区适配提示由真实回测结果驱动；`check:presets` 24/24；回测语义零改动） |
| **后续** | 可选 LLM 适配器（只能产出同一份策略卡、走同一套门禁）；网页任务队列与公开部署；单标的 vs 选股池 | 探索中，不做承诺 |

**长期方向：** 逐步把“输入策略 → 自动取数 → 回测 → 视频”做成易用、可复现的工作流；**当前已发布版本支持两张内置模板、四个可组合组件，以及受限词表的自然语言输入**。AI 将来最多只负责把你的描述翻译成策略卡供你确认，**不参与实际回测计算**，也不应是每次生成视频都必须调用的收费环节——今天这个入口完全离线，正是不依赖付费 API 的基线。上述路线图不是已上线功能，也不承诺发布时间。

## 数据说明与当前限制

本项目有三种数据来源，**必须区分**，不要把一种说成另一种：

| 数据模式 | 来源 | 是否需要网络 | 画面标注 |
| --- | --- | --- | --- |
| **SIMULATED 模拟** | 随包提供的固定种子生成数据 | 否（随包自带） | 模拟数据 |
| **USER_IMPORT 用户导入** | 你选择并映射的本地 CSV | 否 | 用户导入 + 文件名 |
| **自动取数（V0.3 策略卡）** | 东方财富公开历史日线接口 | **是**（首次取数需联网） | 数据来源 + 区间 + 免责声明 |

三种模式提供的都是**历史日线数据，不是实时行情**；自动取数只依赖公开的免费 HTTP 数据接口，**不依赖付费 AI API**。取数失败（离线或被代理拦截）时任务直接失败，不会产出空片。复权口径固定为**未复权**；现金分红需你另行提供三段式分红 CSV，未提供时回测结果不含现金分红，除权跳空按普通价格下跌处理。

**SIMULATED 模拟数据声明：** V0.1 的行情、交易日历和现金分红由 [`tools/gen_demo_data.cjs`](tools/gen_demo_data.cjs) 使用固定种子生成，存放在 `output/demo_macd_simulated/01_data/`。它们**不是任何真实证券的历史数据**；视频中的收益、日期、金额及交易信号均不代表真实投资结果，不能用于投资分析或策略评价，也不构成投资建议。

**用户导入数据的声明：** V0.2 导入通道只做**格式校验与内部一致性校验**，不核对数据真实性、完整性与复权口径。视频画面标注“用户导入”及文件名，**收益与结论由你提供的数据决定，项目不对其准确性负责**，同样不构成投资建议。

**自动取数数据的声明：** V0.3 策略卡通道通过东方财富公开接口获取**未复权历史日线**，按 DATA_SPEC 归一化与门禁校验；它不保证数据完整或与券商一致，也不自动补分红。回测金额是本地确定性撮合的**模拟结果**，不是真实成交，**不构成投资建议**。

### 股票日线：需要什么、结果意味着什么

**准备数据**

- **代码范围：** 仅**沪深主板** 6 位代码（600/601/603/605、000/001/002/003）。创业板（300/301）、科创板（688/689）、北交所（4/8/92 开头）、B 股（200/900）按代码直接拒绝；**ST / 退市整理**按你填写的证券名称判断并拒绝，名称留空时只校验代码段。
- **价格口径：只接受未复权价格（`adjust=none`）。** 前复权 qfq / 后复权 hfq 会被**主动拒绝**（`E_ADJUST_UNVERIFIED`），因为复权价是合成价，回测拿它当真实成交价会算错金额与费用（实测同一数据换用真实 qfq 因子后 5/23 笔交易日期改变、终值差约 2,554 元）。要做含分红的回测，请用**未复权行情 + 分红表**。
- **数据长度：** 至少 **34 个交易日**（MACD 预热需要 33 天），且起点**不早于 2015-08-01**（更早时段缺少过户费等费率规则）。
- **现金分红：放在独立的 CSV 文件里**，不是行情文件的附加列。必须含 `ex_date`（除权除息日）、`record_date`（股权登记日）、`pay_date`（派息日）、`cash_per_share`（每股现金红利）四列，可选 `share_ratio`、`plan`；三个日期都必须落在行情 CSV 的交易日历内，缺任一日期即拒绝（不接受“按除息日默认到账”）。配股 / 缩股 / 换股 / 分拆不支持。
- **停牌：** CSV 只有交易日行，无法表达停牌；日期缺口只提示、不拒绝。

**没有提供分红表时会发生什么**

- 任务**仍可正常出片**，但结果**不含现金分红**：除权当天的跳空被当作普通价格下跌处理，收益会少计分红；参数里会给出 `W_NO_DIVIDENDS` 提示，视频副标题写「未提供分红表」，片尾也不会写「已扣除红利税」。
- 若希望结果接近真实账户，请补充分红表。

**结果意味着什么**

- 校验只覆盖**格式与内部一致性**——列是否齐全、日期是否有序不重复、OHLC 是否合法、金额是否等于价格×股数、是否 100 股整手与 T+1 成交、留档 CSV 与画面数字是否勾稽。**它不核实**你的数据是否真实、是否完整、是否与你券商导出的完全一致。
- 回测金额是**本地模拟撮合**：未复权价 + 佣金 / 印花税 / 过户费 + 红利税分档，不含滑点、排队、实际佣金差异和分红到账时间差异，**不等于真实账户的成交结果**。
- 视频、金额与结论**不构成投资建议**。

目前**不支持**以下内容：

- **复权行情（qfq / hfq）**（原因见上）、**网页端任意自定义策略。** 网页端策略卡通道开放 `macd_cross`、`close_buy_open_sell` 两张模板，并支持上述四个组件的固定组合；入场可用最多 3 个条件以「且」组合、退出最多 3 个条件，但**不做「或」入场、任意布尔表达式、加仓、分批止盈与选股池**，参数范围受锁定（如 MACD 固定 12/26/9）。V0.4 的自然语言入口是**受限词表**：只认这四个组件，其他指标（KDJ、RSI 等）、多条件嵌套与自然语言里的模糊表述一律拒绝并给出原因，**不做通用策略理解**；V0.5 起额外识别「且」（多条件与）与「移动止损」，仍未说明「且/或」时直接拒绝而非猜测。股票口径的拒绝码为 `E_ADJUST_UNVERIFIED`，契约见 [`docs/DATA_SPEC.md`](docs/DATA_SPEC.md) §7.2。
- **实时行情与自动补分红。** 自动取数只提供历史日线，不含实时/盘中行情，也不自动抓取分红公告；需精确计入分红时请自行提供三段式分红 CSV。
- **非 Windows 平台的正式支持。** Linux/macOS 的字体和编码环境尚未完成适配验证。


## 项目如何工作

```text
本地浏览器（127.0.0.1:8080）
  → 三条入口：① 固定 MACD 演示  ② 导入 CSV  ③ 策略卡（代码+区间+模板）
  → 创建任务、人工确认执行
  → 本地任务管理与对应适配器
  → 数据准备：模拟数据 / 用户 CSV 归一化 / 联网自动取数（策略卡）
  → 数据门禁校验 → 确定性回测（MACD 或可组合策略）
  → 视频逐帧渲染与编码（Python / FFmpeg）
  → 独立一致性验收（报告与画面勾稽）
  → 本地预览与 MP4 下载
```

这里的任务编排与回测计算都是**确定性代码，不是运行中的 AI Agent**。本地 HTTP 接口（如 `/api/tasks`）可供二次开发使用。项目**不调用付费 AI API**；唯一的网络调用是策略卡模式的**东方财富公开历史行情接口**（免费、非实时），其余流程在依赖安装完成后均可离线进行。

- **数据示例：** `output/demo_macd_simulated/01_data/`
- **导入契约与样例：** `docs/DATA_SPEC.md`、`docs/samples/`
- **CSV 解析与校验：** `web/src/csv.js`、`web/src/import/`
- **通用图表渲染：** `engine_next/render_generic_chart.py`（适配器：`web/src/adapters/genericChart.cjs`）
- **回测、渲染与验收：** `engine_next/`
- **本地网页：** `web/`
- **模拟数据生成器：** `tools/gen_demo_data.cjs`
- **任务产物：** `output/web_<taskId>/`；任务状态与视频副本：`web/tasks/<taskId>/`

可自行运行的检查：

```powershell
npm run check:samples
npm run check:api
```

`check:samples` 按 `docs/DATA_SPEC.md` 的真实规则跑一遍 `docs/samples/` 下的全部样例，含应通过、应拒绝、千分位规则、换表头变体与股票通道的 K 线/分红溯源（篡改一行即拒绝）。`check:api` 断言 `/api/health` 的 `executableStrategies` 与实际可执行策略一致（包含 `stock_ohlc`）。网页生成视频时会自动调用独立验收脚本；也可以对已完成任务手动复核：

```powershell
python engine_next/tests/accept_macd_video_v122.py --run web_<taskId> --source web_<taskId>
```

股票 CSV（V0.2 / V1.2.3）用另一份独立验收脚本，41 项：

```powershell
python engine_next/tests/accept_macd_video_v123.py --run web_<taskId> --source web_<taskId>
```

**V0.3 / V0.4 / V0.5 策略卡与自然语言通道**另有独立验收（策略引擎契约 27 项、策略卡接口 36 项、组合组件 16 项、自然语言解析 30 项、确认层 16 项、网页端到端与通用策略视频 20 项检查——成交价来自行情、持股守恒、资产恒等式、报告勾稽、画面推进），并含反向验证（注入故障后应失败）：

```powershell
node engine_next/tests/verify_strategy_engine.cjs
node engine_next/tests/verify_strategy_composition.cjs
node tools/check_strategy_card_api.cjs
node engine_next/tests/verify_nl_parser.cjs
node tools/check_nl_preview.cjs
npm run e2e:card
python engine_next/tests/accept_strategy_video.py --run strategy_600000_A
python tools/check_accept_negative.py
```

其中策略引擎契约（27 项）、组合组件（10 项）、策略卡接口（36 项）、自然语言解析器（24 项）、确认层（13 项）与离线逆向验证**无需网络**；`npm run e2e:card` 与 `accept_strategy_video` 需要联网取数与本地已有一次策略卡出片（可先在网页生成，或按 `docs/dev/CURRENT_STATE.md` 用 CLI 生成）。MACD 通道的校验包括回测金额与视频结果、交易信号与成交、T+1 执行日期、时间轴、抽样帧对账及画面布局等；导入通道的校验是渲染报告与归一化模型的勾稽（类别、行数、序列/条形数量、输出字节数），不一致即拒绝交付。项目目前未随包提供 `node --test` 测试套件；上述脚本是当前的验收入口。


## 开源许可与第三方组件

项目主体代码采用 **MIT License**，见 [`LICENSE`](LICENSE)。第三方依赖与许可说明见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)：Pillow 13.0.0（MIT-CMU）、imageio-ffmpeg 0.8.1（BSD-2-Clause），以及由其 wheel 提供的 **GPLv3 构建的 FFmpeg**。

仓库不随附 FFmpeg 二进制、wheel 或字体。用户通过 pip 安装第三方程序**不会改变其自身许可证**；如将相关二进制重新打包分发，应自行核查和遵守对应许可义务。上述说明不构成法律意见。
