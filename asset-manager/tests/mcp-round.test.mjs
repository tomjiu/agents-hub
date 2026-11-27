// MCP 生死判定轮守门测试（issue #4，2026-11-26）：9 项 BLOCKED MCP 逐项判定
// 红灯先行：判定实施前本文件断言失败；处置完成后全绿。
// 判定依据 catalog/audit/mcp-disposition-2026-11-26/summary.json：
// 退役 4（brp/codex/node-repl/zen-browser 死登记）；修复 2（playwright 跨平台钉版、firefox-devtools 构建）；
// 审阅通过 2（keenable 匿名端点实测握手、tavily-hikari 端点实测存活）；维持 1（zai-bridge 无 Go 工具链，诚实 build-required）。
// 2026-11-27 续轮（issue #4 技能可用性审查）：安装官方 go1.24.10 工具链后 zai-bridge
// build-required → built-verified（真实构建 + go test 3 包 + 结构性 stdio 握手 19 工具，零上游调用）；
// 依据 catalog/audit/zai-bridge-build-2026-11-27/summary.json；凭据适配器 auth-mapping 阻断如实保留。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadCatalog, readToml } from '../core/catalog.mjs'
import { describeAssetUsability, auditAssetUsability, blockedMcpStatuses } from '../core/usability.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const registry = () => readToml(path.join(root, 'mcp/registry.toml'))

test('mcp: dead legacy registrations retired, originals preserved', async () => {
  const catalog = await loadCatalog(root)
  for (const id of ['mcp.brp', 'mcp.codex', 'mcp.node-repl', 'mcp.zen-browser']) {
    assert.ok(!catalog.has(id), id + ' 必须撤登记（死登记：外部安装/原环境专用/未捆绑）')
  }
  const ids = (await registry()).servers.map(s => s.id)
  for (const id of ['brp', 'codex', 'node-repl', 'zen-browser']) {
    assert.ok(!ids.includes(id), 'registry 不得再有 ' + id)
  }
  for (const dir of ['brp', 'codex', 'node_repl', 'zen-browser']) {
    assert.ok(await fs.access(path.join(root, 'catalog/audit/legacy/mcp/servers', dir, 'README.md')).then(() => true, () => false), 'legacy 原件必须保留：' + dir)
  }
})

test('mcp: playwright pinned cross-platform entry at live location', async () => {
  const s = (await registry()).servers.find(x => x.id === 'playwright')
  assert.ok(s, 'playwright 登记必须在')
  assert.equal(s.command, 'npx', '命令必须跨平台')
  assert.ok(!s.args.includes('/c'), '不得残留 Windows cmd /c')
  assert.ok(s.args.some(a => /^@playwright\/mcp@\d+\.\d+\.\d+$/.test(a)), '必须钉死版本号')
  assert.ok(!s.args.some(a => a.includes('@latest')), '不得浮动 @latest')
  assert.ok(!blockedMcpStatuses.includes(s.status), '状态不得为阻断审阅态，实际 ' + s.status)
  assert.ok(s.clients.includes('dsh'), 'dsh 应可选用（browser-automation 路线运行时）')
  const a = (await loadCatalog(root)).get('mcp.playwright')
  assert.equal(a.path, 'mcp/servers/playwright', '登记路径必须迁出审计区')
  assert.equal(a.source.kind, 'npm')
  assert.equal(a.source.license, 'Apache-2.0')
})

test('mcp: firefox-devtools built artifact committed and deployable for dsh', async () => {
  assert.ok(await fs.access(path.join(root, 'mcp/servers/firefox-devtools-mcp/dist/index.js')).then(() => true, () => false), 'dist/index.js 必须随仓提交（新 checkout 可部署）')
  const s = (await registry()).servers.find(x => x.id === 'firefox-devtools')
  assert.ok(!blockedMcpStatuses.includes(s.status), '状态不得为阻断审阅态，实际 ' + s.status)
  assert.ok(s.clients.includes('dsh'), 'dsh 应可选用')
  const [u] = await describeAssetUsability(root, ['mcp.firefox-devtools'], { client: 'dsh' })
  assert.equal(u.status, 'CONDITIONAL', 'dsh 下应为 CONDITIONAL（运行验收要求）而非 BLOCKED')
  assert.ok(!u.blockers.some(b => b.code === 'build-entry'), 'build-entry 必须已消除')
})

test('mcp: keenable reviewed anonymous endpoint selectable for dsh', async () => {
  const s = (await registry()).servers.find(x => x.id === 'keenable')
  assert.ok(!blockedMcpStatuses.includes(s.status), '审阅完成（匿名 MCP 握手实测），状态不得为阻断态，实际 ' + s.status)
  assert.ok(s.clients.includes('dsh'), 'dsh 应可选用（无 Key 前提下的匿名搜索 MCP）')
  const a = (await loadCatalog(root)).get('mcp.keenable')
  assert.equal(a.path, 'mcp/servers/keenable', '登记路径必须迁出审计区')
  const [u] = await describeAssetUsability(root, ['mcp.keenable'], { client: 'dsh' })
  assert.equal(u.status, 'CONDITIONAL')
  assert.deepEqual(u.blockers, [], 'dsh 下应零阻断（匿名 HTTPS 端点，无凭据转发）')
})

