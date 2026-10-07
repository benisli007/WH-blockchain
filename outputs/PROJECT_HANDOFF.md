# Evidence Court 项目交接文档（完整版）

更新：2026-10-07（北京时间）。项目路径：`D:\code\codex\Evidence Court`。
本文档是**面向任何接手 AI 的自包含说明**：项目要做什么、怎么搭建的、目前进度、剩余工作和需要用户提供的东西。历史增量记录在 `outputs/HANDOFF.md`，阶段计划在 `PLAN.md`，验收结论在 `outputs/QA.md`；源码与测试是最终事实来源。

---

## 1. 项目要做什么

**Evidence Court** 是一个桌面优先的 Ethereum 异动调查工作台，产品口号：**Don't trust the answer. Verify it.**（不要相信答案，去验证它。）

用户输入一笔 Ethereum 交易（或使用演示/导入数据），系统会：

1. **Start Case** — 生成一个"案件"，从真实 RPC 抓取原始交易、回执和日志（或使用可复现的合成演示数据 / 用户导入的原始快照）；
2. **Live Investigation** — 一组具名的规则化工具（Chain / Flow / Contract / Price / Claim Agent）逐步执行真实计算，界面实时展示每个动作和结果；
3. **Evidence Graph** — 把重要结论组织成 Claim，每条 Claim 绑定可点开的原始证据（USDC Transfer 原始日志），并用关系画布展示资金流；
4. **Challenge a Claim** — 用户可以对任意一条 Claim 发起挑战，由一套**与调查引擎实现独立**的验证器重新解析原始 ABI 字并精确比较；
5. **Independent Verdict** — 给出 transparent 判决：`verified` / `contested` / `insufficient`，附 Keccak-256 evidence hash 与 proof hash（Proof-of-Service），live 案件可由用户钱包把承诺摘要提交到 BOT Chain 的 CaseReceipt 合约。

**核心证据原则**（不可违背）：
- 每个重要主张必须有结构化证据引用；观察事实、假设、推导计算、判决四类信息分开标注；
- 展示置信与不确定性；demo/import 数据永远明确标注，绝不冒充 live；
- 验证器与调查器实现独立（验证器单独解析原始 ABI word，不复用调查器的解码结果）；
- 金额用 BigInt 精确计算，USDC 是 6 位小数，禁用浮点；
- 没有证据就不能声称"攻击""闪电贷""利润"。当前 MVP 只回答**单笔交易中某地址的 USDC 净流量**。

MVP 场景：Ethereum 主网一笔大额稳定币流出。不扩展为通用钱包分析、聊天机器人或服务市场。

---

## 2. 怎么搭建的

### 技术栈

| 层 | 选型 |
| --- | --- |
| 前端 | Next.js 16.4.0（App Router）+ React 19 + TypeScript strict，纯 CSS（globals.css），无 UI 框架 |
| 后端 | Next.js Route Handlers（Node runtime），Zod 输入校验 |
| 链上数据 | viem（ABI 解码），公共只读 RPC：PublicNode（交易）+ dRPC（archive/trace） |
| 合约 | Solidity 0.8.36（solc 编译脚本，Shanghai EVM），本地测试用 EthereumJS VM（不依赖 Ganache/forge） |
| 存储 | 本地原子写入 JSON（`.data/` 目录），无数据库 |
| 测试 | node:test + tsx（18 项 TS 测试）+ 合约 EVM 测试 + API smoke（对运行中的服务） |

### 架构

