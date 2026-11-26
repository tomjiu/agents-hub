// MCP 生死判定轮守门测试（issue #4，2026-11-26）：9 项 BLOCKED MCP 逐项判定
// 红灯先行：判定实施前本文件断言失败；处置完成后全绿。
// 判定依据 catalog/audit/mcp-disposition-2026-11-26/summary.json：
// 退役 4（brp/codex/node-repl/zen-browser 死登记）；修复 2（playwright 跨平台钉版、firefox-devtools 构建）；
// 审阅通过 2（keenable 匿名端点实测握手、tavily-hikari 端点实测存活）；维持 1（zai-bridge 无 Go 工具链，诚实 build-required）。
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

test('mcp: zai-bridge unchanged with complete source tree', async () => {
  const s = (await registry()).servers.find(x => x.id === 'zai-bridge')
  assert.equal(s.status, 'build-required', 'build-required 保持诚实（本环境无 Go 工具链，不伪造已构建）')
  for (const f of ['go.mod', 'cmd/zai-bridge/main.go', 'internal']) {
    assert.ok(await fs.access(path.join(root, 'mcp/servers/zai-bridge', f)).then(() => true, () => false), '源码必须完整：' + f)
  }
})

test('mcp: dsh audit blocked shrinks 13 → 6, registry has 6 live servers', async () => {
  const audit = await auditAssetUsability(root, { client: 'dsh' })
  assert.equal(audit.counts.total, 124, '资产 128 - 退役 4')
  assert.equal(audit.counts.blocked, 6, 'BLOCKED：4 Office 许可 + tavily 凭据适配 + zai-bridge 凭据适配')
  assert.equal(audit.counts.conditional, 8, 'CONDITIONAL：3 agents-md + memory-net + search-core + keenable + playwright + firefox')
  assert.equal(audit.counts.content_ready, 110)
  const servers = (await registry()).servers
  assert.deepEqual(servers.map(x => x.id).sort(), ['firefox-devtools', 'keenable', 'playwright', 'search-core', 'tavily-hikari', 'zai-bridge'])
})
