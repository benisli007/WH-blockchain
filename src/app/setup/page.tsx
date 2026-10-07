import Link from "next/link";
export const dynamic = "force-dynamic";
export default function SetupPage() {
  const fields = [
    ["模型服务选择", "AI_PROVIDER", "当前选择 deepseek；支持显式切换到 openai，不会静默回退。"],
    ["DeepSeek API 密钥", "DEEPSEEK_API_KEY", "在 .env.local 本地填写，绝不要放进聊天或前端。"],
    ["DeepSeek 模型名称", "DEEPSEEK_MODEL", "已准备 deepseek-flash；可改成你账户可用的模型。"],
    ["OpenAI 密钥（仅备用）", "OPENAI_API_KEY", "选择 DeepSeek 时不需要填写。"],
    ["Ethereum 交易节点", "ETHEREUM_RPC_URL", "必须是 Ethereum 主网，chainId 1。"],
    ["历史状态节点（可选）", "ETHEREUM_ARCHIVE_RPC_URL", "主节点能读取历史状态时可留空；支持 EIP-1898 区块哈希调用。"],
    ["调用轨迹节点（可选）", "ETHEREUM_TRACE_RPC_URL", "需要 debug_traceTransaction 和 callTracer 权限；公共节点常禁用。"],
    ["BOT 回执合约", "BOT_RECEIPT_ADDRESS", "真正部署并确认后才能填写；不是预设地址。"],
    ["ERC-8004 网络节点", "ERC8004_RPC_URL", "选择已核实部署了注册表的网络；不默认 BOT 已部署。"],
    ["ERC-8004 身份注册表", "ERC8004_IDENTITY_ADDRESS", "必须查验官方部署清单和链上代码。"],
    ["ERC-8004 网络编号", "ERC8004_CHAIN_ID", "与你选择的注册网络一致。"],
    ["ERC-8004 agentId", "ERC8004_AGENT_ID", "仅在 Registered 事件和 ownerOf 核查成功后填写。"],
  ];
  return <main style={{ maxWidth: 1000, margin: "auto", padding: "48px 24px", lineHeight: 1.7 }}>
    <Link href="/">← Evidence Court</Link><h1>集成完成检查</h1><p>这里只显示“是否填写”，不显示密钥或带密钥的 RPC 地址。已填写不等于调用成功。修改配置后需要重启应用。</p>
    <table style={{ width: "100%", textAlign: "left", borderSpacing: "0 16px" }}><thead><tr><th>集成</th><th>本地配置</th><th>说明</th></tr></thead><tbody>{fields.map(([label, key, hint]) => <tr key={key}><td>{label}<br /><code>{key}</code></td><td>{process.env[key] ? "已填写" : "未填写"}</td><td>{hint}</td></tr>)}</tbody></table>
    <h2>需要你协助的三件事</h2><ol><li>本地填写DEEPSEEK_API_KEY，模型名已准备为deepseek-flash。选择DeepSeek不需要OpenAI密钥。</li><li>准备你控制的浏览器钱包，先进行BOT测试网验收，再按主办方流程申请1 BOT主网Gas。发放的是Gas代币，不是钱包。主网交易需你明确授权并签名。</li><li>确认ERC-8004注册网络和主办方是否要求同链。它是Agent身份登记，独立于BOT回执部署。</li></ol>
    <p>BOT 官方网络：chainId 677，Gas 币 BOT。合约部署不会接触用户代币，不需要授权 USDC。不要交出助记词或私钥。</p>
    <p>历史价格和 trace 在每个案件的证据侧栏点击 “Historical price & call trace” 获取。未获取到的数据会显示缺失原因，不以 $1 或虚构轨迹替代。</p>
    <p>ERC-8004 工具默认只生成待签名交易，不广播。详细步骤见项目中的 docs/INTEGRATION_CHECKLIST.md。</p>
  </main>;
}
