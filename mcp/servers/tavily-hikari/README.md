# tavily-hikari — MCP 服务登记（审阅通过，凭据适配待审）

Tavily Hikari 键池代理（MCP + HTTP + CLI）：网页搜索/抽取/爬取。

## 运行配置

- Transport: http (streamable)
- URL: `https://tavily.ivanli.cc/mcp`（凭据无关 HTTPS）
- 凭据: `TAVILY_HIKARI_TOKEN`（Bearer，形如 `th-<id>-<secret>`，Hikari 控制台签发）
- Clients: codex / opencode（dsh 需先审阅凭据适配器）
- 状态: reviewed-credential-required（2026-11-26 审阅通过；凭据转发策略阻断保留）

## 审阅记录（2026-11-26）

- 端点存活：无凭据请求返回 401（鉴权强制生效，与登记一致）
- URL 为凭据无关 HTTPS，无内嵌账号密码
- 令牌经环境变量 `TAVILY_HIKARI_TOKEN` 传递；Codex 侧 `bearer_token_env_var`，
  OpenCode 侧 `Authorization: Bearer` 头（**不是** OAuth 流程，勿运行
  `opencode mcp auth tavily-hikari`）

## 诚实阻断（保留）

- http + 凭据环境变量的组合触发策略性 auth-mapping 阻断：凭据转发需先审阅的
  适配器，不自动环境透传。这是治理要求，非技术故障；解除需专门的凭据适配审阅。

## 关联

- 路线: information-research（provider: web-search-hikari skill）
- g06 搜索主线纪律：无 Key 前提下优先匿名引擎（见 keenable / search-core）；
  本服务为有 Key 时的可选增强
- 导入历史原件: `catalog/audit/legacy/mcp/servers/tavily-hikari/README.md`
