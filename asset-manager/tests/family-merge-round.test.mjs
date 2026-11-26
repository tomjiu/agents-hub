// 家族合并轮守门测试（issue #4，2026-11-26）：tencent-docx 插件壳溶解、编排家族整合
// 红灯先行：合并前本文件断言失败；合并完成后全绿。
// 背景：PR #29 把 workbuddy 超级插件（tencent-docx 壳：8 skills + 3 agents + hooks + engines）
// 拆为独立技能时，插件壳目录残留为"空壳技能"，共享资源（agents/、scripts/wb/local/）留在壳内，
// <plugin_root> 引用全部断链。本轮把入口壳 + 编排大脑 + 短篇分支合并为单一技能 tdoc-orchestrator。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadCatalog } from '../core/catalog.mjs'
import { auditSkillResources } from '../core/resources.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

test('family-merge: husk entry and short-form branch are dissolved into tdoc-orchestrator', async () => {
  const catalog = await loadCatalog(root)
  assert.ok(catalog.has('tdoc-orchestrator'), 'tdoc-orchestrator 必须保留登记')
  assert.ok(!catalog.has('tencent-docx'), '插件壳 tencent-docx 不得再作为独立技能登记（入口规则并入编排器）')
  assert.ok(!catalog.has('brief-compose'), 'brief-compose 不得再作为独立技能登记（并入编排器 references/）')
  const tdoc = catalog.get('tdoc-orchestrator')
  const aliases = (tdoc.discovery && tdoc.discovery.aliases) || []
  for (const absorbed of ['tencent-docx', 'brief-compose']) {
    assert.ok(aliases.includes(absorbed), `tdoc-orchestrator aliases 必须吸收 ${absorbed}`)
  }
})

test('family-merge: merged skill owns the pipeline resources (agents/engines/scripts/branch)', async () => {
  const base = path.join(root, 'skills/individual/document/tdoc-orchestrator')
  for (const rel of [
    'agents/doc-writer.md',
    'agents/doc-formatter.md',
    'agents/doc-converter.md',
    'core/engines/critic-generator/engine.md',
    'core/engines/deep-research/engine.md',
    'scripts/resolve_output_docx_path.py',
    'references/brief-compose.md',
  ]) {
    await fs.access(path.join(base, rel))
  }
  const branch = await fs.readFile(path.join(base, 'references/brief-compose.md'), 'utf8')
  assert.ok(branch.includes('篇幅判据') && branch.includes('present_files'), 'brief-compose 正文必须完整保留（内容连续性）')
  // 空白文档例外路由（原 tencent-docx 入口规则）必须保留
  const skill = await fs.readFile(path.join(base, 'SKILL.md'), 'utf8')
  assert.ok(skill.includes('tencent-local-office-edit') && skill.includes('空白'), '入口的空白文档例外规则必须并入编排器')
})

test('family-merge: no <plugin_root> placeholders remain in the unified tree', async () => {
  const offenders = []
  const walk = async dir => {
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) await walk(p)
      else if (e.name.endsWith('.md')) {
        const text = await fs.readFile(p, 'utf8')
        if (text.includes('<plugin_root>')) offenders.push(path.relative(root, p))
      }
    }
  }
  await walk(path.join(root, 'skills/individual'))
  assert.deepEqual(offenders, [], '统一布局下 <plugin_root> 无从解析，必须全部替换为仓库根锚定路径')
})

test('family-merge: previously broken cross-skill references now resolve (audit-resources)', async () => {
  const report = await auditSkillResources(root)
  const repaired = ['tdoc-orchestrator', 'html-to-docx', 'legal-contract-expert', 'stock-research-report-expert', 'expert-manager']
  const missing = []
  for (const asset of report.assets) {
    if (!repaired.includes(asset.id)) continue
    for (const ref of asset.references) if (ref.status === 'MISSING') missing.push(asset.id + ':' + ref.target)
  }
  assert.deepEqual(missing, [], '合并修复后的技能不得残留 MISSING 引用')
  // html-report 的 assets/charts.js 属报告产物契约路径（非打包资源），保留 MISSING 信号 + 人工裁定记录
  const htmlReport = report.assets.find(a => a.id === 'html-report')
  const hrMissing = htmlReport.references.filter(r => r.status === 'MISSING').map(r => r.target).sort()
  assert.deepEqual(hrMissing, ['assets/chart-revenue.js', 'assets/charts.js'], 'html-report 仅剩两处产物契约路径（已裁定非依赖）')
})

test('family-merge: experts no longer reference the dissolved skills', async () => {
  const toml = await fs.readFile(path.join(root, 'experts/document-engineering.toml'), 'utf8')
  assert.ok(!toml.includes('brief-compose') && !toml.includes('"tencent-docx"'), 'expert 配方不得引用已溶解技能')
  assert.ok(toml.includes('tdoc-orchestrator'), 'document-engineering 保留编排器引用')
})
