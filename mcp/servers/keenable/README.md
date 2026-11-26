# keenable — MCP 服务登记（匿名审阅通过）

面向 AI Agent 的网页搜索 MCP（Web search built for AI agents）：按主题检索最新网页、
按站点/发布日期收窄、以干净 Markdown 读取任意 URL。免费层匿名可用，无需凭据。

## 运行配置

- Transport: http (streamable)
- URL: `https://api.keenable.ai/mcp`（凭据无关 HTTPS）
- Clients: dsh / codex / opencode
- 状态: reviewed-anonymous（2026-11-26 匿名 MCP 握手实测通过）

## 审阅记录（2026-11-26）

- POST `initialize` 握手（无任何凭据）成功返回：
  `serverInfo: keenable-mcp-server 0.2.1 "Keenable Web Search"`，
  protocolVersion 2025-03-26，capabilities tools/resources/prompts
- GET 探测返回 405（端点存活，MCP 走 POST 属预期）
- `env_names = []`：匿名免费层；更高限额需 `keenable login`（客户端侧，与本登记无关）

## 定位

- 无 Key 前提（g06 搜索主线纪律）下的**匿名外部搜索 MCP**，与本地构建的
  search-core（stdio）互补；information-research 路线的运行时候选
- 关联 skill: `skills/individual/research/keenable-cli/`

## 关联

- 导入历史原件: `catalog/audit/legacy/mcp/servers/keenable/README.md`