```
浏览器（EvidenceCourt / AnalysisPanel / EnrichmentPanel / ReceiptPanel）
   |
Next.js Route Handlers
   |-- POST /api/cases                       创建案件（NDJSON 事件流 + 最终 CaseRecord）
   |-- GET  /api/cases, /api/cases/:id       案件列表 / 完整案件
   |-- POST /api/cases/:id/challenge         独立验证器 → 判决
   |-- POST /api/cases/:id/analysis          可选 AI 解释（DeepSeek/OpenAI，始终 unverified）
   |-- POST /api/cases/:id/enrichment        历史 Chainlink 价格 + Geth callTracer
   |-- POST /api/cases/:id/receipt           准备 BOT 链上凭证交易（钱包在浏览器签名）
   |-- GET  /api/proofs/:id                  canonical proof 精确字节（keccak == proofHash）
   |-- POST /api/proofs/:id/feedback         准备 ERC-8004 giveFeedback 交易
   |-- POST /api/proofs/:id/confirmation     从 RPC 核验真实凭证事件后记录 attestation
   |
Ethereum RPC（或原始快照导入）
   |
Flow Agent：viem ABI 解码 → Claims + 原始日志证据
Verifier：独立 ABI word 解码 → 判决 + 哈希承诺
   |
本地 JSON 存储（.data，原子写入）
   |
可选：CaseReceipt 上链（BOT Chain）/ ERC-8004 feedback
```

### 关键文件地图

| 文件 | 职责 |
| --- | --- |
| `src/lib/domain.ts` | Zod schema 与 Case/Claim/Evidence/Verdict 领域类型 |
| `src/lib/ethereum.ts` | USDC ABI、日志解析、BigInt 聚合、canonical JSON、Keccak |
| `src/lib/rpc.ts` | 带超时的 JSON-RPC、chainId 与规范区块一致性核验 |
| `src/lib/engine.ts` | 工具工作流、known-answer probe、Evidence/Claim 构建 |
| `src/lib/verifier.ts` | 独立验证器：读原始 topics/data、精确比较、生成判决 |
| `src/lib/enrichment.ts` | 历史 Chainlink USDC/USD（区块哈希读）+ callTracer 适配器与独立复核 |
| `src/lib/model.ts` / `deepseek.ts` | 可选模型分析适配器（结构化输出 + Zod + 引用存在性校验） |
| `src/lib/onchain.ts` | CaseReceipt ABI、caseKey、ERC-8004 feedback 编码 |
| `src/lib/store.ts` | 原子 JSON 存储、安全 ID 路径 |
| `src/lib/http.ts` | 同源写校验、2MB 请求上限、错误响应 |
| `src/app/api/**` | 上述所有 HTTP 接口 |
| `src/app/methodology/`、`/setup` | 方法说明页 / 配置状态检查页 |
| `contracts/src/CaseReceipt.sol` | 不可覆盖、按 attester 分区的承诺合约（无管理员/资产操作） |
| `contracts/test/CaseReceipt.t.sol` | Foundry 单元/fuzz 测试源码（本机无 forge，未执行） |
| `scripts/capture-live.ts` | 只读捕获真实回执生成样本 |
| `scripts/capture-enrichment.ts` | 抓取历史价格 + call trace |
| `scripts/deploy-contract.mjs` | 授权保护的 BOT 部署脚本（**未执行**） |
| `scripts/register-agent.mjs` | ERC-8004 prepare-only 注册 CLI（不广播） |
| `scripts/api-smoke.mjs` | 对运行中服务的 API 集成测试 |
| `tests/` | 计算、完整性、模型引用、enrichment、http origin、合约 EVM 测试 |
| `docs/examples/` | 真实交易 raw snapshot 与 provenance |
| `docs/ARCHITECTURE.md`、`DEMO_SCRIPT.md`、`INTEGRATION_CHECKLIST.md`、`HISTORICAL_EVIDENCE.md`、`COMPETITION_NOTES.md` | 信任模型、演示脚本、集成清单、历史证据说明、比赛记录 |

### 运行方式

```powershell
Set-Location 'D:\code\codex\Evidence Court'
npm ci
npm run dev -- --port 3001 --hostname 127.0.0.1   # 或 npm run build && npm run start -- --port 3001 --hostname 127.0.0.1
```

