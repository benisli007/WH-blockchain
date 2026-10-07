# 历史证据技术说明

实际样本交易 `0xce970e26c2df33ab787531d37d5e9123bf80b6c6b858441f289f670e2458efee`，区块 `0x18ed480`。重新抓取原始 receipt，并与原有 evidenceHash 完全匹配后才执行 enrichment。

价格地址：`0x8fFfFfd4AfB6115b954Bd326cbe7B4BA576818f6`。来源是 [Chainlink reference directory](https://reference-data-directory.vercel.app/feeds-mainnet.json) 的 Ethereum USDC/USD 项，再实际读 decimals=8、description="USDC / USD" 核对接口。[接口规范](https://docs.chain.link/data-feeds/api-reference)。同名 feed 有多个条目，不能仅靠名称猜地址。

价格调用使用 EIP-1898 `{blockHash,requireCanonical:true}`，不是 latest。主节点与 archive 节点的 chainId、区块哈希和 timestamp 必须一致。检查 answer>0、startedAt<=updatedAt、updatedAt<=区块时间、answeredInRound>=roundId；当前鲜度策略是 24 小时，并非所有 feed 的通用官方 heartbeat。

样本结果：answer=99990411，decimals=8，价格=0.99990411 USD；roundId=73786976294838206488；updatedAt=1791308231；在区块时间的年龄=34368 秒。该观测是区块末的预言机状态，不能证明交易内的具体执行价格或操纵。

trace 使用 [Geth callTracer](https://geth.ethereum.org/docs/developers/evm-tracing/built-in-tracers)。主节点 PublicNode 禁用了 debug_traceTransaction；本轮改为已核实 [dRPC 公共 Ethereum endpoint](https://drpc.org/docs/ethereum-api) https://eth.drpc.org 的只读接口。样本取得 156 个 call frames。根 from/to/input 与原交易一致，provider receipt blockHash 必须一致。最多 2000 帧、深度 64，父节点 reverted 时所有后代继承失败标识。仅展示 selector，不把 delegatecall 目标、selector 或金额形状冒充协议身份。

`src/lib/enrichment.ts`：抓取与解析；`verifyEnrichment` 从 raw ABI words 复核 oracle，独立迭代遍历 call frames 复核所有展示字段。附加 commitment = digest({caseId,evidenceHash,raw})。独立复核保护内部一致性，不是多节点共识、链状态证明或 EVM 重执行证明。

价格/trace 分别失败时仍返回剩余证据与明确限制。demo/import 不允许历史抓取。数据单独保存在 `.data/enrichments`，不修改既有 CaseRecord、Claim、Verdict 或链上 proof。样本全量位于 `outputs/historical-enrichment.json`；可运行 `npm run capture:historical` 重新读取，不保证公共服务永远可用。
