# playwright — MCP 服务登记（钉版）

浏览器自动化 MCP 运行时，Microsoft 官方 `@playwright/mcp` 包（Apache-2.0）。
本目录是该登记的文档源；服务本体为 npm 包，无本地代码。

## 运行配置

- Transport: stdio
- Command: `npx -y @playwright/mcp@0.0.86`（钉版，不浮动 @latest）
- Clients: dsh / codex / opencode
- 状态: pinned-upstream（2026-11-26 审阅：版本钉死，命令跨平台）

## 审阅记录（2026-11-26）

- `npx -y @playwright/mcp@latest --help` 本机启动验证通过（exit 0）
- `npm view @playwright/mcp` → version 0.0.86, license Apache-2.0
- 原登记 `cmd /c npx ...` 为原 Windows 环境残留：`cmd /c` 使 POSIX 侧
  将 `/c` 判为绝对路径（build-entry 阻断），已改为跨平台直接 `npx`
- `@latest` 浮动（unlocked-upstream 阻断）改为钉版 `@0.0.86`

## 运行时要求

- 宿主需具备 `npx`（Node.js）并可访问 npm registry（首次下载）
- 浏览器内核由包内 Playwright 管理；preflight 不执行安装

## 关联

- 路线: browser-automation（provider: playwright skill / browser-use skill）
- 导入历史原件: `catalog/audit/legacy/mcp/servers/playwright/README.md`