test('mcp: tavily-hikari reviewed; credential adapter is the only policy blocker', async () => {
  const s = (await registry()).servers.find(x => x.id === 'tavily-hikari')
  assert.ok(!blockedMcpStatuses.includes(s.status), '审阅完成（端点存活+401 鉴权证实），实际 ' + s.status)
  const a = (await loadCatalog(root)).get('mcp.tavily-hikari')
  assert.equal(a.path, 'mcp/servers/tavily-hikari', '登记路径必须迁出审计区')
  const [u] = await describeAssetUsability(root, ['mcp.tavily-hikari'], { client: 'codex' })
  assert.ok(!u.blockers.some(b => b.code === 'mcp-review'), 'mcp-review 必须已消除')
  assert.ok(u.blockers.some(b => b.code === 'auth-mapping'), '凭据适配器审阅仍需（http+token 策略性诚实阻断）')
})

test('mcp: zai-bridge built and verified with real Go toolchain (2026-11-27 follow-up round)', async () => {
  const s = (await registry()).servers.find(x => x.id === 'zai-bridge')
  // 2026-11-27 续轮：PR #32 判定时本机无 Go 工具链故诚实维持 build-required；
  // 本轮安装官方 go1.24.10 后完成真实构建验证，状态演进为 built-verified（证据闭合于审计留档）。
  assert.equal(s.status, 'built-verified', '构建已实测验证（go build + go test 3 包 + 结构性握手），实际 ' + s.status)
  for (const f of ['go.mod', 'cmd/zai-bridge/main.go', 'internal']) {
    assert.ok(await fs.access(path.join(root, 'mcp/servers/zai-bridge', f)).then(() => true, () => false), '源码必须完整：' + f)
  }
  // 证据留档必须闭合：构建工具链、探针结果与历史记录一致性
  const evidence = JSON.parse(await fs.readFile(path.join(root, 'catalog/audit/zai-bridge-build-2026-11-27/summary.json'), 'utf8'))
  assert.equal(evidence.after.status, 'built-verified')
  assert.ok(evidence.build.toolchain.startsWith('go1.24.10'), '真实官方工具链，实际 ' + evidence.build.toolchain)
  assert.equal(evidence.build.exit_code, 0)
  assert.equal(evidence.tests.packages_ok, 3, 'go test 三个包全过（config/mcp/zai）')
  const versionProbe = evidence.probes.find(p => p.name === 'version-check')
  assert.equal(versionProbe.output, 'zai-bridge 0.3.1', '二进制版本与登记 version 0.3.1 一致')
  const handshake = evidence.probes.find(p => p.name === 'mcp-handshake')
  assert.equal(handshake.tools, 19, '结构性握手 19 工具（单 token 模式）与 0.3.1 历史 DSH 验证记录一致')
  assert.equal(handshake.upstream_calls, 0, '占位凭据仅驱动本地协议层，零上游调用')
  assert.equal(evidence.after.blocked, 6, 'auth-mapping 凭据适配阻断如实保留（治理项，构建验证不解锁）')
  // 凭据适配器审阅不越权解除：dsh 审计下 zai-bridge 仍 BLOCKED 且唯一阻断码为 auth-mapping
  const [u] = await describeAssetUsability(root, ['mcp.zai-bridge'], { client: 'dsh' })
  assert.equal(u.status, 'BLOCKED', 'built-verified 不等于凭据适配解锁')
  assert.deepEqual(u.blockers.map(b => b.code), ['auth-mapping'], '构建验证不越权解除凭据适配器审阅')
})

test('mcp: dsh audit blocked shrinks 13 → 6, registry has 6 live servers', async () => {
  const audit = await auditAssetUsability(root, { client: 'dsh' })
  assert.equal(audit.counts.total, 117, '资产 128 - 退役 4（MCP 轮）- 5（搜索家族合并轮）- 2（consolidation-sweep 2026-11-28：调试双子并入 systematic-debugging + source-index 并入 skill-search）')
  assert.equal(audit.counts.blocked, 6, 'BLOCKED：4 Office 许可 + tavily 凭据适配 + zai-bridge 凭据适配')
  assert.equal(audit.counts.conditional, 8, 'CONDITIONAL：3 agents-md + memory-net + search-core + keenable + playwright + firefox')
  assert.equal(audit.counts.content_ready, 103, '105 - 2（被吸收技能原为 CONTENT_READY）')
  const servers = (await registry()).servers
  assert.deepEqual(servers.map(x => x.id).sort(), ['firefox-devtools', 'keenable', 'playwright', 'search-core', 'tavily-hikari', 'zai-bridge'])
})
