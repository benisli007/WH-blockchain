# Evidence Court 最终本地验收

日期：2026-10-07 北京时间。验收对象：本地 USDC 调查 MVP，不是公网或主网部署。

| 检查 | 结果 |
| --- | --- |
| 锁定依赖重装 npm ci | 通过 |
| TypeScript strict 检查 | 通过 |
| 计算/完整性/模型输出/历史证据测试 | 16 项通过，含DeepSeek适配器、1000组精度守恒与缺失trace input回归 |
| Solidity 本地 EVM 实际签名交易 | 通过，EthereumJS VM；非仅编译 |
| 合约覆盖/另一 signer/空值/事件 | 通过 |
| ESLint | 通过 |
| Next 生产构建 | 通过，最终构建无 tracing 警告 |
| 生产服务 localhost:3001 | 已启动并实测 |
| API 集成验收 | demo/live/import、三类判决、raw proof 哈希、历史、输入/origin、缺少模型配置均通过 |
| 真实 Ethereum 证据重新抓取验证 | 通过，5 USDC logs，1,364,105.764897 USDC 总流出 |
| 浏览器五段流程 | 通过 |
| 浏览器 VERIFIED/CONTESTED/INSUFFICIENT | 通过，三条流程已录制 |
| 原始日志展开与显示 | 通过；修复早期继承 grid 导致的标题挤压 |
| 桌面 1440×1000 | 截图保存到 outputs |
| 基本窄屏 | 修复 INSUFFICIENT 标题裁切；移动端非产品重点 |
| 浏览器控制台 | 实测 0 errors/0 warnings |
| 生产依赖 audit | 0 vulnerabilities |
| 全依赖 audit | 5 high，均来自 Next ESLint → fast-glob → micromatch → braces 开发工具链；未强制降级框架 |
| 真实 OpenAI 模型调用 | 未执行：无 API key/model；适配器、结构化输出、引用拒绝和缺少配置路径已测试 |
| BOT RPC 连通性 | 官方参数已核实；一次 PowerShell 只读 eth_chainId 返回677，后续Node探测超时；不能标记主网已验收 |
| BOT 主网部署/真实钱包签名 | 未执行 |
| Foundry fuzz / Slither | 提供 Foundry 源码；本机未安装/执行这两套工具 |
| ERC-8004 注册/feedback提交 | 编码/准备路径已实现；实际注册和签名未执行 |
| 历史价格实际抓取 | 通过，receipt block-hash Chainlink USDC/USD=0.99990411，独立raw ABI复核 |
| trace 实际抓取 | 通过，Geth callTracer 156 frames，独立遍历复核、revert继承与根一致性 |
| 注册工具 | prepare-only 默认、chain/ERC721/模拟/Registered事件/ownerOf/tokenURI核查已实现；无实际mint |
| 配置检查页 | /setup只显示存在标志，不显示key或RPC URL |
| 历史证据浏览器操作 | 实际点击抓取，页面显示0.99990411 USD与156帧复核；截图outputs/historical-evidence.png |

## 独立复核

ETHSKILLS ship 建议的独立 reviewer 检查了计算、哈希、接口和合约。没有发现计算精度、证据承诺或不可覆盖设计上的阻塞问题。它指出的钱包 pending 缓存按账户分区问题已修复，取消调查 stream 的保护也已加入。

本轮复核实际重放了历史价格与156帧。发现raw trace省略input时独立walker抛TypeError，已修复默认0x并加入SELFDESTRUCT和summary缺帧回归。其他新增注册、部署、配置路径未发现阻塞问题；未经签名与主网执行的流程不算外部验收。

本次开发移除了旧的静态假数据模块，保留的 demo 来自实际解析的 synthetic raw logs。为了减少开发依赖隐患，移除 Ganache 并用 EthereumJS VM 替代；solc 锁定 0.8.36，并将其 tmp 依赖覆盖为已修复的 0.2.7。核心金额语义从“利润”收紧到“USDC 净流量”。

