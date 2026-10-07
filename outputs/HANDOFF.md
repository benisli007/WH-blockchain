# Evidence Court：给下一位 AI 的完整交接

> **2026-10-07 更新**：本文档保留为历史增量记录。最新一轮（origin 校验修复 + 浏览器全流程复验 + 完整交接整理）见 **`outputs/PROJECT_HANDOFF.md`**（自包含完整版）与 `outputs/QA.md` 末尾的追加验收表。

更新日期：2026-10-07，北京时间。项目绝对路径：`D:\code\codex\Evidence Court`。

### 最新选择：DeepSeek 与 BOT Gas 申请前置条件

用户选择 DeepSeek，不再要求其提供 OpenAI key。`AI_PROVIDER=deepseek`、`DEEPSEEK_MODEL=deepseek-flash` 已在本地设置，DEEPSEEK_API_KEY留空等待用户安全填写。`src/lib/deepseek.ts` 调用官方 /chat/completions，JSON mode、disabled thinking、最多3000输出tokens；输出仍由同一Zod结构和真实evidence ID集合校验。拒绝截断/空输出/伪造引用，不改变确定性判决。不自动回退到OpenAI。新增适配器测试通过，当前16项TS测试；**尚无真实DeepSeek推理**。

用户提供了 Gas Support 截图：应先完成可运行Demo和BOT测试网基础测试，再申请1 BOT主网Gas；用户应预先配置自己的收款钱包，主办方发放的是Gas代币，不是钱包。目前本地EVM测试不能算BOT测试网测试，BOT测试网部署/链上attestation尚未做。不能提交Gas申请或宣称前置条件满足。截图强调每项目只能申请一次，获支持后仍须提供主网地址/浏览器链接/交易记录。

ERC-8004登记的是agent链上身份（registry+agentId），不是钱包。与BOT应用回执部署独立，可以在已确认有registry的其他网络进行测试/注册，不必等待BOT的Gas申请；其他链需要其自己的Gas。当前官方部署README没有列出BOT，不能宣称其不可能支持，也不能把别的链地址直接当BOT registry。先向主办方确认同链要求/地址，再由用户选择。该步骤并未授权主网交易、创建钱包或提交外部表单。

### 本轮增量（先前的“没有历史价格/trace”已过时）

用户追问为什么四项外部集成没完成。本轮实际补齐了不需要用户密钥的历史 Chainlink USDC/USD、Geth callTracer、独立复核、原始导出、配置检查页和注册 CLI。

- 实际历史证据样本：`outputs/historical-enrichment.json`，同一真实交易的价格 **0.99990411 USD**，**156** 个 call frames。`npm run capture:historical` 可重新读取。
- 新后端：`src/lib/enrichment.ts`；新接口 `POST /api/cases/:id/enrichment` 无正文；结果 `{evidence,verification}`，单独保存在 `.data/enrichments`。没有改原始 case/version1/proof 的承诺格式。
- 前端：`src/components/EnrichmentPanel.tsx` 被 AnalysisPanel 组合，在 Evidence Graph 的右侧栏展开 “Historical price & call trace”。点击实际抓取，显示缺失或真实数据，再导出完整 raw+commitment。
- 配置页 `/setup` 只显示配置存在与否，不把 key/RPC URL 回传给浏览器。`.env.local` 目前只有公共节点：交易 PublicNode，archive/trace dRPC；**OPENAI_API_KEY 与 OPENAI_MODEL 没有配置**。
- 模型调用适配器原本就是真实 Responses HTTP 代码，不是聊天里的 Codex 推理替代应用调用。仍须用户在本地配置应用 API 凭据和额度。未发生真实模型推理；可先阅读 `docs/INTEGRATION_CHECKLIST.md`。
- 新 ERC-8004 工具：`scripts/register-agent.mjs`、`docs/agent-registration.json`。`npm run register:agent` 默认只做网络/代码/ERC721接口检查、模拟和生成待签名 calldata，不广播。metadata 使用规范允许 data URI；明确 active=false、无公开 services。注册网络尚未由用户选择，不能默认 BOT 已部署官方注册表。
- BOT 部署脚本增加成功回执、runtime bytecode 和 canonical block 核验，生成有 explorer 链接的 JSON；没有实际部署。没有用户钱包签名、Gas 或本次主网授权。
- `npm run check:integrations` 是只读状态检查，生成 `outputs/integration-status.json`；一次 BOT PowerShell chainId 返回677，后续 Node请求超时。保存的状态是该次探测快照，不是永久网络断言。
- 新测试 `tests/enrichment.test.ts` 校验价格鲜度/非法价格、trace根一致性/深度/继承revert、原始commitment与显示摘要篡改，以及省略input的SELFDESTRUCT回归，当前共15项TS测试和1项实际内存EVM测试。

