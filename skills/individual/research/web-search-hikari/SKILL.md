---
name: web-search-hikari
description: "Repo default primary for search is search-core (keyless); this skill is the Single entry for the Tavily Hikari pool: web search, extract, crawl, map, and research via MCP tools, HTTP, or the tvly-hikari CLI. Use when the agent needs Tavily-backed search/extraction/research and a Hikari token is available; the subcommand wrapper skills (tavily-hikari-cli/search/extract/research/best-practices) were dissolved into this skill (2026-11-27). Prefer this over inventing search APIs."
---

# Web Search (Tavily Hikari)

This is the **single entry** for the whole Tavily Hikari family. Former sibling skills
(`tavily-hikari-cli`, `tavily-hikari-search`, `tavily-hikari-extract`, `tavily-hikari-research`,
`tavily-hikari-best-practices`) were thin subcommand wrappers of the same `tvly-hikari` CLI and are
absorbed here; their unique guidance lives in the sections below.

## What it is

**Tavily Hikari is both MCP and HTTP/CLI**, not CLI-only:

| Mode | Endpoint / command |
|------|---------------------|
| MCP | `https://tavily.ivanli.cc/mcp` + Bearer `TAVILY_HIKARI_TOKEN` |
| HTTP | `https://tavily.ivanli.cc/api/tavily/...` |
| CLI | `tvly-hikari search\|extract\|crawl\|map\|research ... --json` |

Token form: `th-<id>-<secret>` (Hikari access token, **not** raw Tavily key).

## Local config

- Env: `TAVILY_HIKARI_TOKEN`
- Codex: `cp_servers.tavily_hikari]` remote MCP
- OpenCode: `mcp.tavily-hikari` remote

## Prefer order

1. Use **MCP tools** from `tavily_hikari` if available in the session.
2. Else shell: `tvly-hikari search "..." --json` (if installed).
3. Else HTTP POST to `/api/tavily/search` with Bearer token.

## Verify the wrapper first

Before any CLI workflow, confirm the wrapper is configured:

```bash
tvly-hikari doctor
```

## Pick the subcommand for the need

| Need | Command |
|---|---|
| Web search results | `tvly-hikari search "<query>" --json` |
| Content extraction from URLs | `tvly-hikari extract <url> --json` |
| Site crawl | `tvly-hikari crawl <url> --json` |
| Site map | `tvly-hikari map <url> --json` |
| Multi-step research | `tvly-hikari research "<question>" --json` |

Shape the input first: focused query with freshness/domain/result-count constraints (search);
specific non-private URL list (extract); research question with scope, date, geography, and source
constraints (research).

## Save and reuse output

Prefer `--json` for machine-readable output and pass official `tvly` flags such as `-o` or
`--output-dir` when the task needs saved artifacts:

```bash
tvly-hikari search "Tavily CLI environment variables" --json -o tavily-search.json
tvly-hikari extract https://example.com/article --json -o tavily-extract.json
```

## Async research follow-up

If the official CLI returns an async request id, inspect or wait for the result through the
official follow-up commands exposed by the wrapper:

```bash
tvly-hikari research status <request-id> --json
tvly-hikari research poll <request-id> --json -o tavily-research.json
```

Hikari token quota applies to research calls; Hikari audit logs retain the downstream token context
while upstream keys remain private.

## Wrapper contract (how tvly-hikari talks to the pool)

- `tvly-hikari` injects `TAVILY_API_BASE_URL=<baseUrl>/api/tavily`.
- `tvly-hikari` injects `TAVILY_API_KEY=<Hikari token>`.
- The Hikari token is not an official Tavily API key.
- Hikari performs quota checks, audit logging, and upstream key-pool routing.

## Rules

- Use `tvly-hikari ... --json` for agent-readable output.
- Use Hikari tokens beginning with `th-`; never paste official Tavily API keys into downstream
  agents or user machines.
- Configure Hikari once:

  ```bash
  tvly-hikari configure --base-url https://<your-hikari-host> --token th-<id>-<secret>
  ```

- Treat `/mcp` and `/api/tavily/*` as different integration surfaces:
  - MCP clients use `https://<your-hikari-host>/mcp` with bearer auth.
  - CLI and HTTP-style clients use `https://<your-hikari-host>/api/tavily`.
- Keep searches narrow, save large outputs with `-o` or `--output-dir`, and cite source URLs when
  answering factual questions.
- Use extracted text as supporting evidence, keeping quotes brief and source-specific.
- Do not test against Tavily production upstream unless the operator explicitly approves it; use
  local or sandbox Hikari endpoints for smoke tests.

## Do not

- Put official Tavily keys into clients; always use Hikari token.
- Use browser MCP for simple web search when Hikari works.

## Quick smoke

```bash
tvly-hikari doctor
tvly-hikari search "Tavily Hikari smoke test" --json
```
