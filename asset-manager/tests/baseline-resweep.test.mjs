// 基线重钉清扫轮守门测试（issue #4 第七轮深查 F14 余项，2026-11-28）
// 红灯先行：实施前 12 项技能树哈希断言全红（早期目录建立提交后的内容漂移、version.sha256 从未重钉）。
// 3 项构建产物（mcp.firefox-devtools/mcp.search-core/memory-net）为环境噪声：基线钉在干净检出态，
// 本地构建产生 node_modules 使树哈希偏离——如实保留为已知噪声，不越权重钉（先例 fresh-checkout-verification）。
// 依据 catalog/audit/baseline-resweep-2026-11-28/summary.json。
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

const R9_SKILLS = [
  'asset-management', 'dfir-workflow', 'executing-plans', 'go-performance',
  'repository-skills', 'requesting-code-review', 'rust-performance',
  'security-and-hardening', 'security-ownership-map', 'skill-creator',
  'using-superpowers', 'writing-plans'
]
const BUILD_NOISE = new Set(['mcp.firefox-devtools', 'mcp.search-core', 'memory-net'])

test('R9: 12 项技能目录树哈希与 catalog 基线一致（F14 技能层清零）', async () => {
  const catalog = await loadCatalog(root)
  for (const id of R9_SKILLS) {
    const a = catalog.get(id)
    assert.ok(a, id + ' 登记存在')
    const t = await tree(path.join(root, a.path))
    assert.equal(t.sha256, a.version.sha256, id + ' version.sha256 必须重钉为当前目录树哈希（早期漂移）')
  }
})

test('R9: 路线成员 reviewed digest 与正文一致（长期守门，12 项中在路线者）', async () => {
  const caps = JSON.parse(await read('catalog/capabilities.json'))
  const catalog = await loadCatalog(root)
  const ids = new Set(R9_SKILLS)
  let checked = 0
  for (const r of caps.routes) {
    for (const p of r.providers) {
      if (ids.has(p.id) && p.reviewed_skill_sha256) {
        const a = catalog.get(p.id)
        const actual = await fileSha(path.join(root, a.path, 'SKILL.md'))
        assert.equal(p.reviewed_skill_sha256, actual, r.id + '/' + p.id + ' reviewed_skill_sha256 不一致')
        checked++
      }
    }
  }
  assert.ok(checked >= 6, '预期 12 项中至少 6 项在路线中（实测 ' + checked + '，若为 0 说明守门失效）')
})

test('R9: validate 漂移收敛——技能层清零，构建产物 3 项为如实保留的环境噪声', async () => {
  const catalog = await loadCatalog(root)
  const drifted = []
  for (const a of catalog.values()) {
    try {
      const t = await tree(path.join(root, a.path))
      if (t.sha256 !== a.version.sha256) drifted.push(a.id)
    } catch (e) { /* 路径不可访问按漂移处理 */ drifted.push(a.id) }
  }
  const skillDrift = drifted.filter(id => !BUILD_NOISE.has(id))
  assert.equal(skillDrift.length, 0, '技能层漂移必须清零，剩余：' + skillDrift.join(','))
  const unknownNoise = drifted.filter(id => !BUILD_NOISE.has(id))
  assert.equal(unknownNoise.length, 0, '漂移只允许是已留档的 3 项构建产物噪声')
})
