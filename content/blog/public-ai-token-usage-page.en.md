---
schema: blog-post
lang: en
title: "How Many AI Tokens Am I Actually Burning Every Day?"
date: 2026-12-05
summary: Adding a public AI token usage page to a static Astro portfolio with a single R2 JSON file, fixing the Anthropic cacheWrite accounting gap, and handling sitemap freshness without stale 304s.
topics:
  - cloudflare
  - astro
  - ai-workflow
  - observability
origin: original
translation: machine-assisted
---

I write code with AI tools every day, yet I had no real sense of how many tokens I was burning or which models were doing most of the work.

So I added a public [AI token usage page](/en/usage) to my portfolio to track it. Since the site is a static Astro build on Cloudflare Workers, I did not want to spin up a backend or database for this, nor did I want to rebuild and redeploy the whole site every day just to refresh numbers.

## Why a single JSON file in R2

The simplest tradeoff was to separate daily data updates from site deployments completely:

```text
Local daily job (aggregate & filter sensitive fields)
        │ upload usage.json
        ▼
Cloudflare R2 (TOKEN_USAGE)
        │ Worker read
        ▼
/api/token-usage.json → Client-side charts
```

A local scheduled job uploads a single `usage.json` to Cloudflare R2 each day. The site stays static, a Worker route serves that file at `/api/token-usage.json`, and the browser renders the heatmap, model trend, and token category mix.

For privacy, the public JSON keeps only dates, allowlisted model names, and four token counters (`input`, `output`, `cacheRead`, `cacheWrite`). Dollar costs, local paths, and project names stay off the public file.

## The cacheWrite gap across providers

Right after launch, the numbers looked wrong. Summing `input + output` put Claude at 27M tokens versus 273M for GPT—an order of magnitude off from my actual daily usage, where Claude carries most of the load.

Checking the raw logs showed why: OpenAI records new prompt tokens under `input`, while Anthropic records a large share of them under `cacheWrite`. Summing only `input + output` quietly dropped most of Claude's usage.

I changed the shared total across the page to `input + output + cacheWrite`, intentionally **excluding `cacheRead`**—counting repeated cached context reads would inflate the headline numbers and make cross-provider totals misleading:

<p class="code-caption">src/components/TokenUsage.astro</p>

```js
// Anthropic bills new prompt tokens as cache writes, OpenAI as input:
// count both so providers compare fairly.
const io = (m) => (m.input || 0) + (m.output || 0) + (m.cacheWrite || 0);
```

With that change, Claude jumped from 27M to 533M on the same dataset, finally lining up with reality. The UI labels also state "input + output + cache write" directly so the definition is clear.

## A caching pitfall in sitemap.xml

Another detail I almost missed was `<lastmod>` in `/sitemap.xml`. Blog post timestamps are fixed at build time, but the usage pages change whenever R2 gets a new `usage.json`.

To reflect that honestly, the Worker intercepts `/sitemap.xml`, checks the R2 upload timestamp of `usage.json`, and stamps it onto both `/usage` entries. The catch: crawlers that fetched the static sitemap earlier remember Cloudflare's `ETag`, so forwarding the original request to static assets can return `304` when the site was not redeployed—skipping the R2 timestamp injection altogether.

The fix was to fetch the static asset with a clean `new Request(url)`, inject the R2 timestamp, and strip the stale `ETag` and `Content-Length` headers (falling back to the static sitemap if R2 is unavailable).

## Where it stands

The day after launch I renamed the nav label to `AI token`, and later wired `/api/token-usage.json` into a `get_token_usage` WebMCP tool so browser agents can read a summary directly.

Pairing a static site with one R2 JSON file keeps maintenance close to zero: no database to manage and no daily CI rebuilds. The main limitation is the local scheduled upload—if the machine is offline, the "data through" date simply pauses until the next run catches up, while days before that cutoff with no recorded usage show up as small gap dots. Good enough to run with for now.