## 交付证据

- `outputs/demo.webm`：实际浏览器操作，展示三种判决；没有配音，正式比赛可按演示脚本录制讲解版。
- `outputs/evidence-graph.png`：真实生成的 demo 转账关系图。
- `outputs/verified.png`、`contested.png`、`insufficient.png`：生产构建下的判决截图。
- `docs/examples/live-snapshot.json` 和 `live-provenance.json`：捕获的真实回执及来源。
- `outputs/HANDOFF.md`：完整 AI 交接、实现/待配置/未部署事项与下一步。
- `outputs/historical-enrichment.json`：真实case、oracle原始ABI字、完整callTracer、commitment、独立验证结果。
- `outputs/integration-status.json`：脱敏配置标志与只读网络探测快照。

## CROPS 摘要

使用本地数据存储和可替换只读 RPC；无资产托管/授权/管理员/升级权；模型发送和钱包签名需显式用户动作；原始数据与 proof 可导出；provider真实性、BOT网络、未来公开托管仍是外部信任边界。尚未发布公共仓库或确定项目许可证。完整评估在 `docs/ARCHITECTURE.md`。

## 2026-10-07 下午追加验收（本轮）

| 检查 | 结果 |
| --- | --- |
| typecheck / lint / build / 18项TS测试 / 合约测试 / API smoke | 全部通过（含新增 http origin 测试） |
| 发现并修复浏览器写操作误拒 | 已修复：Next 16 route handler 的 `request.url` 恒为绑定主机名（localhost），浏览器用 `127.0.0.1:3001` 访问时 Origin 与之不等，所有 POST 被 checkOrigin 误判为跨域。`src/lib/http.ts` 改为标准 Origin↔Host 头比对，保留 request.url 回退；新增 `tests/http.test.ts` 覆盖同源/跨域/非法 Origin |
| 浏览器五段流程复验（127.0.0.1:3001，生产构建） | 通过：Demo case → 工具事件时间线 → Evidence Graph（4笔转账/3条Claim/证据绑定）→ Challenge（独立复核步骤展示）→ VERIFIED 判决（claimed/reproduced 426991 USDC、Exact、proof 哈希、demo 来源标记） |
| /setup 配置页复验 | 通过：只显示配置存在标志，明确列出待用户完成的三件事 |
| 截图 | outputs/final-verdict-2026-10-07.png |

旧服务进程占用 3001 端口导致的旧版行为差异已通过停止该进程并重启当前构建解决。此修复为本地代码修复，未改变证据/承诺格式。

## 2026-10-07 傍晚：真实 DeepSeek 模型验收（用户配置 key 后）

| 检查 | 结果 |
| --- | --- |
| DEEPSEEK_API_KEY 写入 .env.local（不提交） | 完成；`deepseek-flash` 经官方 API 确认为有效模型名 |
| 真实模型调用（API 层） | 通过：POST /api/cases/:id/analysis HTTP 200，约5秒；返回结构化 summary/observations/hypotheses/uncertainty，status=unverified-model-output |
| 引用与 schema 校验（真实输出） | 通过：Zod strict schema 通过；observations 与 hypotheses 引用的 evidenceIds（log-0~3）全部真实存在 |
| 输出行为边界 | 通过：假设仅描述"borrow-and-repay/闪电贷样"模式并明确列出缺失证据（trace、协议 ABI、放贷方识别），未宣告判决、未编造协议身份或价格 |
| 真实模型调用（浏览器 UI 层） | 通过：Evidence Graph 右栏展开 Optional AI hypotheses → GENERATE AI ANALYSIS → 页面渲染完整分析；截图 outputs/real-ai-analysis-2026-10-07.png |

至此 Phase 3 的真实模型调用项完成。模型输出仍标记 unverified，不参与确定性判决。

## 2026-10-07 晚：UI/UX 深度改版（React Bits 风格动效）