验收命令：`npm run typecheck && npm run test && npm run test:contracts && npm run compile:contracts && npm run lint && npm run build`；服务运行中另开终端跑 `npm run test:api`。

配置在 `.env.local`（不提交）：`ETHEREUM_RPC_URL`（PublicNode）、`ETHEREUM_ARCHIVE_RPC_URL`/`ETHEREUM_TRACE_RPC_URL`（dRPC）、`AI_PROVIDER=deepseek`、`DEEPSEEK_MODEL=deepseek-flash`；**`DEEPSEEK_API_KEY` 为空待用户填写**。BOT/ERC-8004 相关变量均为待验收占位。

---

## 3. 目前进度

### 已完成且经实际验收 ✅

- **五段产品流程**：生产构建 + 真实浏览器点击全流程验收通过（2026-10-07 晚 UI 改版后复验，截图 `outputs/ui-v2-home.png`、`outputs/ui-v2-verdict.png`）。三种判决（verified/contested/insufficient）、三种数据模式（demo/live/import）、案件历史、JSON 导出、方法页、配置页全部可用。
- **UI/UX 动效体系（2026-10-07 晚→深夜 v3）**：v2 基础层 `fx.tsx`（DecodeText/CountUp/Spotlight/Reveal/Aurora）+ v3 高互动层 `fx3.tsx`（ParticleField 交互粒子星座/CursorLens/Magnet/CourtStamp 盖章）与 `FlowGraph.tsx` 资金流画布（粒子沿转账边流动、悬停提示、点击直达证据）。v2 完整备份在分支 `ui-v2-backup`。支持 `prefers-reduced-motion`。
- **确定性调查引擎**：真实主网交易抓取 → USDC Transfer 解析 → BigInt 净流量 → 证据绑定 Claim → 独立验证器判决 → Keccak 承诺 → 原子存储。真实样本：交易 `0xce970e26c2df33ab787531d37d5e9123bf80b6c6b858441f289f670e2458efee`、actor `0xbbbb...ffcb`，总流出/净流出 **1,364,105.764897 USDC**（原始基数 `1364105764897`），独立复核一致。
- **历史证据增强**：同一笔交易的 Chainlink USDC/USD 历史价 **0.99990411 USD**（区块哈希读取）+ Geth callTracer **156 帧**，含独立复核、原始承诺与导出（`outputs/historical-enrichment.json`，`npm run capture:historical` 可重跑）。
- **合约与凭证**：CaseReceipt.sol 编译 + EthereumJS VM 实际签名交易测试（不可重写、per-signer caseKey、事件核验）；钱包连接/切链/提交/确认 UI；服务端核验真实 attestation 事件。
- **测试矩阵**：18 项 TS 测试 + 1 项内存 EVM 测试 + API smoke（含真实 RPC 重新抓取）全部通过；typecheck/lint/build 通过；生产依赖 0 漏洞。
- **本轮新修复（2026-10-07 下午）**：Next 16 的 route handler 中 `request.url` 恒为绑定主机名，导致浏览器经 `127.0.0.1:3001` 访问时**所有写接口被 origin 校验误拒**（"Cross-origin writes are not allowed."）。已改为标准 Origin↔Host 头比对（`src/lib/http.ts`），新增 `tests/http.test.ts`，并重启服务在浏览器全流程复验通过。**若浏览器点按钮出现跨域报错，先确认服务是用当前构建重启的。**

- **真实模型分析（2026-10-07 完成）**：用户配置 DeepSeek key 后，`deepseek-flash` 真实调用在 API 层与浏览器 UI 层验收通过——结构化输出通过 strict schema 与引用存在性校验，假设只描述模式并列出缺失证据，未宣告判决。模型输出始终标记 `unverified-model-output`，不参与确定性判决。

### 已实现但缺外部凭据，尚未真实验收 ⏸

