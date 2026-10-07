# Competition notes and provenance

## Handbook constraints used

Source: `汉客松 S1 & ETH Wuhan 2026｜选手手册`, last updated 2026-10-05.

- Formal development window: 2026-10-06 20:00 to 2026-10-08 12:00 CST (40 hours).
- Submission must include a runnable project, interaction, code/run instructions, and demo material.
- Existing work and reused code, assets, and third-party components must be disclosed.
- First-round review: roughly six minutes of demo/Q&A per team.
- Final review: four-minute presentation plus three-minute Q&A.
- General scoring: technical completion, innovation, scenario value, track fit, and presentation quality, each 20%.
- Public Goods track highlights Agent service trust and Ethereum anomaly investigation.
- BOT Chain deployment requires verifiable mainnet explorer, transaction, and contract/application evidence.

## Work created during this project

- Repository rules and execution plan
- Evidence Court desktop UI and complete fixture-driven interaction flow
- Structured case, claim, evidence, challenge, and verdict presentation
- Raw USDC investigation engine, independent verifier, persistence and streaming API
- Live Ethereum sample capture and repeated verification
- Optional structured OpenAI analysis with evidence citation constraints (not exercised with a real key)
- Proof hashes, immutable attestation contract, local EVM tests and wallet integration code
- ERC-8004 feedback preparation, source-bound proof endpoint and chain confirmation checks
- Submission/demo/architecture materials and AI handoff

## Reused components and sources

- Next.js, React, TypeScript, and ESLint under their respective open-source licenses.
- ETHSKILLS is referenced as current Ethereum engineering guidance; it is not copied into application runtime code.
- The demo investigation content is synthetic fixture data and is labeled in the product.
- viem (MIT), Zod (MIT), tsx (MIT), solc/Solidity tooling (upstream GPL-3.0), EthereumJS local EVM test tooling (MIT). Ganache was initially used and then removed due to obsolete bundled dependencies.
- PublicNode Ethereum RPC provided the captured live transaction; snapshots and provenance are under docs/examples.
- Optional model integration follows OpenAI Responses and structured outputs documentation. No model inference has been performed without a configured key.
- No external stock images/fonts are required. System font fallbacks are used.

## Material completion limits

BOT mainnet deployment, block explorer source verification, real wallet signing, ERC-8004 identity/feedback registration and public hosting have not occurred. Contract unit/fuzz tests are provided for Foundry; local solc + EthereumJS VM tests execute signed in-memory transactions because forge is not installed. The repository has no chosen project-wide open-source license and has not been publicly uploaded.

Update this file whenever external code, datasets, APIs, visual assets, or existing project components are introduced.
# 2026-10-07 后续开发补记

用户随后选择DeepSeek，新增官方Chat Completions JSON-mode适配器和本地输出/引用验证；保留OpenAI显式备用，不自动回退。新增测试后16项TS测试通过，实际API密钥未配置，没有声称真实模型调用。用户Gas支持截图要求可运行Demo和BOT测试网基础测试后才能申请1 BOT主网Gas，预先配置收款钱包、每项目仅一次申请；本地EVM测试不算该测试网验收。当前没有提交申请、创建钱包、发币或广播交易。

本轮新增历史 Chainlink USDC/USD、Geth callTracer、附加证据承诺与独立复核、原始导出、配置页、只读集成检查和 ERC-8004 prepare-only 注册工具。只读链数据来自配置的 PublicNode/dRPC 公共节点；引用 Chainlink 的官方 feed directory/API、Geth callTracer 文档、ERC-8004规范与官方部署仓库。没有引入新的运行时依赖，没有复用第三方完整应用或冒充先前工作的主网部署。

真实样本历史报价0.99990411 USD、156个调用帧，完整raw在 outputs/historical-enrichment.json。BOT官方节点曾只读返回677，后续有超时；没有签名、Gas支出、注册或部署。原阶段判决和proof格式保持兼容。模型API仍未配置，赛事主网凭证要求仍未满足。


## 2026-10-07 下午：origin 修复与最终复验

浏览器经 127.0.0.1:3001 访问时发现所有写接口被误拒：Next 16 route handler 的 request.url 恒为绑定主机名（localhost），与浏览器 Origin 不一致。checkOrigin 改为标准 Origin↔Host 头比对并保留原逻辑回退（src/lib/http.ts），新增 tests/http.test.ts，共18项TS测试。停止了占用3001的遗留旧服务进程后，用当前生产构建在浏览器复验五段流程（demo案件→调查→证据图谱→挑战→VERIFIED判决）与/setup页，截图 outputs/final-verdict-2026-10-07.png。完整交接文档整理为 outputs/PROJECT_HANDOFF.md。本轮只改本地校验逻辑，未改变证据/承诺格式，没有外部发布或链上操作。

## 2026-10-07 傍晚：真实 DeepSeek 调用验收

用户提供了 DeepSeek API key，已写入本地 .env.local（未提交）。经官方 api.deepseek.com 实测，DEEPSEEK_MODEL=deepseek-flash 为有效模型名。真实调用在 API 层与浏览器 UI 层均验收通过：结构化输出通过 strict schema 与引用存在性校验，假设只作模式描述并列出缺失证据，未越权下判决。模型分析仍为 unverified-model-output。首次真实外部模型推理发生，产生少量 API 费用（用户知情，页面有提示）。

## 2026-10-07 晚：UI/UX 深度改版

用户要求参考 reactbits.dev 等风格深度优化视觉。零新依赖：新增 src/components/fx.tsx 自研动效组件（DecodeText 文字解码、CountUp 数字滚动、Spotlight 鼠标聚光卡片、Reveal 模糊入场、Aurora 极光背景），globals.css 全面重写为设计令牌体系（渐变标题、发光按钮、呼吸光、扫描线、时间线动画、自定义滚动条、prefers-reduced-motion 支持）。所有产品文案、诚实标注、证据引用格式保持不变；typecheck/lint/build/18项测试/API smoke 与浏览器五段流程全部复验通过。截图 outputs/ui-v2-home.png、ui-v2-verdict.png。

## 2026-10-07 深夜：UI v3 高互动层

用户要求更具冲击力的互动 UI。v2 完整保留于分支 ui-v2-backup。v3 新增 fx3.tsx（ParticleField/CursorLens/Magnet/CourtStamp，零依赖 Canvas2D）与 FlowGraph.tsx（资金流画布：贝塞尔边、双色粒子流动、悬停金额提示、点击直达证据、缩放）。判决页新增法庭盖章动画（冲击波、墨点飞溅、屏幕震动）。诚实标注与证据格式不变。18项测试与API smoke通过。