| 检查 | 结果 |
| --- | --- |
| typecheck / lint / build | 通过；零新依赖（全部动效为自研 CSS + 小型 rAF/timeout 组件） |
| 18项TS测试 + 合约测试 + API smoke | 通过。smoke 的模型分析断言更新为按实际响应分支（200=校验分析结构 / 400=校验缺失提示），兼容已配置与未配置 key 两种环境 |
| 浏览器全流程视觉验收 | 通过：首页（极光背景/网格/噪点、渐变标题、DecodeText 解码动画、聚光卡片、发光胶囊选项卡）、调查页（进度条、时间线连接线、状态脉冲）、证据图谱（圆角发光转账卡、金色挑战按钮呼吸光）、验证页（旋转印章、扫描线）、判决页（入场模糊缩放动画、DecodeText 状态字、CountUp 金额滚动、光晕漂移） |
| 功能回归 | 五段流程、证据绑定、三种判决、导出、AI 面板、/setup 均正常；无障碍与诚实标注文案未变 |
| 截图 | outputs/ui-v2-home.png、outputs/ui-v2-verdict.png |
| 新增 | src/components/fx.tsx（DecodeText/CountUp/Spotlight/Reveal/Aurora）；globals.css 全面重写；支持 prefers-reduced-motion |

## 2026-10-07 深夜：UI v3 高互动改版

v2 已完整保留在分支 `ui-v2-backup`（提交 98acbc7），v3 在其上叠加、未删除任何 v2 资产（fx.tsx 与旧 CSS 类全部保留）。

| 新增 | 说明 |
| --- | --- |
| src/components/fx3.tsx | ParticleField 交互粒子星座（鼠标排斥+连线）、CursorLens 光标伴随环、Magnet 磁性按钮、CourtStamp 法庭盖章（冲击波+墨点飞溅+屏幕震动） |
| src/components/FlowGraph.tsx | 交互式资金流画布：转账边为贝塞尔曲线（流入薄荷/流出金色、宽度按金额），USDC 粒子沿曲线流动带拖尾，悬停显示金额提示、点击直达原始日志，+/-/⌖ 缩放，DPR 自适应，reduced-motion 静态降级 |
| globals.css v3 层 | 盖章/冲击波/飞溅/震动 keyframes、tooltip、光标环、磁性按钮；cos/sin CSS 函数用于粒子散射 |

验收：typecheck/lint/18项测试/API smoke 通过；浏览器实测悬停提示（OUTFLOW → 24,000,000 USDC）、粒子流动、盖章动画、粒子背景均工作。截图 outputs/ui-v3-flowgraph.png、outputs/ui-v3-verdict-stamp.png。构建期修复 react-hooks/purity（渲染期随机数改为确定性散布）与 ref 渲染期写入两处 lint 错误。

## 2026-10-08 凌晨：UI v3.5 全站补完

| 新增/修复 | 说明 |
| --- | --- |
| 全站统一 Chrome | SiteHeader/SiteFooter 组件：所有页面（首页/方法论/配置/404）共享品牌页头与 meridian 风页脚（印章 SVG、衬线字标、点分隔导航、左侧划入下划线） |
| 案件管理 | 新增 DELETE /api/cases/:id（origin 校验）+ 侧栏悬停删除按钮；删除当前案件自动回到首页 |
| 深链接分享 | 案件打开后 URL 自动带 ?case=<id>，可直接分享/收藏；判决页新增 COPY CASE LINK；无效 case 参数回到首页并提示 |
| live 示例填充 | Ethereum transaction 模式新增一键填入已验收主网样本（1.36M USDC 流出） |
| 404 页 | not-found.tsx：渐变标题 + 回法庭按钮 |
| 元数据 | layout 增加 OpenGraph 标签 |

验收：typecheck/lint/18项测试/API smoke 通过；/methodology、/setup、未知路径(404)、深链接重开、删除接口均实测。截图 outputs/。