下一位 AI 优先读 `docs/HISTORICAL_EVIDENCE.md` 与 `docs/INTEGRATION_CHECKLIST.md`。不能宣称多资产真实利润、协议因果判决、模型实际调用、ERC-8004已注册、BOT已部署或生产已托管。必须逐项有对应证据。

本轮最终 typecheck、lint、build、15项TS测试、1项真实内存EVM测试通过；运行服务API smoke通过。真实浏览器点击历史面板取得报价与156帧，并检查了/setup配置标志；截图 `outputs/historical-evidence.png`。独立审查的缺失input问题已经修复，补测通过。生产服务仍使用3001回环地址。下一步不是重建代码，而是用户本地配置模型与确认钱包/注册链/主网授权，再执行真实外部验收。

## 1. 用户目标和必须保留的产品方向

用户是初学者，仅使用 Codex 构建项目；希望 AI 自主推进、解释关键动作、完成可运行作品，并让其他 AI 能直接接手。不要重新从零建项目，不要另建相似仓库，不要要求用户手动切换 VS Code。

Evidence Court 是桌面优先的 Ethereum 异动调查工作台，口号是 **Don't trust the answer. Verify it.**

用户输入一笔 Ethereum 交易，系统生成案件，重建稳定币资金流，把重要主张绑定到可点开的原始证据，用户 Challenge 某条主张，由另一套计算实现复核，得到透明判决，最后形成 Proof-of-Service，并准备把摘要作为 BOT Chain attestation。

必须保留五段流程：`Start Case → Investigation → Evidence Graph → Challenge → Verdict`。

当前 MVP 只处理 **Ethereum mainnet USDC 的单笔交易资金流**。目标用户是协议风险、安全、研究和运营人员。不要扩展成通用钱包分析、聊天机器人或服务市场。

## 2. 当前状态：先读这一节，避免误报完成度

本地核心闭环已经从静态动画升级成实际后端计算，并对真实 Ethereum 交易进行了抓取、生成案件和再次抓取验证。

| 阶段 | 已实现 | 尚未外部验收/当前能力边界 |
| --- | --- | --- |
| Phase 1 产品交互 | 首页、真实动作时间线、转账关系画布、Claim Inspector、三种判决、案件历史、JSON 导出、方法说明页面 | 桌面优先；移动端只有基本自适应 |
| Phase 2 调查引擎 | Zod 输入约束、原始回执、USDC Transfer 解析、BigInt 精确计算、案件保存、Keccak 承诺、独立验证器、真实 RPC 测试 | 只支持 USDC；净流量不是利润 |
| Phase 3 Agent 工作流 | 工具角色、known-answer probe、事件流；可选 OpenAI Responses 结构化解释；历史 Chainlink USDC/USD 与 Geth callTracer、原始承诺、独立复核和导出，已用真实交易验收 | 模型密钥未配置，未调用真实模型；没有协议专用 ABI 标签、闪电贷因果证明或多资产真实利润分析。历史价格是区块末预言机观测，不是成交价 |
| Phase 4 Trust/onchain | Proof-of-Service、Solidity CaseReceipt、本地 EVM 测试、带运行时代码核验的部署脚本、钱包回执操作、凭证事件核验；ERC-8004 feedback 准备；prepare-only 身份注册工具与元数据 | **未部署 BOT mainnet**；没有 Gas/钱包签名/合约地址；Foundry 和 Slither 未执行；ERC-8004 身份尚未注册，feedback 未上链。BOT chainId 677 只读探测成功过，但连接间歇超时 |
| Phase 5 提交材料 | README、架构、演示脚本、赛事来源说明、测试脚本、真实样本、交接文档、实际操作录像 `outputs/demo.webm` 和生产截图 | 尚无公开部署 URL、配音的比赛成片、实际报名队伍资料、主网浏览器证明 |