| 事项 | 卡点（需要用户提供） |
| --- | --- |
| ~~真实模型（DeepSeek）结构化分析端到端~~ | ✅ **已完成（2026-10-07）**：用户配置了 DEEPSEEK_API_KEY，`deepseek-flash` 经官方 API 确认有效；真实调用在 API 层与浏览器 UI 层验收通过（结构化输出、真实证据引用、明确缺失证据声明、unverified 标注）。截图 outputs/real-ai-analysis-2026-10-07.png |
| BOT 测试网部署 CaseReceipt | 用户控制的浏览器钱包 + 测试网 BOT 余额 + 用户明确授权签名。部署脚本 `npm run deploy:bot` 已有授权保护，**未执行过** |
| BOT 主网 Gas 申请与主网部署 | 按主办方流程：先完成可运行 Demo + BOT 测试网验收，再由用户申请 1 BOT 主网 Gas（发放的是 Gas 代币不是钱包）；主网交易须用户明确授权。每项目仅可申请一次 |
| ERC-8004 身份注册与 feedback 上链 | 用户选择注册网络（需先向主办方确认是否要求与 BOT 同链）、钱包签名；`npm run register:agent` 默认只生成待签名 calldata 不广播 |
| Foundry fuzz / Slither | 本机未安装 forge/Slither；Foundry 测试源码已备好（`contracts/test/`） |

### 未做、需用户决策/外部行为 🚫

- 开源许可证选择与公开仓库发布（未替用户做决定）；
- 公网生产托管（当前应用是本地单用户设计，无鉴权/限流，不要直接公网部署）；
- 配音比赛视频、报名队伍资料、正式提交表单（演示脚本在 `docs/DEMO_SCRIPT.md`，无配音录像 `outputs/demo.webm` 已有）。

### 不可宣称清单（对用户/评委诚实）

在对应证据产生之前，**不得**声称：ERC-8004 已注册、BOT 已部署、主网浏览器链接存在、历史定价=成交价（它是区块末预言机观测）、净流量=利润、flash-loan 因果已证明（目前恒为 insufficient，这是设计而非缺陷）。DeepSeek 真实调用已于 2026-10-07 验收，可以宣称；但其输出永远是 unverified，不构成判决。

---

## 4. 给接手 AI 的操作建议

1. **先跑起来再改**：`npm ci` → 全部验收命令 → 启动服务 → `npm run test:api`。端口用 **3001**（3000 被其他程序占用；启动前确认没有本项目旧进程占着 3001 —— 本轮就遇到过一个遗留进程导致浏览器访问到旧版行为）。
2. **读三份文档**：`PLAN.md`（阶段状态）、`outputs/QA.md`（验收细节）、`outputs/HANDOFF.md`（历史决策背景）。
3. **不要做**：重新引入已删除的静态假数据模块（旧 `src/data/case.ts` 里的假 Aave/利润描述）；把 demo 数据说成 live；放宽验证器的精确相等原则；给用户未经请求的主网交易/发布行为。
4. **最有价值的推进顺序**（与用户协商）：填 DeepSeek key 跑一次真实分析 → 联系赛事方确认 BOT RPC/注册链 → 用户钱包完成 BOT 测试网部署 → 申请 Gas/主网部署 → ERC-8004 注册 → 公开发布与提交材料。
5. **比赛截止**：2026-10-08 12:00 北京时间，剩余时间主要耗在需要用户凭据的步骤上，代码侧已无阻塞项。

## 5. 关键参考

- 比赛手册：`docs/汉客松 S1 & ETH Wuhan 2026｜选手手册.pdf`（BOT chainId 677，Gas 币 BOT，部署需主网浏览器证据）
- ERC-8004 规范：https://eips.ethereum.org/EIPS/eip-8004 （Draft 状态）
- ETHSKILLS：https://ethskills.com/SKILL.md
- Next.js 16：改路由/缓存/配置前先读 `node_modules/next/dist/docs/`
