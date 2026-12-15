---
schema: blog-post
lang: en
title: agentmemory MCP Gateway for Claude and ChatGPT
date: 2026-11-06
updated: 2026-12-15
summary: I wanted web Claude and ChatGPT to share terminal agentmemory without a second URL, so I kept my public URL and put a gateway in front to route to Obsidian and 4 allowlisted memory tools
topics:
  - mcp
  - agentmemory
  - omp
  - claude
  - chatgpt
  - cloudflare
origin: original
translation: machine-assisted
vault_path: 30_Resources/AI/Agent 工作流/omp 記憶共用到 Claude 與 ChatGPT 網頁：遠端 MCP 可行性調查.md
---

## Unifying memory across all my agents

The goal here is pretty simple: unify the AI memory I use every day so it works across my desktop, laptop, and phone, with Cloudflare Tunnel and Cloudflare Access acting as the front door so external traffic never connects straight to my machine

Here is where things started and what annoyed me:

- **Already shared on my Mac mini**: My terminal AI tools (omp, Claude Code, Codex) already share one local [agentmemory](https://github.com/rohitg00/agentmemory) store. Once a snag or project habit is saved, any other tool can look it up later
- **Cut off away from my desk**: The moment I switch to Claude.ai or ChatGPT on my phone or laptop, none of that history comes with me and I have to re-explain the background from scratch
- **A working pattern to reuse**: In [[obsidian-remote-mcp-cloudflare-access|Putting my home Obsidian vault behind Cloudflare Access as a remote MCP]], I already exposed my Obsidian notes to web AI this way, so I wanted to do the same for shared memory

## Which memory to share, and why I couldn't just expose it

Checking my local setup, omp actually uses two memory systems:

1. **Mnemopi**: omp's built-in memory (in `~/.omp/agent/config.yml`), strictly for the terminal with no external interface
2. **agentmemory**: A standalone local memory service (v0.9.28) with a local interface, and the place where my AI tools actually share memory

`agentmemory` was clearly the one to expose, though three blockers showed up right away:

- **Wrong transport**: The official tool only talks locally inside the machine (`stdio`), which web Claude and ChatGPT can't reach
- **No password at all**: The local endpoint (`127.0.0.1:3113`) has no auth, so exposing it straight through a tunnel leaves the door wide open
- **Too many risky tools**: On my machine it exposed 58 tools—including full data export, memory deletion, cross-machine sync, and system edits. Dumping all 58 into web AI wastes prompt space and risks an accidental delete

## Tradeoffs: one entry point with a gateway in front

I considered three ways to handle this:

- **Give agentmemory its own remote URL**: Simplest technically, but both Claude and ChatGPT would need two connections and a second login setup, which gets tedious on a phone (and Claude Free only allows one custom connector anyway)
- **Export memories into Obsidian notes on a schedule**: Avoids a second connection, but it's read-only—conclusions from web chats can't be saved back, and I'd lose semantic search
- **Keep my existing public URL and route through a gateway (`mcp-gateway`)**: This is what I picked. Externally it's still one URL, with a small gateway I wrote handling routing, backend translation, and filtering

This setup doesn't require Obsidian—running `agentmemory` by itself behind the gateway works fine too. I only merged them because my Obsidian setup was already running and I didn't want to manage a second URL

The final path looks like this:

```text
Claude / ChatGPT
   │ Encrypted HTTPS + login check (Cloudflare Access, my email only)
   ▼
cloudflared tunnel: mcp.example.com
   ▼
mcp-gateway 127.0.0.1:3012 (re-checks Access pass & email, maps MCP calls to local backends)
   ├─ Obsidian MCP 127.0.0.1:3010 → 12 note tools, forwarded as-is
   └─ agentmemory (local backend, e.g. 127.0.0.1:3113 here) → allowlist: exposes only 4 tools
        memory_smart_search, memory_recall, memory_lesson_recall (read)
        memory_save (write)
```

The gateway keeps things simple and only does three jobs:

1. **Merges the tool list**: Combines Obsidian (12 tools) and memory (4 tools) into one list for web AI
2. **Enforces a strict allowlist**: Out of `agentmemory`'s 58 tools, only 4 are allowed (3 read, 1 write). Delete, export, and cross-machine sync are hidden from the list and blocked at the gateway even if called directly
3. **Checks identity twice**: Even with Cloudflare Access in front, the gateway verifies the Cloudflare Access pass (JWT) again on every request to confirm the email is mine

### Snags and quirks from wiring it up

A few lessons from testing it live:

- **One backend going down can't drag down the other**: Both services need independent health/tool checks. If Obsidian restarts or briefly drops, `agentmemory` tools still have to work
- **Return useful errors without leaking secrets**: My first version turned every backend error into "operation failed", leaving the AI unable to tell a broken connection from a typo in a filename. Mapping common errors to clear public messages (while keeping unknown errors generic) lets the AI self-correct safely
- **Web clients can't delete notes (left as-is)**: Obsidian asks for a second confirmation before deleting a note, and my gateway doesn't forward that step, so deletes fail from the web. I rarely delete notes from my phone anyway, so I left it alone—though that's not a real safety lock (write tools can still overwrite or blank a note), so daily backups remain the real safety net
- **Platform support didn't quite match the docs**:
  - **Claude**: Free, Pro, and Max all support remote MCP (Free is capped at 1 custom connector). Connections come from Anthropic's cloud, so enable Managed OAuth in Cloudflare Access so login flows work automatically (don't add a domain-wide Bypass just to get connected)
  - **ChatGPT**: When writing this post, my own **Plus** account could already create Obsidian notes over my older Obsidian connector—which didn't match the plan limits in the docs at the time, so always test live yourself (I haven't tested ChatGPT through the new gateway yet)
  - **Gemini**: Failed during OAuth dynamic client registration (DCR) in an earlier test for unknown reasons; I didn't retest it this time