不要对用户或评委说“全部生产上线”或“AI 已证明攻击获利”。目前交付的是 **本地可运行、有真实 Ethereum 数据测试的最小调查验证系统，加上可配置的模型和链上集成代码**。

## 3. 启动、配置和验收

本机已有 Node.js 24.15.0、npm 11.12.1、Git 和 Codex。VS Code 不作为依赖。

```powershell
Set-Location 'D:\code\codex\Evidence Court'
npm ci
npm run dev -- --port 3001 --hostname 127.0.0.1
```

访问 `http://localhost:3001`。3000 原先被其他程序占用，不要误停其他项目。当前开发服务已绑定本机回环地址。

生产运行方式：先停止本项目自己的开发服务，执行 `npm run build`，再执行 `npm run start -- --port 3001 --hostname 127.0.0.1`。不要同时让开发服务和构建操作争用 `.next`。

验证命令：

```powershell
npm run typecheck
npm run test
npm run test:contracts
npm run compile:contracts
npm run lint
npm run build
npm audit --omit=dev
```

另开一个本地服务后运行 `npm run test:api`。这个测试访问运行中的接口，会生成几条本地 demo/import/live 案件，且需要公共 RPC 可用。它检查三种判决、三种数据模式、proof 字节哈希、历史读取、无效输入、跨站写入和缺少模型配置等。

`.env.local` 已创建，只包含公共只读 RPC：

```dotenv
ETHEREUM_RPC_URL=https://ethereum-rpc.publicnode.com
```

这是开发默认值，可随时替换成自己的专用 Ethereum mainnet RPC。密钥只存在服务器环境，不使用 `NEXT_PUBLIC_`。不要把 `.env.local` 提交或复制进交接消息。`.env.example` 是完整配置模板。最终服务已切换为生产构建并仍在 localhost:3001 运行。

可选模型：设置 `OPENAI_API_KEY` 与 `OPENAI_MODEL`。模型必须有账户访问权限并支持 Responses structured outputs；代码没有猜一个默认模型。页面 Optional AI hypotheses 在用户点击后才调用，说明会向 OpenAI 发送最多 80 项证据并产生 API 费用。没有密钥时会明确说明缺失，案件不会损坏。

可选 BOT 集成：配置已核验的 `BOT_RPC_URL`、`BOT_CHAIN_ID=677`、`BOT_RECEIPT_ADDRESS` 和 `BOT_EXPLORER_URL`。部署和正式签名必须得到用户明确授权。当前配置模板中的 BOT RPC/Chain ID 来自赛事手册，实际主网连通性和已部署地址尚未验收。

可选 ERC-8004：配置 `ERC8004_REPUTATION_ADDRESS`、`ERC8004_AGENT_ID`、`ERC8004_RPC_URL`；接口会查询 registry 的 identityRegistry 和 agent owner，确认身份存在。注册、签名、feedback 提交和公共 HTTPS proof 托管仍需后续完成。

## 4. 架构与文件地图

```text
Browser: EvidenceCourt / AnalysisPanel / ReceiptPanel
    |
Next.js Route Handlers
    |-- POST /api/cases: NDJSON event stream + final CaseRecord
    |-- POST /api/cases/:id/challenge: independent verifier
    |-- POST /api/cases/:id/analysis: optional unverified AI explanation
    |-- GET /api/proofs/:id: exact canonical proof JSON bytes
    |-- POST receipt/feedback preparation; wallet signs outside backend
    |-- POST confirmation: canonical BOT block + exact receipt event
    |
Ethereum RPC or raw snapshot import
    |
Flow Agent ABI decode -> Claims with raw-log evidence
    |
Verifier manual ABI-word decode -> Verdict + hash commitment
    |
Atomic local JSON store (.data)
    |
Optional CaseReceipt attest on BOT / ERC-8004 feedback
```

