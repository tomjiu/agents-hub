// 残留与漂移修复轮守门测试（issue #4 第七轮深查 F8/F9/F12，2026-11-28）
// 红灯先行：实施前本文件断言失败（F8 残留引用/F9 计数漂移/F12 文档漂移/两技能基线漂移）。
// 依据 catalog/audit/remnant-sweep-2026-11-28/summary.json。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { loadCatalog } from '../core/catalog.mjs'
import { tree } from '../core/files.mjs'
import { inspectSkillDirectory } from '../core/discovery.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = async rel => fs.readFile(path.join(root, rel), 'utf8')
const fileSha = async p => crypto.createHash('sha256').update(await fs.readFile(p)).digest('hex')
const exists = async rel => fs.access(path.join(root, rel)).then(() => true, () => false)

// ---------- F8：source-index 残留引用重指单入口 ----------

test('F8: reverse-engineering-workflow 不再引用已溶解的 source-index', async () => {
  const skill = await read('skills/individual/research/reverse-engineering-workflow/SKILL.md')
  assert.ok(!skill.includes('source-index'), '工作流步骤不得再指已溶解的 source-index（R6 并入 skill-search）')
  assert.ok(skill.includes('skill-search'), '必须重指唯一检索/来源索引入口 skill-search')
})

test('F8: godot-dev 不再引用已溶解的 source-index', async () => {
  const skill = await read('skills/individual/engineering/godot-dev/SKILL.md')
  assert.ok(!skill.includes('source-index'), 'Related 区不得再指已溶解的 source-index')
  assert.ok(skill.includes('skill-search'), '必须重指唯一检索/来源索引入口 skill-search')
})

test('F8: skills/README.md 双入口旧表述已收敛为 skill-search 单入口', async () => {
  const doc = await read('skills/README.md')
  assert.ok(!doc.includes('source-index查来源索引，skill-search查本地技能'), '双入口分列表述必须移除（来源索引同入口）')
  assert.ok(doc.includes('吸收原 source-index'), '必须保留吸收声明（合并史可溯）')
})

// ---------- F9：README.md 计数漂移 ----------

test('F9: README.md 137 旧计数漂移已修复', async () => {
  const doc = await read('README.md')
  assert.ok(!doc.includes('137项'), '137 为 PR #35 合并前旧计数，必须移除（不写死新计数防再漂移）')
})

// ---------- F12：skills/README.md 整体漂移 ----------

test('F12: skills/README.md 计数与实际登记一致（自同步守门）', async () => {
  // 与 CLI skills-status 同源清点（嵌套 SKILL.md 计为宿主技能资源）
  const inventory = await inspectSkillDirectory(root)
  const individual = inventory.by_scope.individual
  const total = inventory.total
  const doc = await read('skills/README.md')
  assert.ok(doc.includes(`当前${total}个canonical Skill已登记`), `计数必须与 skills-status 一致：当前${total}个（实测 total=${total}）`)
  assert.ok(doc.includes(`individual ${individual}、asset-management 1`), `分组计数必须一致：individual ${individual}（实测=${individual}）`)
  assert.ok(!doc.includes('123个'), '123 为整合轮前旧计数')
  assert.ok(!doc.includes('厂商71'), '厂商车道已退役，71 为旧计数')
})

test('F12: skills/README.md 厂商残留表述已随车道退役清理', async () => {
  const doc = await read('skills/README.md')
  assert.ok(!doc.includes('10个原厂商name'), '原厂商 name 统计已失效（厂商车道退役）')
  assert.ok(!doc.includes('有同名提供方'), '同名提供方陈述失效（当前登记无同名 client name 对）')
  assert.ok(!doc.includes('trae.docx'), 'trae.docx 资产不存在，例子失效')
})

// ---------- F12：AGENTS.md 失效例子 ----------

test('F12: AGENTS.md 同名例子不再指向不存在的 trae.docx', async () => {
  const doc = await read('AGENTS.md')
  assert.ok(!doc.includes('trae.docx'), 'catalog/assets 无 trae.docx 登记，例子失效')
  assert.ok(doc.includes('当前登记无同名对'), '必须如实声明当前登记无同名对')
})

// ---------- 重钉：两技能目录基线 ----------

test('重钉: reverse-engineering-workflow 树哈希与 catalog 基线一致', async () => {
  const a = (await loadCatalog(root)).get('reverse-engineering-workflow')
  assert.ok(a, '登记存在')
  const t = await tree(path.join(root, a.path))
  assert.equal(t.sha256, a.version.sha256, 'version.sha256 必须重钉为当前目录树哈希（早期漂移一并修复）')
})

test('重钉: godot-dev 树哈希与 catalog 基线一致', async () => {
  const a = (await loadCatalog(root)).get('godot-dev')
  assert.ok(a, '登记存在')
  const t = await tree(path.join(root, a.path))
  assert.equal(t.sha256, a.version.sha256, 'version.sha256 必须重钉为当前目录树哈希（早期漂移一并修复）')
})

test('重钉: reverse-analysis 路线 reviewed digest 与正文一致', async () => {
  const caps = JSON.parse(await read('catalog/capabilities.json'))
  const route = caps.routes.find(r => r.id === 'reverse-analysis')
  assert.ok(route, '路线存在')
  const prov = route.providers.find(p => p.id === 'reverse-engineering-workflow')
  assert.ok(prov, '提供方存在')
  const actual = await fileSha(path.join(root, 'skills/individual/research/reverse-engineering-workflow/SKILL.md'))
  assert.equal(prov.reviewed_skill_sha256, actual, 'capabilities.json reviewed_skill_sha256 必须随正文重钉')
})
