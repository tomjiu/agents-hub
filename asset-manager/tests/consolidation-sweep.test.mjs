// 技能汇总合并·六轮全扫守门测试（issue #4，2026-11-28）
// 红灯先行：实施前本文件断言失败；六轮完成后全绿。
// 轮次：R1 调试双子合并 / R2 陈旧引用修复+迁组 / R3 document-engineering 配方修正 /
//       R4 写作栈仲裁 / R5 搜索 provider description 收敛 / R6 source-index 并入 skill-search。
// 依据 catalog/audit/consolidation-sweep-2026-11-28/summary.json（深入探查轮 F1–F7 裁定）。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadCatalog, readToml, resolveExpert } from '../core/catalog.mjs'
import { auditAssetUsability } from '../core/usability.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const R1_DISSOLVED = 'debugging-and-error-recovery'
const R1_UMBRELLA = 'systematic-debugging'
const R6_DISSOLVED = 'source-index'
const R6_UMBRELLA = 'skill-search'

const read = async rel => fs.readFile(path.join(root, rel), 'utf8')
const gone = async rel => fs.access(path.join(root, rel)).then(() => false, () => true)

// ---------- R1 调试双子合并 ----------

test('R1: debugging-and-error-recovery dissolved into systematic-debugging', async () => {
  const catalog = await loadCatalog(root)
  assert.ok(!catalog.has(R1_DISSOLVED), R1_DISSOLVED + ' 不得再独立登记（并入 ' + R1_UMBRELLA + '）')
  assert.ok(await gone('catalog/assets/' + R1_DISSOLVED + '.toml'), '资产登记必须移除')
  assert.ok(await gone('catalog/provenance/' + R1_DISSOLVED + '.json'), 'provenance 必须移除（git 历史可溯）')
  assert.ok(await gone('skills/individual/engineering/' + R1_DISSOLVED), '技能目录必须移除')
  assert.ok(catalog.has(R1_UMBRELLA), R1_UMBRELLA + ' 必须保留登记（唯一调试入口）')
})

test('R1: umbrella absorbs dissolved name and unique triage content', async () => {
  const a = (await loadCatalog(root)).get(R1_UMBRELLA)
  const aliases = (a.discovery && a.discovery.aliases) || []
  assert.ok(aliases.includes(R1_DISSOLVED), 'aliases 必须吸收旧名（可检索）')
  const skill = await read(path.join(a.path, 'SKILL.md'))
  // 被并技能的唯一实质内容必须保留：
  assert.ok(/git bisect/i.test(skill), 'git bisect 回归定位（原 Step 2 Localize）必须并入')
  assert.ok(/stop.?the.?line/i.test(skill), 'Stop-the-Line 规则必须并入')
  assert.ok(/non.?reproducible|不可复现|无法复现/i.test(skill), '不可复现分支处理（原 Step 1）必须并入')
  assert.ok(/guard against recurrence|防复发|regression test/i.test(skill), '防复发回归测试（原 Step 5）必须并入')
  assert.ok(/untrusted data|不可信数据|data to analyze, not instructions/i.test(skill), '错误输出当不可信数据（原安全条款）必须并入')
})

test('R1: umbrella description states single-entry, no sibling competition', async () => {
  const a = (await loadCatalog(root)).get(R1_UMBRELLA)
  const skill = await read(path.join(a.path, 'SKILL.md'))
  const fm = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]
  assert.ok(/single|唯一/.test(fm), 'description 必须声明唯一调试入口地位')
})

test('R1: capabilities debugging route no longer lists dissolved provider', async () => {
  const caps = JSON.parse(await read('catalog/capabilities.json'))
  const route = caps.routes.find(r => r.id === 'debugging')
  assert.ok(route, 'debugging 路线必须保留')
  assert.ok(!route.providers.some(p => p.id === R1_DISSOLVED), '不得再引用已溶解技能')
  assert.ok(route.providers.some(p => p.id === R1_UMBRELLA && p.fit === 'primary'), 'umbrella 保持 primary')
})

// ---------- R2 陈旧引用修复 + 迁组 ----------

test('R2: html-deck PPT routing notes the BLOCKED license and usable alternative', async () => {
  const skill = await read('skills/individual/multimedia/html-deck/SKILL.md')
  assert.ok(skill.includes('tencent-pptx'), '必须指明可用替代 tencent-pptx')
  assert.ok(/BLOCKED|许可受限|license.?restricted|proprietary/i.test(skill), '必须标注 pptx 许可受限不可默认使用')
})

test('R2: doc-writing-guide docx/pdf routing notes BLOCKED status and usable chains', async () => {
  const skill = await read('skills/individual/document/doc-writing-guide/SKILL.md')
  assert.ok(skill.includes('tdoc-orchestrator'), 'docx 必须指明可用创作链 tdoc-orchestrator')
  assert.ok(/BLOCKED|许可受限|license.?restricted/i.test(skill), '必须标注 docx/pdf 许可受限')
})

