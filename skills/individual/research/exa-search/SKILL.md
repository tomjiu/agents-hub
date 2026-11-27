---
name: exa-search
description: AI-native/neural web search and similar-page finding via the Exa API. Use only when an EXA_API_KEY is available AND the task specifically needs Exa-style neural retrieval or similar-page discovery (research/code-oriented). The repo default primary for general search is search-core (keyless, build mcp.search-core first); this skill is a keyed niche lane, not the general entry.
---

# Exa Search

## Auth

Env: `EXA_API_KEY` (local user env + Codex shell_environment_policy).

Docs: https://docs.exa.ai  
Site: https://exa.ai

## Usage

HTTP:

```bash
# PowerShell example
$headers = @{ "x-api-key" = $env:EXA_API_KEY; "Content-Type" = "application/json" }
$body = @{ query = "your query"; numResults = 5; type = "auto" } | ConvertTo-Json
Invoke-RestMethod -Uri https://api.exa.ai/search -Method Post -Headers $headers -Body $body
```

## Provider order (repo-consistent, consolidation-sweep 2026-11-28)

1. search-core (repo default primary; keyless; build mcp.search-core first)
2. web-search-hikari when a Hikari token is available and Tavily-backed search/extract/crawl/research is wanted
3. keenable-cli as the keyless anonymous fallback lane (CLI search/fetch)
4. This Exa skill only when an EXA_API_KEY exists AND the task needs neural/similar-page retrieval

Do not hardcode keys in chat.