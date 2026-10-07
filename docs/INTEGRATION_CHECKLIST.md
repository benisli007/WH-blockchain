# 外部集成：需要用户做什么，Codex 接着做什么

项目：`D:\code\codex\Evidence Court`。本地检查页：`http://localhost:3001/setup`。

## 1. 已不需要用户额外提供的部分

历史 USDC/USD 价格与 Geth callTracer 已实现并用真实交易验收。当前公共只读配置：PublicNode 读取交易，dRPC 读取历史状态和调用轨迹。公共服务可能限流/超时，可替换节点。它们收到的是交易哈希和只读请求，不是钱包密钥。

证据侧栏展开 Historical price & call trace，点击 ANALYZE PRICE & TRACE，再导出 JSON。原始数据、单独 commitment、独立校验和缺失说明保存在 `.data/enrichments`。这不改变旧的转账 Claim/Verdict，不将净流量包装为利润。

## 2. 模型：需要本地 API 配置，不需要模型训练

**最新用户选择为 DeepSeek。** 当前已选择 AI_PROVIDER=deepseek，DEEPSEEK_MODEL=deepseek-flash。请在 `.env.local` 的 DEEPSEEK_API_KEY= 后本地粘贴自己的密钥，不要发到聊天。旧的OpenAI配置说明仅用于未来显式切换；选择DeepSeek不需要OpenAI账号。接口采用[官方Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion/)，JSON mode不是schema保证，因此服务端继续严格检查结构和证据引用。代码/模拟测试已完成，真实调用待本地密钥。

需要你有 API 账号、可用额度和模型访问权限。不要把密钥发送给 AI 聊天。你可以在 Codex 的文件编辑器打开项目根目录 `.env.local`，在本地填写：

```dotenv
OPENAI_API_KEY=你的本地密钥
OPENAI_MODEL=你账号可用且支持结构化输出的模型名称
```

不要在文件中保留上述说明性中文占位符。没有指定默认模型，避免静默选择你的账户没有权限的模型。填好后只告诉 Codex“已本地配置，可以测试”。Codex 会重启服务，用真实案件点击 GENERATE AI ANALYSIS，核验返回内容/引用/拒绝/费用提示，不输出密钥，不让模型决定金额判决。

Codex 的现有登录没有为本项目提供应用 API 密钥，本轮没有可用的应用密钥供应工具。结构化调用文档：[OpenAI 官方说明](https://developers.openai.com/api/docs/guides/structured-outputs)。

## 3. BOT 部署：需要钱包、Gas 和本次明确授权

**用户Gas支持截图补充：** 先有可运行Demo，在BOT测试网完成基础链上测试，再申请1 BOT用于主网部署与必要交互。收款钱包应先配置，主办方不负责“给钱包”。目前本地EthereumJS EVM测试不能冒充BOT测试网测试。每项目一次Gas申请；获得代币仍不算主网部署完成。必须先补测试网部署/回执交互，再准备申请材料，不自动提交。

先回复：是否有钱包、是否有 BOT Gas。可以提供公开钱包地址，不能提供私钥或助记词。

官方核实参数：RPC `https://rpc.botchain.ai`，chainId **677**，Gas 币 **BOT**，浏览器 `https://scan.botchain.ai`。[官方参数](https://dev-docs.botchain.ai/docs/Developers/quick-guide/)。一次只读探测返回 `0x2a5`；后续 Node 请求出现超时，正式执行前必须重新核查连接和估算 Gas。

明确表达授权，例如“允许在 BOT 主网部署 Evidence Court CaseReceipt，钱包由我签名，Gas 上限为我确认的额度”。Codex 不会从“完成项目”推断可以花费你的资金，也不会自行买币、桥接或上主网。

已有合约、编译、本地 EVM 测试和高级 CLI 部署脚本。脚本要求 `CONFIRM_MAINNET_DEPLOY=I_AUTHORIZE_BOT_MAINNET` 与仅存在于临时进程环境的签名密钥。优先使用用户自己控制的钱包签名；不建议初学者把私钥交给 CLI。部署之后脚本检查成功回执、canonical block、runtime bytecode 一致，生成 `outputs/bot-deployment-*.json`。还要完成浏览器源码验证并配置 BOT_RECEIPT_ADDRESS/BOT_EXPLORER_URL，实际签一条真实案件回执后才能宣称主网已完成。

## 4. ERC-8004：先选择注册链，不能默认 BOT 支持

注册和 BOT 凭证不必在同一条链，但比赛适配要求应与主办方核对。[注册表官方部署清单](https://github.com/erc-8004/erc-8004-contracts)。规范目前标为 Draft，部署情况与规范状态是两件不同的事。

你需要提供：注册网络选择、公开钱包地址、该链的 Gas、本次注册授权。不要直接把 Ethereum/Base 的注册表地址填到 BOT 链；必须查官方清单、链上代码和接口。

`.env.local` 配置 ERC8004_RPC_URL / ERC8004_IDENTITY_ADDRESS / ERC8004_CHAIN_ID / ERC8004_OWNER_ADDRESS。执行 `npm run register:agent` 默认仅做只读核查、模拟和待签名交易生成，**不广播**。原始元数据在 `docs/agent-registration.json`，用规范允许的 data URI，不需要先购买 IPFS 服务。

当前元数据诚实标注 active=false、services=[]、x402Support=false，没有冒充 MCP/A2A 或公开在线服务。公开部署后再更新可验证 endpoint。高级签名路径有单独确认开关 CONFIRM_AGENT_REGISTRATION；签名密钥仅在临时进程环境。收到 Registered 事件后还要查 ownerOf/tokenURI 并保存证明，才能填 ERC8004_AGENT_ID。Reputation feedback 由不同用户签名且需要可公开访问的 proof URI，不应刷自评。

## 5. 发布与比赛交付

公开 hosting、仓库公开、许可证、队伍/联系方式和报名提交仍需用户选择。当前应用仅面向本地单用户，直接公网暴露前必须加入身份认证、限流、持久存储和模型费用控制。不能只把 localhost 换成公网地址就称生产上线。

## 下一位 AI 的验收顺序

1. 读取 outputs/HANDOFF.md 和 PLAN.md；先保持已有五段流程可运行。
2. 用户本地配置模型后，实际调用并保存经过脱敏的验收摘要。
3. 用户确认注册网络/钱包/Gas/授权后，先模拟和估算，再让用户签名；每个链上动作独立确认。
4. 对部署/注册/回执保存主网交易哈希、区块、地址和可访问浏览器链接。
5. typecheck、test、test:contracts、lint、build、API smoke 和真实浏览器流程全部通过后更新交接；未经证据支持的项目仍标待验收。