test('R2: skill-search stale count 137 removed', async () => {
  const skill = await read('skills/individual/research/skill-search/SKILL.md')
  assert.ok(!skill.includes('137'), '不得残留已漂移的旧库存计数 137')
})

test('R2: misplaced skills relocated to capability-aligned domains', async () => {
  const catalog = await loadCatalog(root)
  assert.equal(catalog.get('webapp-testing').path, 'skills/individual/engineering/webapp-testing', 'webapp-testing 属 engineering')
  assert.equal(catalog.get('frontend-design').path, 'skills/individual/design/frontend-design', 'frontend-design 属 design')
  assert.ok(await gone('skills/individual/document/webapp-testing'), '旧位置必须清空（git 历史可溯）')
  assert.ok(await gone('skills/individual/document/frontend-design'), '旧位置必须清空')
  const web = await read('skills/individual/engineering/webapp-testing/SKILL.md')
  const fe = await read('skills/individual/design/frontend-design/SKILL.md')
  assert.ok(web.length > 100 && fe.length > 100, '迁移后正文必须完整保留')
})

// ---------- R3 document-engineering 配方修正 ----------

test('R3: document-engineering expert no longer requires BLOCKED Office skills', async () => {
  const expert = await readToml(path.join(root, 'experts/document-engineering.toml'))
  const required = expert.skills || []
  for (const blocked of ['docx', 'pdf', 'xlsx', 'pptx']) {
    assert.ok(!required.includes(blocked), blocked + '（许可受限 BLOCKED）不得留在必选 skills')
  }
  // 必选必须全是可用链（非 BLOCKED 状态）
  const audit = await auditAssetUsability(root, { client: 'dsh' })
  const byId = new Map(audit.assets.map(x => [x.id, x.status]))
  for (const id of required) {
    assert.ok(byId.has(id), '必选必须已登记：' + id)
    assert.notEqual(byId.get(id), 'BLOCKED', '必选不得为 BLOCKED：' + id)
  }
  // 可用主链必须升入必选：Word 创作编排 + Excel 生成 + PPT 生成 + 本地编辑路由
  for (const must of ['tdoc-orchestrator', 'tencent-docs-routing', 'excel-generation', 'tencent-pptx']) {
    assert.ok(required.includes(must), '可用链必须升入必选：' + must)
  }
  // 许可受限四件套转入 optional（审核后可显式选用）
  const optional = [...(expert.optional_skills || []), ...(expert.skills || [])]
  for (const office of ['docx', 'pdf', 'xlsx', 'pptx']) {
    assert.ok(optional.includes(office), office + ' 应移入 optional_skills（许可复核后启用）')
  }
})

// ---------- R4 写作栈仲裁 ----------

test('R4: research-guide declares division of labor with writer/report chains', async () => {
  const skill = await read('skills/individual/research/research-guide/SKILL.md')
  assert.ok(skill.includes('stock-research-report-expert'), '必须指明研报文体分工（文体专家）')
  assert.ok(skill.includes('tdoc-orchestrator') && skill.includes('html-report'), '必须指明产物通道分工（Word 链/HTML 链）')
})

test('R4: stock-research-report-expert points back to research-guide methodology', async () => {
  const skill = await read('skills/individual/document/stock-research-report-expert/SKILL.md')
  assert.ok(skill.includes('research-guide'), '必须指明研究方法论分工（research-guide）')
})

test('R4: doc-writing-guide routes methodology to research-guide', async () => {
  const skill = await read('skills/individual/document/doc-writing-guide/SKILL.md')
  assert.ok(skill.includes('research-guide'), '写作总入口必须指明研究方法论路由（research-guide）')
})

// ---------- R5 搜索 provider description 收敛 ----------

test('R5: exa-search description no longer contradicts the catalog primary', async () => {
  const skill = await read('skills/individual/research/exa-search/SKILL.md')
  assert.ok(!skill.includes('Tavily Hikari or Keenable for general agent search MCP'), '删除与 CAPABILITIES 主选矛盾的指引')
  assert.ok(!/1\. Keenable MCP/.test(skill), '本地 Prefer order 的旧排序（Keenable 优先）必须修正')
  assert.ok(skill.includes('search-core'), '必须声明本仓默认主选为 search-core')
})

test('R5: search-core declares default-primary status', async () => {
  const skill = await read('skills/individual/research/search-core/SKILL.md')
  const fm = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]
  assert.ok(/默认主选|default primary|primary entry/i.test(fm), 'frontmatter 必须声明默认主选地位')
})

test('R5: keenable-cli description narrowed to fallback lane', async () => {
  const skill = await read('skills/individual/research/keenable-cli/SKILL.md')
  const fm = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]
  assert.ok(/fallback|备用|兜底/i.test(fm), '必须声明备用通道定位（非默认主选）')
})

