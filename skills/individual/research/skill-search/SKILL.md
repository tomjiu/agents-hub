---
name: skill-search
description: 本仓唯一技能检索与来源索引入口（2026-11-28 吸收原 source-index）：按关键词搜索登记的技能/MCP/插件资产，输出稳定ID、维护路径、审核状态；并指引 catalog/assets、catalog/sources.toml、locks、updates、experts 组合的来源索引查询。新代理找工具、查索引、选技能时先查本地，不下载或启用未知资产。
---

# 本地技能搜索与来源索引

> **Family merge note (2026-11-28):** the former sibling `source-index`（来源索引导览：
> catalog 结构与上游出处查询）is absorbed into this single entry. This is now the only
> inventory-search / source-index skill — no sibling competes for the same triggers.

以agents-hub仓库根为工作目录，先运行只读检索：

~~~sh
node asset-manager/cli.mjs search-assets "索引" --kind skills --limit 5
node asset-manager/cli.mjs search-assets "memory-net" --kind plugins
node asset-manager/cli.mjs search-assets "search-core" --kind mcp
node asset-manager/cli.mjs skills-status
~~~

search-assets搜索有效Skill的name/description、稳定ID、维护路径和登记discovery.aliases，精确ID优先，中文长词按二字片段匹配。返回usability/blockers/requirements/next_step，内容可读不等于已启用；不做语义保证。输出total_matches和前N个候选，不把截断当无结果。选择1–3个候选后执行inspect <id>，阅读catalog/assets/<id>.toml及对应SKILL.md；插件不是Skill，MCP也不是宿主已加载工具。

候选先执行node asset-manager/cli.mjs preflight <id,id> --client dsh，或preflight --expert research；BLOCKED不可部署，CONDITIONAL按requirements核对。audit-usability列出全仓障碍与当前资产计数（以实际输出为准）；默认不把全部登记资产一次加载。预检会检查重名/声明依赖与互斥、MCP/宿主/许可限制，但不能自动裁决所有自然语言指令。

## 来源索引（吸收自原 source-index）

以 agents-hub 仓库根为锚点，不使用固定盘符。先读取 skills/asset-management/SKILL.md 的流程。

1. 先运行 node asset-manager/cli.mjs search-assets "关键词" --kind skills --limit 5，本地不足再list；skills-status检查登记、语法和客户端名称限制（检索操作说明见上文）。
2. 读取 catalog/assets/<id>.toml 和 catalog/sources.toml。版本锁在 catalog/locks/，检查策略在 catalog/updates/；存在、启用、客户端加载不是同一状态。
3. 已登记的本地素材优先。外部旧镜像路径只保留在 catalog/audit/legacy/ 中，不作为新环境前置条件。
4. 专业组合读取 experts/<name>.toml；同名 Skill 的不同提供方要显式选择，不全部装入一个客户端视图。
5. 缺少能力时从已登记官方来源找候选，验证 URL、许可、版本及结构；未经审核只下载或暂存，不自动启用。

输出 1–3 个候选：稳定 ID、维护路径、来源、版本、适用理由、未验证事项。不臆造来源或声称已安装。

## 下游分工

缺失能力审核走repository-skills，版本与部署走asset-management。web搜索走mcp.search-core，记忆是memory-net插件，不能把它们都当技能文件复制。

禁止仅凭名字判断已安装。declared_restriction表示不可部署；厂商runtime_review_required需审核，不用--reviewed-vendor当法务授权。相同name可能对应不同提供方ID，明确选一个，不混装。

skills-status检查全部canonical SKILL.md的登记、frontmatter、丢失文件和重名；未登记或语法坏的文件先修复，不让它们隐藏在库存中。缺少本地能力时转repository-skills，先提供候选来源及许可/运行时审查，绝不盲目下载执行。
