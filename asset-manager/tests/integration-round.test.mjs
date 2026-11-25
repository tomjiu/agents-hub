// 整合轮守门测试（issue #4，2026-11-25）：厂商集合退役、统一技能体系、重复名零容忍
// 红灯先行：整合前本文件断言失败；迁移完成后全绿。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadCatalog } from '../core/catalog.mjs'
import { renderCapabilityDirectory } from '../core/capabilities.mjs'
import { scanSkillText } from '../core/conflicts.mjs'
import { tree } from '../core/files.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('integration: no registered skill may live under skills/collections/vendors (vendor lane retired)', async () => {
  const catalog = await loadCatalog(root)
  const vendorRegistered = [...catalog.entries()].filter(([, a]) => a.kind === 'skills' && a.path.startsWith('skills/collections/vendors')).map(([id]) => id)
  assert.deepEqual(vendorRegistered, [], '厂商车道必须退役：登记技能不得再驻留 skills/collections/vendors/')
})

test('integration: archive holds exactly the six deduplicated vendor copies, original bytes preserved', async () => {
  const archive = path.join(root, 'skills/collections/archive')
  const expected = ['docx', 'pdf', 'pptx', 'xlsx', 'skill-creator', 'workbuddy-skill-creator']
  const actual = (await fs.readdir(archive)).sort()
  assert.deepEqual(actual.sort(), expected.sort())
  for (const name of expected) assert.ok(await fs.access(path.join(archive, name, 'SKILL.md')).then(() => true, () => false), name + '/SKILL.md must be preserved')
})

test('integration: no duplicate client skill names across the unified catalog', async () => {
  const catalog = await loadCatalog(root)
  const names = new Map()
  for (const [id, a] of catalog.entries()) {
    if (a.kind !== 'skills') continue
    const sm = await fs.readFile(path.join(a.path, 'SKILL.md'), 'utf8')
    const fm = sm.match(/^---\r?\n([\s\S]*?)\r?\n---/)
    const name = fm ? ((fm[1].match(/^name:\s*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '') : ''
    if (!names.has(name)) names.set(name, [])
    names.get(name).push(id)
  }
  const dup = [...names.entries()].filter(([n, ids]) => ids.length > 1)
  assert.deepEqual(dup, [], '统一体系内不得存在同名多提供方（重复组合并去重后）')
})

test('integration: every migrated skill name is client-safe lowercase slug', async () => {
  const catalog = await loadCatalog(root)
  const bad = []
  for (const [id, a] of catalog.entries()) {
    if (a.kind !== 'skills') continue
    const sm = await fs.readFile(path.join(a.path, 'SKILL.md'), 'utf8')
    const fm = sm.match(/^---\r?\n([\s\S]*?)\r?\n---/)
    if (!fm) continue
    const name = ((fm[1].match(/^name:\s*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '')
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) bad.push(id + ':' + name)
  }
  assert.deepEqual(bad, [], '全部技能 name 必须是 client-safe 小写 slug')
})

test('integration: migrated texts no longer mandate subagents or global loading (host rules respected)', async () => {
  const catalog = await loadCatalog(root)
  const offenders = []
  for (const [id, a] of catalog.entries()) {
    if (a.kind !== 'skills') continue
    const sm = await fs.readFile(path.join(a.path, 'SKILL.md'), 'utf8')
    const scan = scanSkillText(a.path + '/SKILL.md', sm)
    // 已知保留项：individual skill-creator/pptx（上游原文，受限/独立维护，处置走 alternative 不重写上游正文）
    if (scan.hits.some(h => h.code === 'global-instruction-override') && !['skill-creator', 'pptx'].includes(id)) offenders.push(id + ':global')
    if (scan.hits.filter(h => h.code === 'subagent-mandate-vs-host-prohibition').length > 0 && !['skill-creator', 'pptx'].includes(id)) offenders.push(id + ':subagent')
  }
  assert.deepEqual(offenders, [], '迁移技能不得再包含子代理强制/全局加载条款（上游原文保留项除外）')
})

test('integration: catalog baseline matches integrated tree (no fabricated hashes)', async () => {
  const catalog = await loadCatalog(root)
  const drifted = []
  for (const [id, a] of catalog.entries()) {
    if (a.kind !== 'skills' || !a.path.startsWith('skills/individual')) continue
    // 整合迁移的技能（integration 字段）基线必须等于当前树；历史 individual 允许 local_modified 警告
    if (!a.integration) continue
    const snap = await tree(path.join(root, a.path))
    if (a.version?.sha256 && a.version.sha256 !== snap.sha256) drifted.push(id)
  }
  assert.deepEqual(drifted, [], '整合登记哈希必须与真实树一致')
})

test('integration: capability directory stays in sync with rendered CAPABILITIES.md', async () => {
  const rendered = await renderCapabilityDirectory(root)
  const onDisk = await fs.readFile(path.join(root, 'catalog/CAPABILITIES.md'), 'utf8')
  assert.equal(onDisk, rendered)
})