| 文件 | 职责 |
| --- | --- |
| `AGENTS.md` | 产品边界、证据原则、ETHSKILLS 指导、必要检查 |
| `PLAN.md` | 当前阶段和剩余事项 |
| `src/components/EvidenceCourt.tsx` | 五段流程、案件历史、事件流解析、关系画布、Claim 选择、导出 |
| `src/components/AnalysisPanel.tsx` | 显式触发可选模型解释，不修改计算和判决 |
| `src/components/ReceiptPanel.tsx` | 连接钱包、切链、提交、确认、待确认交易缓存 |
| `src/lib/domain.ts` | Zod raw snapshot/input schema 和 Case/Claim/Evidence/Verdict 类型 |
| `src/lib/ethereum.ts` | USDC ABI、解析、聚合、synthetic fixture、canonical JSON、Keccak |
| `src/lib/rpc.ts` | 有超时的 JSON-RPC、链 ID 和规范区块一致性核验 |
| `src/lib/engine.ts` | 工具工作流、probe、Evidence/Claim 构建、限制说明 |
| `src/lib/verifier.ts` | 独立读取 raw topics/data，精确比较，生成判决 |
| `src/lib/model.ts` | OpenAI Responses structured outputs、Zod 和引用存在性检查 |
| `src/lib/store.ts` | 原子写入 Case/Verdict/Analysis/Attestation，安全 ID 路径 |
| `src/lib/http.ts` | 写入 origin 核验、2 MB 请求上限、错误响应 |
| `src/lib/onchain.ts` | receipt ABI、claim-specific case key、feedback ABI/encoding |
| `src/app/api/` | 详见下一节的 HTTP 接口 |
| `src/app/methodology/page.tsx` | 用户可读的证明范围和限制 |
| `contracts/src/CaseReceipt.sol` | 不可覆盖、按 attester 分区的永久承诺；无管理员/资产操作 |
| `contracts/test/CaseReceipt.t.sol` | 不依赖 forge-std 的 Foundry 单元/fuzz 测试源码 |
| `scripts/compile-contract.mjs` | solc 编译，Shanghai EVM 目标 |
| `scripts/deploy-contract.mjs` | 授权保护的 BOT 部署脚本，未执行 |
| `scripts/capture-live.ts` | 只读捕获真实回执，并生成样本与来源记录 |
| `scripts/api-smoke.mjs` | 运行服务上的 API 集成测试 |
| `tests/` | 计算、数据完整性、模型引用和本地 EVM 测试 |
| `docs/examples/` | 真实交易 raw snapshot 和 provenance |
| `docs/ARCHITECTURE.md` | 信任模型和设计取舍 |
| `docs/DEMO_SCRIPT.md` | 四分钟和六分钟演示安排 |
| `docs/COMPETITION_NOTES.md` | 手册约束和第三方来源 |

第一版静态原型的 `src/data/case.ts` 已移除；不要重新引入其中旧的假 Aave/价格/利润描述。当前 demo 从 ABI-shaped 原始日志实际生成案件。

离线复核导出的 `{case, verdict}` 文件：`node --import tsx scripts/verify-export.ts 导出文件路径`。它重算并比较原始值、proof/claim/evidence hashes；不调用 RPC，所以不能证明链上真实性。

## 5. API 与数据形状

创建演示案件：

```json
{"mode":"demo","scenario":"supported"}
```

将 scenario 改为 `contested`，生成有意错误的 900,000 USDC 主张。真实净流量仍是 426,991 USDC，Challenge 后应被反驳。

真实调查：

```json
{"mode":"live","query":"0x...64个十六进制字符","actor":"0x...40个十六进制字符"}
```

actor 可选，默认 transaction.from。合约钱包或多级调用时，交易发起人不一定就是需要调查的实际 token actor，请明确选择地址。

Import 接收 `{"mode":"import","snapshot":{"transaction":...,"receipt":...},"actor":"可选"}`。可以直接用 `docs/examples/live-snapshot.json` 的内容作为 snapshot；导入永远保持 import 标记，不能因包含真实哈希就变成 live。

CaseRecord 包含 `snapshot, transfers, claims, evidence, events, limitations, probe, evidenceHash`。金额原始值全是十进制字符串；计算中使用 BigInt。

POST /api/cases 返回按行 JSON：`{type:"event",event:...}`、最终 `{type:"result",record:...}` 或 `{type:"error",error:...}`。HTTP 已开始后内部失败通过 error 事件表示；不要只看 HTTP 200 判断成功。