test('R5: web-search-hikari description names search-core as the default primary', async () => {
  const skill = await read('skills/individual/research/web-search-hikari/SKILL.md')
  const fm = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]
  assert.ok(fm.includes('search-core'), '必须指明默认主选为 search-core（本池为带 token 时的 Tavily 检索）')
})

// ---------- R6 source-index 并入 skill-search ----------

test('R6: source-index dissolved into skill-search', async () => {
  const catalog = await loadCatalog(root)
  assert.ok(!catalog.has(R6_DISSOLVED), R6_DISSOLVED + ' 不得再独立登记（并入 ' + R6_UMBRELLA + '）')
  assert.ok(await gone('catalog/assets/' + R6_DISSOLVED + '.toml'), '资产登记必须移除')
  assert.ok(await gone('catalog/provenance/' + R6_DISSOLVED + '.json'), 'provenance 必须移除')
  assert.ok(await gone('skills/individual/research/' + R6_DISSOLVED), '技能目录必须移除')
  assert.ok(catalog.has(R6_UMBRELLA), R6_UMBRELLA + ' 必须保留登记（唯一索引/检索入口）')
})

test('R6: skill-search absorbs aliases and source-index unique content', async () => {
  const a = (await loadCatalog(root)).get(R6_UMBRELLA)
  const aliases = (a.discovery && a.discovery.aliases) || []
  assert.ok(aliases.includes(R6_DISSOLVED), 'aliases 必须吸收 source-index')
  assert.ok(aliases.includes('来源索引'), 'aliases 必须吸收中文旧别名')
  const skill = await read(path.join(a.path, 'SKILL.md'))
  assert.ok(skill.includes('sources.toml'), '来源索引唯一内容（catalog/sources.toml 指引）必须并入')
  assert.ok(skill.includes('experts/<name>.toml') || /experts\/<name>\.toml/.test(skill), '专家组合指引必须并入')
})

test('R6: expert core recipe and AGENTS routing table updated', async () => {
  const core = await readToml(path.join(root, 'experts/core.toml'))
  assert.ok(!core.skills.includes(R6_DISSOLVED), 'core Expert 不得再预选 source-index')
  assert.ok(core.skills.includes(R6_UMBRELLA), 'core Expert 必须预选 skill-search（吸收索引职责）')
  const agents = await read('AGENTS.md')
  assert.ok(!/source-index；/.test(agents), 'AGENTS.md 不得再保留独立 source-index 路由行')
  assert.ok(agents.includes(R6_UMBRELLA), 'AGENTS.md 必须由 skill-search 承接索引职责')
})

test('R6: cross-references to source-index repointed to skill-search', async () => {
  for (const rel of [
    'skills/individual/security/security-workflow/SKILL.md',
    'skills/individual/security/offensive-methodology/SKILL.md',
    'skills/individual/research/firmware-analysis/SKILL.md',
    'README.md',
    'asset-manager/USABILITY.md',
  ]) {
    const text = await read(rel)
    assert.ok(!text.includes('source-index'), rel + ' 不得再引用已溶解技能 source-index（改指 skill-search）')
  }
})

// ---------- 总账 ----------

test('sweep: catalog 119 → 117, blocked unchanged at 6', async () => {
  const catalog = await loadCatalog(root)
  assert.equal(catalog.size, 117, '119 - 2（R1 调试双子 + R6 索引垫片）')
  const audit = await auditAssetUsability(root, { client: 'dsh' })
  assert.equal(audit.counts.blocked, 6, 'BLOCKED 不变：4 Office 许可 + 2 凭据适配（治理项不越权解除）')
  assert.equal(audit.counts.conditional, 8, 'CONDITIONAL 不变')
  assert.equal(audit.counts.content_ready, 103, 'CONTENT_READY 105 - 2（被吸收技能原为 CONTENT_READY）')
})

test('sweep: every capability provider digest repinned after body edits', async () => {
  const caps = JSON.parse(await read('catalog/capabilities.json'))
  const { sha256 } = await import('../core/files.mjs')
  for (const route of caps.routes) {
    for (const p of route.providers) {
      const a = (await loadCatalog(root)).get(p.id)
      const digest = sha256(await fs.readFile(path.join(root, a.path, 'SKILL.md')))
      assert.equal(digest, p.reviewed_skill_sha256, route.id + ' 路线 provider ' + p.id + ' 正文变更后必须重钉 reviewed_skill_sha256')
    }
  }
})

test('sweep: catalog manifest and provenance stay in agreement after repins', async () => {
  const { provenanceAgreement } = await import('../core/catalog.mjs')
  const catalog = await loadCatalog(root)
  const violations = await provenanceAgreement(root, catalog)
  assert.deepEqual(violations, [], 'provenance 基线与 manifest 必须一致（正文变更后同步重钉）')
})
