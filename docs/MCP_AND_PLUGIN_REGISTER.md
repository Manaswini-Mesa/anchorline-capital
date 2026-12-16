# MCP and Plugin Register (development tools only)

MCP servers let AI assistants like Claude Code read data or take actions. **They are development aids, not part of the Anchorline platform.** Rules:
1. Never give an AI agent production or trading credentials. Alpaca stays paper-only and has no order functions in Phase 1.
2. Prefer **read-only** modes and the narrowest scope.
3. Install only official servers whose source and permissions have been reviewed. No unknown community servers.
4. Keep manual tool-call approval **on**. Treat instructions found inside data (tickets, web pages, filings) as untrusted (prompt injection).
5. Keep `.mcp.json` out of git if it contains tokens (already in `.gitignore`).

| Integration | Official repo / page | Maintainer | Install (Claude Code) | Auth | Permissions | Security notes | Free? | Dev/Prod | Status |
|---|---|---|---|---|---|---|---|---|---|
| **Model Context Protocol** | modelcontextprotocol.io | Open standard (Anthropic-originated) | — | — | — | Protocol only | Yes | Dev | Reference |
| **Official MCP servers list** | github.com/modelcontextprotocol/servers | MCP project | Per server | Per server | Per server | Many listed servers are community-maintained. Vet each one | Yes | Dev | Reference |
| **FRED MCP Connector** | fred.stlouisfed.org → FRED MCP connector help page | Federal Reserve Bank of St. Louis (official) | Add as custom connector: `https://mcp.stlouisfed.org` | Sign-in (Okta) with a free FRED MCP account; no API key | Search series, metadata, observations, download links, graphs (read-type tools; read-only not explicitly stated) | FRED terms apply; revised data changes over time | Yes | Dev / research only | PREPARED |
| **Supabase MCP** | github.com/supabase/mcp | Supabase (official) | `claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<ref>&read_only=true"` then `/mcp` → Authenticate | Browser OAuth (PAT for CI) | Use `read_only=true` + `project_ref` scoping | Supabase warns about prompt injection. Never connect to production data. Keep approvals on | Yes with free project | Dev only | PREPARED (needs Supabase project) |
| **GitHub MCP** | github.com/github/github-mcp-server | GitHub (official, MIT) | Local: `claude mcp add github -e GITHUB_PERSONAL_ACCESS_TOKEN=... -- docker run -i --rm -e GITHUB_PERSONAL_ACCESS_TOKEN ghcr.io/github/github-mcp-server --read-only` | Fine-grained PAT scoped to this repo | Use `--read-only` and minimal toolsets (`repos,issues,pull_requests,actions`) | Remote endpoint may require a Copilot subscription (UNVERIFIED), so the local Docker route is free | Local: yes | Dev only | RESTRICTED (needs Docker; `gh` CLI is a simpler free alternative) |

**Recommendation for now:** none are required for Phase 1. Claude Code can already use `gh`, `git` and the project's own scripts. Add the Supabase MCP (read-only, scoped) once the Supabase project exists, if useful.