GET /api/cases 返回最近 50 条摘要。GET /api/cases/:id 返回完整案件。

Challenge 请求为 `{"claimId":"net-flow"}`，还支持 `gross-outflow` 和 `flash-loan`。判决为 verified/contested/insufficient。flash-loan 仍 insufficient：附加 trace 已能获取，但尚无协议特定事件/ABI 的完整因果校验，不能靠 selector 或资金形状认定。

POST /api/cases/:id/analysis 无需正文。返回独立的未验证模型解释；保存在 `.data/analyses`。

POST /api/cases/:id/receipt 接收 claimId 和 verdictId，重新抓取 live 回执、重算并核验已存 proof，然后准备交易。使用已存 proof 的时间戳，不另外生成不同的承诺。

GET /api/proofs/:id 返回 **canonical(proof)** 精确字节。`keccak256(这些字节)` 应等于 proofHash，API smoke 对这一点有断言。

POST /api/proofs/:id/feedback 准备 ERC-8004 giveFeedback 交易，不自动签名/广播。当前 feedbackURI 采用请求 origin：正式上链前必须提供永久可访问的公共 HTTPS 或 IPFS URI，localhost 链接不能作为正式材料。

POST /api/proofs/:id/confirmation 接收 hash/account。服务器从 BOT RPC 核验 receipt 的成功状态、链、from/to、规范区块以及 exact Attested event，再记录 attestation。

## 6. 安全和计算上的关键设计

1. USDC 是 6 位小数；禁止用 18 位小数或浮点数计算。
2. 流量计算包含所有相关 USDC 日志；重复/removed/malformed 日志会被拒绝。
3. Flow Agent 用 viem ABI decoder；Verifier 单独解析 ABI words，不复用 aggregate 或 derived transfers。这是实现独立性，不是多家数据源的独立性。
4. Verifier 检查 Claim 引用是否覆盖完整 actor transfer 集合；缺失则 insufficient。
5. 净流量精确相等才 verified；没有原型里随意的 1% 容差和 93% 置信度。
6. 没有证据不能把资金模式描述成攻击、Aave flashLoan、操纵价格或利润。
7. evidenceHash 承诺 `{chainId, mode, snapshot}`；proofHash 承诺 canonical proof。哈希能发现相对于原始承诺的改变，不能独立证明 RPC 或导入数据是真的。
8. live 验证再次获取交易、回执和规范区块；仍是同一家可配置 RPC，尚未实现双来源、最终性证据或轻客户端验证。
9. 模型只接收部分 evidence 和结构化 Claim，无工具写权限，无钱包权限；输出始终 unverified。
10. 凭证合约不验证事实、不管理资产，不应被介绍为“链上自动运行分析”。attester 自己支付 Gas；如果无人提交，local proof 依然可导出。
11. 每个 signer 独立的 caseKey 槽位防止他人抢先覆盖。caseKey 包含 caseId、claimId 和 evidenceHash。
12. 钱包 pending hash 按 verdict/chain/contract/account 分区；超时重试检查原 hash，避免重复签名。成功后由后端再核对确切的凭证事件。
13. 应用是本地单用户，无鉴权、多租户、生产限流。不要直接当成公网服务部署。

## 7. 已验证的真实样本

Transaction：`0xce970e26c2df33ab787531d37d5e9123bf80b6c6b858441f289f670e2458efee`

Actor：`0xbbbbbbbbbb9cc5e90e3b3af64bdaf62c37eeffcb`

Provider：PublicNode Ethereum RPC，2026-10-07 实际返回 chain 1。回执包含 5 条支持的 USDC transfers；该 actor 总流出与净流出为 `1,364,105.764897 USDC`。独立验证重算原始金额 `1364105764897` base units。

这是一笔真实大额转账样本，**没有证据将其定性为攻击**。Etherscan link 由 transaction hash 构成；浏览工具未能打开页面，主要验收依据是 RPC 回执与规范区块复查。

重跑捕获：

```powershell
node --env-file=.env.local --import tsx scripts/capture-live.ts 0xce970e26c2df33ab787531d37d5e9123bf80b6c6b858441f289f670e2458efee 0xbbbbbbbbbb9cc5e90e3b3af64bdaf62c37eeffcb
```

## 8. 测试、审查与依赖状态

