// 映射补全轮守门测试（issue #4，2026-11-26）：能力矩阵缺口闭合——67 个就绪未映射技能中的 29 个进入精选目录
// 红灯先行：映射补全前本文件断言失败；注册表更新完成后全绿。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { listCapabilities, findCapabilities, renderCapabilityDirectory } from '../core/capabilities.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const NEW_ROUTES = ['code-testing', 'code-review', 'debugging', 'device-automation', 'web-publishing', 'security-audit', 'reverse-analysis', 'online-docs']
const EXTENDED_ROUTES = ['xlsx-work', 'pptx-work', 'word-document', 'information-research', 'browser-automation', 'professional-writing', 'document-typesetting']

test('mapping: eight new capability routes exist with all providers CURRENT', async () => {
  const caps = await listCapabilities(root)
  const byId = new Map(caps.routes.map(r => [r.id, r]))
  for (const id of NEW_ROUTES) {
    const route = byId.get(id)
    assert.ok(route, `路线 ${id} 必须存在`)
    assert.ok(route.providers.length >= 1, `路线 ${id} 必须有 provider`)
    for (const p of route.providers) {
      assert.equal(p.mapping_status, 'CURRENT', `${id}/${p.id} 映射哈希必须一致`)
      assert.equal(p.selectable_candidate, true, `${id}/${p.id} 必须可选（无阻断）`)
    }
  }
})

test('mapping: office generation routes no longer license-single-point (unblocked alternative present)', async () => {
  const caps = await listCapabilities(root, { group: 'office' })
  const byId = new Map(caps.routes.map(r => [r.id, r]))
  for (const id of EXTENDED_ROUTES.slice(0, 3)) {
    const route = byId.get(id)
    assert.ok(route, `路线 ${id} 必须存在`)
    const selectable = route.providers.filter(p => p.selectable_candidate)
    assert.ok(selectable.length >= 1, `${id} 必须至少有一个无许可阻断的可选 provider（不再单点依赖受限技能）`)
    const unblocked = selectable.map(p => p.id)
    if (id === 'xlsx-work') assert.ok(unblocked.includes('excel-generation'), 'xlsx-work 应含 excel-generation')
    if (id === 'pptx-work') assert.ok(unblocked.includes('tencent-pptx'), 'pptx-work 应含 tencent-pptx')
    if (id === 'word-document') assert.ok(unblocked.includes('tencent-local-office-edit'), 'word-document 应含 tencent-local-office-edit')
  }
})

test('mapping: mapped unique skill assets grow from 47 to at least 76', async () => {
  const caps = await listCapabilities(root)
  assert.ok(caps.mapped_asset_count >= 75, `映射技能数应 ≥75（consolidation-sweep 2026-11-28：debugging-and-error-recovery 并入后 75），实际 ${caps.mapped_asset_count}`)
  for (const id of ['excel-generation', 'tencent-pptx', 'test-driven-development', 'security-and-hardening', 'site-publish', 'research-guide', 'browser-use', 'doc-writing-guide', 'theme-factory', 'tencent-docs']) {
    assert.ok(caps.routes.some(r => r.providers.some(p => p.id === id)), `技能 ${id} 必须进入至少一条路线`)
  }
})

test('mapping: routing probes hit the new routes', async () => {
  const probes = [
    ['帮我写单元测试，测试先行的那种', 'code-testing'],
    ['这段代码帮我调试一下，定位 bug', 'debugging'],
    ['提交前做一次代码审查', 'code-review'],
    ['对登录模块做安全加固和安全检查', 'security-audit'],
    ['逆向分析这个固件', 'reverse-analysis'],
    ['把生成的网站发布上线，给我一个分享链接', 'web-publishing'],
    ['在腾讯文档里创建一个在线文档', 'online-docs'],
    ['操控电脑上的本地应用', 'device-automation'],
  ]
  for (const [query, expected] of probes) {
    const res = await findCapabilities(root, query)
    assert.equal(res.status, 'TASK_CANDIDATES', `查询「${query}」应有候选`)
    assert.ok(res.routes.some(r => r.id === expected), `查询「${query}」应命中 ${expected}，实际 ${res.routes.map(r => r.id).join(',')}`)
  }
})

test('mapping: extended research/browser/writing/typesetting routes gain providers without losing old ones', async () => {
  const caps = await listCapabilities(root)
  const byId = new Map(caps.routes.map(r => [r.id, r]))
  const expectKeep = {
    'information-research': ['search-core'],
    'browser-automation': ['playwright'],
    'professional-writing': ['general-writer'],
    'document-typesetting': ['tdoc-orchestrator'],
  }
  const expectAdd = {
    'information-research': ['research-guide', 'web-search-hikari', 'exa-search'],
    'browser-automation': ['browser-use'],
    'professional-writing': ['doc-writing-guide'],
    'document-typesetting': ['theme-factory'],
  }
  for (const [id, keeps] of Object.entries(expectKeep)) {
    const ids = byId.get(id).providers.map(p => p.id)
    for (const k of keeps) assert.ok(ids.includes(k), `${id} 必须保留 ${k}`)
    for (const a of expectAdd[id]) assert.ok(ids.includes(a), `${id} 必须新增 ${a}`)
  }
})

test('mapping: capability directory CAPABILITIES.md stays in sync and documents new routes', async () => {
  const rendered = await renderCapabilityDirectory(root)
  const onDisk = await fs.readFile(path.join(root, 'catalog/CAPABILITIES.md'), 'utf8')
  assert.equal(onDisk, rendered)
  for (const id of NEW_ROUTES) assert.ok(rendered.includes('（' + id + '）'), `CAPABILITIES.md 必须收录新路线 ${id}`)
})
