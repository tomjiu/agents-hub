// 镜像对仲裁补强轮守门测试（issue #4 第七轮深查 F10/F11/F13，2026-11-28）
// 红灯先行：实施前本文件断言失败。
// F10 browser 双子单向仲裁+厂商原名残留 / F11 computer-use 确认策略双份维护 / F13 performance 语言路由缺失。
// 依据 catalog/audit/mirror-arbitration-2026-11-28/summary.json。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { loadCatalog } from '../core/catalog.mjs'
import { tree } from '../core/files.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = async rel => fs.readFile(path.join(root, rel), 'utf8')
const fileSha = async p => crypto.createHash('sha256').update(await fs.readFile(p)).digest('hex')

const BU = 'skills/individual/engineering/browser-use/SKILL.md'
const BUE = 'skills/individual/engineering/browser-use-external/SKILL.md'
const CU = 'skills/individual/engineering/computer-use/SKILL.md'
const CUW = 'skills/individual/engineering/computer-use-windows/SKILL.md'
const PO = 'skills/individual/engineering/performance-optimization/SKILL.md'

// ---------- F10：browser 双子互指 ----------

test('F10: browser-use（内置侧）含 external 侧路由指引', async () => {
  const skill = await read(BU)
  assert.ok(skill.includes('browser-use-external'), '内置侧必须指明：操作用户本机 Chrome 时改用 browser-use-external（external_browser_* 工具）')
})

test('F10: browser-use-external 互指 repo 登记ID browser-use', async () => {
  const skill = await read(BUE)
  assert.ok(skill.includes('`browser-use`'), '用户改选内置浏览器时必须指回 repo 登记 ID `browser-use`')
})

test('F10: browser-use-external 不再使用厂商原名 TRAE-browseruse', async () => {
  const skill = await read(BUE)
  assert.ok(!skill.includes('TRAE-browseruse'), '正文引用必须用本仓登记 ID（厂商原名只在 catalog aliases/来源字段，先例 R1）')
})

// ---------- F11：computer-use 确认策略唯一源 ----------

test('F11: computer-use（通用版）含 Windows 宿主路由与唯一源声明', async () => {
  const skill = await read(CU)
  assert.ok(skill.includes('computer-use-windows'), '通用版必须指明 Windows 宿主管线见 computer-use-windows')
  assert.ok(skill.includes('single maintained source') || skill.includes('唯一维护源'), '必须声明本技能为确认策略唯一维护源')
})

test('F11: computer-use-windows 策略副本已收敛为指针', async () => {
  const skill = await read(CUW)
  assert.ok(skill.includes('computer-use'), '必须指向 computer-use 唯一源')
  assert.ok(skill.includes('唯一维护源') || skill.includes('single maintained source') || skill.includes('single source'), '必须声明策略唯一源在 computer-use')
  // 双份维护的整段复述必须移除：
  assert.ok(!skill.includes('## Computer Use Confirmation Modes'), '模式清单不得在 Windows 版复述（唯一源在 computer-use）')
  assert.ok(!skill.includes('## Computer Use Confirmation Hygiene'), 'hygiene 段不得复述')
  assert.ok(!skill.includes('## Types of Instruction'), '指令类型段不得复述')
})

// ---------- F13：performance 通用版语言路由 ----------

test('F13: performance-optimization When to Use 含三语言专属路由', async () => {
  const skill = await read(PO)
  assert.ok(skill.includes('go-performance'), 'Go 深度优化须路由 go-performance')
  assert.ok(skill.includes('rust-performance'), 'Rust 深度优化须路由 rust-performance')
  assert.ok(skill.includes('ts-performance'), 'TypeScript/前端深度优化须路由 ts-performance')
})

// ---------- 重钉：五技能目录基线 ----------

test('重钉: 五技能树哈希与 catalog 基线一致', async () => {
  const catalog = await loadCatalog(root)
  for (const id of ['browser-use', 'browser-use-external', 'computer-use', 'computer-use-windows', 'performance-optimization']) {
    const a = catalog.get(id)
    assert.ok(a, id + ' 登记存在')
    const t = await tree(path.join(root, a.path))
    assert.equal(t.sha256, a.version.sha256, id + ' version.sha256 必须重钉为当前目录树哈希（performance-optimization 兼修 F14 早期漂移）')
  }
})

// ---------- 重钉：capabilities digest ----------

test('重钉: 路线成员 reviewed digest 与正文一致', async () => {
  const caps = JSON.parse(await read('catalog/capabilities.json'))
  const expected = [
    ['browser-automation', 'browser-use', BU],
    ['device-automation', 'computer-use', CU],
    ['device-automation', 'computer-use-windows', CUW]
  ]
  for (const [routeId, provId, rel] of expected) {
    const route = caps.routes.find(r => r.id === routeId)
    assert.ok(route, routeId + ' 路线存在')
    const prov = route.providers.find(p => p.id === provId)
    assert.ok(prov, provId + ' 提供方存在')
    assert.equal(prov.reviewed_skill_sha256, await fileSha(path.join(root, rel)), provId + ' reviewed_skill_sha256 必须随正文重钉')
  }
})