确定性/model 校验测试已通过；本地 EVM 用 solc + EthereumJS VM 部署并执行签名的内存链交易及实际字节码，覆盖不可重写、不同 signer 同 key、事件及空值拒绝。另提供 Foundry fuzz 测试源码，但本机没有 forge，不能声称已执行 Foundry。

独立 reviewer 没有发现计算精度、哈希或合约覆盖写入方面的阻塞问题；提出的钱包 pending 缓存账户隔离问题已修复。取消事件流保护也已加入。

最初测试使用 Ganache，因大量旧 bundled dependencies 已将它卸载，替换成 EthereumJS VM；最终验收以新 VM 为准。生产依赖审计为 0 漏洞。开发工具链仍有 5 个 high 审计节点，均属于 Next ESLint 插件依赖 braces 的同一上游链，没有为清零告警而强制降级 Next 版本。solc 锁定 0.8.36，tmp 依赖覆盖到 0.2.7。最终报告在 outputs/QA.md。

之前核心版有 11 项计算/模型测试和 1 项内存 EVM 测试通过；本轮新增历史价格/trace 测试，当前 15 项测试通过。BOT 官方 RPC 一次只读调用返回 0x2a5（677），后续 Node 探测超时，实际部署前须再核查，不能宣称稳定连通或已部署。新的最终验收见 outputs/QA.md。

Next.js 16.4.0 是本次安装时的修复版。阅读 node_modules/next/dist/docs 中相关文档后再改路由、缓存或配置；根目录 AGENTS.md 包含框架追加的规则。lockfile 已保留。

## 9. 下一位 AI 的实际优先任务

先运行已有项目与测试，核对 PLAN、这份交接和真实样本，保留能演示的 demo fallback。

最有价值的后续工作按顺序是：

1. 配置用户选定模型密钥，跑一次真实结构化 AI 解释，对 refusal/incomplete 和无效引用进行端到端验收。
2. 历史 Chainlink USDC/USD 与 Geth trace adapter 已完成；先使用新面板和 outputs/historical-enrichment.json，不要重复实现。若要证明 flash-loan/攻击因果或真实 profit，仍须另加经验证的协议 ABI、事件、成交数据、多资产和成本证据。
3. 联系赛事 BOT 技术支持，核对 RPC/explorer、申请 Gas，获得用户部署授权；执行部署、验证源码，保存 explorer/transaction/contract 地址，再用用户钱包提交一份真实 live proof。
4. 配置并注册 ERC-8004 identity，选择真实 reputation registry 和独立 feedback submitter，托管 canonical proof；不要让 agent owner 自评。
5. 选定开源许可证与公开仓库、完成公开服务安全边界和部署。当前没有替用户做许可证选择或公开上传。
6. 按 docs/DEMO_SCRIPT.md 录制视频，填实际队伍信息，准备提交入口要求的材料。

用户希望自主推进，已授权正常本地编码、测试和项目内配置。需要新的明确授权的是真钱/Gas 支出、私钥操作、主网部署、公开发布等外部行为。不要为普通可逆代码工作反复请求确认。

## 10. 赛事约束与参考来源

手册归档：`docs/汉客松 S1 & ETH Wuhan 2026｜选手手册.pdf`，更新 2026-10-05。正式提交截止为 **2026-10-08 12:00 北京时间**。需可运行作品、代码与启动说明、演示材料、第三方来源和比赛期间新增内容。初评约六分钟含问答；终评四分钟展示加三分钟问答。

BOT 分赛道的有效部署需要 mainnet explorer 链接、交易和实际地址；local EVM 或演示 proof 不算有效主网部署。

参考：

- ETHSKILLS: https://ethskills.com/SKILL.md ，相关 ship/indexing/security/testing/standards/frontend-ux/tools/crops 指导已阅读。
- ERC-8004 primary spec: https://eips.ethereum.org/EIPS/eip-8004 。当前页面标记 Draft；不要把技能里的“production-ready”介绍当成标准已经 Final。
- OpenAI structured outputs: https://developers.openai.com/api/docs/guides/structured-outputs
- OpenAI Responses/text: https://developers.openai.com/api/docs/guides/text
- PublicNode: https://publicnode.com

此交接应与源码和测试一起交给下一位 AI；源码是最终事实来源。
