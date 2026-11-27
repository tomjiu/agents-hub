// 搜索家族合并轮守门测试（issue #4，2026-11-27）：Tavily Hikari 六触发收敛为单一入口
// 红灯先行：合并前本文件断言失败；合并完成后全绿。
// 背景：web-search-hikari（总入口：MCP/HTTP/CLI 三模式 + token 规则 + 优先级）与 5 个
// tavily-hikari-* 子命令薄包装（各 <1.2KB、仅 SKILL.md）在同一触发空间竞争——
// 克隆代理面对 6 个"Use this skill for Tavily search/extract/research"技能无从选择。
// PR #30 曾判"保留观察"；本轮按用户指示（重复合并重写、整体不零散）吸收合并。
// 吸收方向：5 个薄包装的全部唯一内容（doctor/子命令/research status+poll/smoke/契约）
// 并入 web-search-hikari 单一技能；原件 git 历史可溯（薄包装无脚本/参考资源）。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadCatalog, readToml } from '../core/catalog.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const DISSOLVED = ['tavily-hikari-cli', 'tavily-hikari-search', 'tavily-hikari-extract', 'tavily-hikari-research', 'tavily-hikari-best-practices']
const UMBRELLA = 'web-search-hikari'

test('search-merge: five thin subcommand wrappers dissolved, umbrella remains the single entry', async () => {
  const catalog = await loadCatalog(root)
  for (const id of DISSOLVED) {
    assert.ok(!catalog.has(id), id + ' 不得再作为独立技能登记（并入 ' + UMBRELLA + '）')
    await assert.rejects(() => fs.access(path.join(root, 'catalog/assets', id + '.toml')), '资产登记文件必须移除：' + id)
    await assert.rejects(() => fs.access(path.join(root, 'catalog/provenance', id + '.json')), 'provenance 记录必须移除（git 历史可溯）：' + id)
    await assert.rejects(() => fs.access(path.join(root, 'skills/individual/research', id)), '技能目录必须移除：' + id)
  }
  assert.ok(catalog.has(UMBRELLA), UMBRELLA + ' 必须保留登记（家族唯一入口）')
})

test('search-merge: umbrella absorbs dissolved names as aliases and owns absorbed content', async () => {
  const a = (await loadCatalog(root)).get(UMBRELLA)
  const aliases = (a.discovery && a.discovery.aliases) || []
  for (const dissolved of DISSOLVED) {
    assert.ok(aliases.includes(dissolved), UMBRELLA + ' aliases 必须吸收 ' + dissolved + '（旧名可检索）')
  }
  const skill = await fs.readFile(path.join(root, a.path, 'SKILL.md'), 'utf8')
  // 五个薄包装的唯一实质内容必须全部并入：
  assert.ok(skill.includes('tvly-hikari doctor'), 'doctor 自检命令（原 tavily-hikari-cli）必须并入')
  assert.ok(skill.includes('research status') && skill.includes('research poll'), 'research 异步 follow-up（原 tavily-hikari-research）必须并入')
  assert.ok(skill.includes('crawl') && skill.includes('map'), 'crawl/map 子命令覆盖（原 tavily-hikari-cli）必须并入')
  assert.ok(/th-<id>-<secret>|th-&lt;id&gt;/.test(skill), 'Hikari token 形态规则（原 best-practices）必须并入')
  assert.ok(skill.includes('TAVILY_API_BASE_URL') && skill.includes('TAVILY_API_KEY'), 'wrapper 契约（原 cli）必须并入')
  assert.ok(skill.includes('doctor') && skill.includes('smoke'), '快速冒烟（原 best-practices）必须并入')
  // 旧"Detailed skills (optional)"交叉引用必须移除（指向已溶解技能）
  assert.ok(!skill.includes('Detailed skills'), '对已溶解 5 技能的交叉引用必须移除')
})

test('search-merge: umbrella description states single-entry scope without sibling competition', async () => {
  const a = (await loadCatalog(root)).get(UMBRELLA)
  const skill = await fs.readFile(path.join(root, a.path, 'SKILL.md'), 'utf8')
  const fm = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]
  assert.ok(/single entry|唯一入口|统一入口/i.test(fm), 'description 必须声明单一入口地位（终结触发歧义）')
})

test('search-merge: total asset count 124 → 119 and catalog stays consistent', async () => {
  const catalog = await loadCatalog(root)
  assert.equal(catalog.size, 117, '资产 124 - 退役 5 个薄包装（本轮）- 2（consolidation-sweep 2026-11-28 续轮：调试双子 + 索引垫片）')
  // 保留对照层（裁定为分层设计非重复）：identity 变体 + 路由器 + 编排器不误伤
  for (const kept of ['tencent-docs', 'tencent-saas-docs', 'tencent-docs-routing', 'tdoc-orchestrator', 'excel-handler', 'excel-generation', 'search-core', 'exa-search', 'keenable-cli']) {
    assert.ok(catalog.has(kept), kept + ' 不得误伤（分层设计/身份变体/不同 provider）')
  }
})

test('search-merge: capabilities directory re-rendered without dissolved providers', async () => {
  const caps = JSON.parse(await fs.readFile(path.join(root, 'catalog/capabilities.json'), 'utf8'))
  for (const route of caps.routes) {
    for (const p of route.providers) {
      assert.ok(!DISSOLVED.includes(p.id), 'capabilities 路由不得再引用已溶解技能：' + p.id)
    }
  }
  const md = await fs.readFile(path.join(root, 'catalog/CAPABILITIES.md'), 'utf8')
  assert.ok(!DISSOLVED.some(id => md.includes('assets/' + id + '.toml')), 'CAPABILITIES.md 不得再链接已溶解技能')
})