- **Saved as "fact", returned as "decision"**: Saving a `fact` memory came back labeled `decision` in search results. I confirmed the gateway didn't touch that field and search still worked, so I didn't chase it further

## Acceptance tests, current state, and takeaways

Before switching live traffic, I simulated Cloudflare Access locally with self-signed test certs:

- **Access checks**: Missing passes, forged passes, or wrong emails all returned `401`; wrong hostnames returned `403`
- **Allowlist & isolation**: The tool list stayed at 16 tools (12 Obsidian + 4 memory), direct calls to hidden delete tools were blocked, and simulating an Obsidian outage left memory tools working
- **Local round-trip**: Saved and read back a random test string through the gateway, then cleaned it up
- **Live cutover**: Pointed the Cloudflare Tunnel to the gateway port and reconnected in claude.ai (rolling back just means pointing back to the old port). Asked Claude to remember a test string (`memory_save`), searched for it (`memory_smart_search` returned it first), then deleted the test entry locally

Current state and accepted risks:

- **Working**: Terminal AI tools and web Claude now share the same Obsidian notes and `agentmemory` (omp's built-in Mnemopi auto-recall stays terminal-only)
- **Not tested yet**: Mobile apps and ChatGPT through this new gateway
- **Accepted tradeoff**: Web AI can search all memories, which inevitably contain local paths or internal URLs. The allowlist blocks unapproved risky tools, not reading—and approved write tools can still overwrite content. I evaluated that and accepted it

I originally built this gateway just to avoid managing a second URL, but in practice the biggest win is having a filter layer in front to block risky tools and extra noise before they ever reach web AI

## How to let your Agent build this

If you want to set this up on your own machine (either `agentmemory` alone or merged with an existing local MCP), **you don't need to edit the parameters yourself**—just paste the entire block below into Claude Code, Codex, or omp

Values like `mcp.example.com`, `3012`, `3113`, and `you@example.com` **are examples only**. The prompt tells the Agent to inspect your machine first and ask you to define your own values before writing any code. It also links official Cloudflare docs so the Agent can guide you with least privilege instead of asking for over-privileged API keys

```markdown
Please build a local MCP gateway on this machine (supporting Streamable HTTP for web clients) that puts my local agentmemory (and optionally other local MCP servers) behind a single entry point, and help me connect it to Cloudflare Tunnel and Cloudflare Access for Claude.ai / ChatGPT.

### Step 1: Inspect locally, then ask me to define parameters (values below are examples—do not copy them literally)
Before writing code, inspect my current local `agentmemory`, existing MCP servers, and `cloudflared` setup (never print tokens or secrets into chat or logs), then ask me to confirm:
- Which local port the gateway should use (must bind to `127.0.0.1` only; example port: `3012`)
- Which local port and interface `agentmemory` is running on (example: `127.0.0.1:3113` on my setup, though depending on version/config it may use another port or local REST API / stdio MCP—inspect the actual interface first and verify it listens on loopback only, not LAN)
- Whether to merge any other local MCP server (example: `127.0.0.1:3010`, or none to expose `agentmemory` only); if merging, list its tools first so I can approve which ones to expose
- Remind me and confirm the data scope: allowing the 4 memory tools lets web AI search all visible memories and write to shared memory
- Full public MCP URL and path (example: `https://mcp.example.com/mcp`)
- Cloudflare Access details: Team Domain (example: `your-team.cloudflareaccess.com`), allowed personal email (example: `you@example.com`), and the **Application Audience (AUD) Tag** (not the API Application ID; if creating a new Access app, mark as TBD until the Access app is created)

### Step 2: Help configure Cloudflare (strict least privilege—no over-privileged API keys)
Follow these official Cloudflare docs to set up the public Tunnel, Access gate, and Managed OAuth:
- Cloudflare Tunnel (public services): https://developers.cloudflare.com/tunnel/
- Cloudflare Access Managed OAuth: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/managed-oauth/
- Validating Access JWTs: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
- Create a scoped API token: https://developers.cloudflare.com/fundamentals/api/get-started/create-token/
- API token permissions reference: https://developers.cloudflare.com/fundamentals/api/reference/permissions/

Rules for Cloudflare setup:
- **Never** ask for a Global API Key or an account-wide full-permission API token.
- **Default to guiding me through the Cloudflare Dashboard UI** (create/update Tunnel, create Access app, allow only my email, enable Managed OAuth) so no API token is needed at all.
- If I ask you to use the API / CLI instead, list only the exact minimum permissions for the resources you will actually modify (skip write permissions for existing Tunnels, DNS records, or policies you aren't changing; note that `Cloudflare Tunnel` and `Access: Apps and Policies` are account-level permissions—scoping to a single zone only restricts `DNS` permissions; if only enabling Managed OAuth on an existing Access app, prefer the narrower `Access: Apps Write`, reading the existing app config first and preserving all existing fields on update).
- Keep all API tokens and `cloudflared` tunnel tokens private on my machine via local env vars or config files—**never ask me to paste them into chat, never write them into source code (including uncommitted files) or git, and never print them in command output or logs**; only check whether the env var is set. Give one-off management API tokens a short expiration and remind me to revoke them once setup is done (manage running tunnel credentials separately).
- **Access policy rule**: Protect the actual MCP endpoint with Managed OAuth. Unauthenticated non-browser requests must receive `401` with `WWW-Authenticate` and be able to fetch discovery metadata from `/.well-known/oauth-authorization-server`. **Never** add a domain-wide or MCP-path Bypass rule just to make discovery work.

### Step 3: Gateway functionality and security requirements
1. **Loopback only**: Bind the gateway strictly to `127.0.0.1`, and ensure the public Tunnel route for this MCP hostname / path points only to the gateway once switched (leave other services on the same Tunnel untouched)—never expose backend services directly.
2. **Strict allowlist & single mapping**:
   - For `agentmemory`, expose only 4 tools: `memory_smart_search`, `memory_recall`, `memory_lesson_recall` (read), and `memory_save` (write). Hide all other tools (delete, export, mesh sync, etc.) from `tools/list` and reject direct `tools/call` attempts at the gateway.
   - If merging another local MCP, use one unified "approved public tool name → target backend & tool" map for both `tools/list` and `tools/call`, rejecting name collisions and any unapproved tool.
3. **Double auth & origin checks**:
   - Validate Cloudflare Access's `Cf-Access-Jwt-Assertion` header: fetch public keys from the configured Team Domain's `/cdn-cgi/access/certs`, select by `kid` (restrict to `RS256` and support key rotation), verify `iss`, `aud` (AUD Tag), required unexpired `exp`, and `nbf` when present, and only then check the verified `email`. Return `401` on any failure, and never trust test signing keys in production config.
   - Check both `Host` and `Origin`: return `403` for a mismatched `Host` or an untrusted `Origin` (while still allowing legitimate non-browser clients that omit `Origin`).
4. **Failure isolation**: Probe and connect to each backend independently so one restarting or going down never breaks tool listing or calls for the other.
5. **Safe error reporting**: Map common backend business errors (such as note not found or invalid arguments) to fixed public error messages so the model can self-correct, and return a generic failure for unknown errors—never forward raw backend errors (which might contain auth headers, secrets, request parameters, note contents, or stack traces).
6. **Keep a rollback path**: If I already have a Cloudflare Tunnel pointing to an older MCP server, keep the old config as a rollback option and wait for my approval after local tests pass before switching live traffic.

### Step 4: Acceptance tests (write and run automated tests)
- **Local auth & origin tests** (using self-signed test certs): missing pass, forged signature, wrong `iss`, another app's `aud` from the same team, missing `exp`, expired token, future `nbf`, unknown `kid`, and wrong email all return `401`; simulate key rotation and verify a newly valid `kid` succeeds; wrong `Host` or "valid `Host` + untrusted `Origin`" return `403`; verify production config rejects test keys.
- **Pre-cutover listener & planned route check**: Verify the gateway and any TCP backend services listen on loopback only (not LAN; for pure stdio backends, verify they open no listening socket), and present the planned Tunnel route change scoped only to this MCP hostname / path—**wait for my approval before applying the switch**.
- **Allowlist, isolation & error redaction**: Confirm `tools/list` shows only approved tools and direct calls to hidden delete/export tools are blocked; if multiple backends exist, simulate one going offline and verify the other still works; simulate an unknown backend error containing a sensitive string and verify it is not leaked.
- **Local round-trip & exact cleanup**: Save a random test string via `memory_save`, record the returned entry ID, read it back via `memory_smart_search`, then delete that exact ID locally (**do not** add delete tools back to the public allowlist for cleanup).
- **Post-cutover edge check (negative + positive)**: After I approve switching traffic, verify the Tunnel route for this MCP hostname / path points only to the new gateway; send an unauthenticated request to the public MCP URL and confirm Cloudflare edge returns `401` with `WWW-Authenticate` (not a `302` redirect to an HTML login page) and `/.well-known/oauth-authorization-server` works; then have me log in from the target client (Claude.ai / ChatGPT) and list tools—for read-only verification, create a fresh random test memory locally (recording its ID) and confirm `memory_smart_search` returns that string; for full read/write verification, have the client run `memory_save` first and then search it back; in both cases delete that exact ID locally afterward and record each client's result separately before calling it done.

### Workflow
Finish Step 1 (local inspection and parameter confirmation) first, share a short implementation plan and planned file paths, and wait for my go-ahead before writing code.
```

## References

- [agentmemory GitHub repository](https://github.com/rohitg00/agentmemory)
- [Claude Help Center: Get started with custom connectors using Remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)
- [OpenAI Help: Connecting custom MCP servers in ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- [[obsidian-remote-mcp-cloudflare-access|Putting my home Obsidian vault behind Cloudflare Access as a remote MCP]]
