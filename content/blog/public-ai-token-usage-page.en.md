---
schema: blog-post
lang: en
title: "Publishing Daily AI Token Usage on a Static Portfolio: R2, Cache Write Accounting, and Sitemap Freshness"
date: 2026-12-05
summary: Building a public AI token usage page on a static Astro portfolio with Cloudflare R2, fixing the Anthropic cacheWrite accounting gap, and stamping real R2 upload times into sitemap.xml.
topics:
  - cloudflare
  - astro
  - ai-workflow
  - observability
origin: original
translation: machine-assisted
---

I recently added a public [AI token usage page](/en/usage) to my portfolio site, rendering a 53-week daily heatmap, a per-model stacked trend chart, and a token category mix bar.

The motivation was simple: I use several AI coding tools every day, yet I had no clear picture of how many tokens I was actually burning or which models carried the bulk of the work. Making it a public page was an easy way to keep track. The catch is that my portfolio is a static Astro site hosted on Cloudflare Workers—I did not want to maintain a backend or database for this, nor did I want to rebuild and redeploy the whole site every day just to refresh numbers.

## Why a single JSON file in R2

The cleanest split was to decouple daily data updates from site deployments completely:

```text
Local daily job (aggregate & sanitize)
        │ upload usage.json
        ▼
Cloudflare R2 (TOKEN_USAGE)
        │ Worker read
        ▼
GET /api/token-usage.json (Cache-Control: public, max-age=300)
        │ Browser fetch
        ▼
TokenUsage.astro (53-week heatmap + Chart.js model trend + token mix)
```

The site stays static, while a small route in `src/worker.js` serves `usage.json` from the `TOKEN_USAGE` R2 binding at `/api/token-usage.json`. It accepts only `GET` and `HEAD` (returning `405` otherwise), and returns `503` with `Cache-Control: no-store` when the object is missing so edge caches never pin a failure response.

I also drew a strict privacy boundary before uploading anything: the public JSON contains only dates, allowlisted model names, and four token counters (`input`, `output`, `cacheRead`, `cacheWrite`). No dollar costs, file paths, or project names ever leave the local machine.

On the client side, `TokenUsage.astro` fetches the JSON and renders everything in the browser: a CSS Grid heatmap modeled after GitHub's contribution graph (shaded by daily quartiles), a Chart.js stacked line chart for the top 6 models plus "Other models", and a `MutationObserver` that redraws the chart whenever the page switches between light and dark themes.

## The cross-provider cache write surprise

Once the page went live, the numbers immediately looked off. At first I summed `input + output` as the headline total, which put Claude at just 27M tokens against 273M for GPT—an order of magnitude away from my actual day-to-day usage, where Claude does most of the work.

Digging into the raw counts showed that the two providers account for prompt tokens differently: OpenAI records new prompt tokens under `input`, whereas Anthropic records a large share of them under `cacheWrite`. Summing only `input + output` silently dropped most of Claude's usage.

I switched the shared metric across the grand total, heatmap, trend chart, and tooltips to `input + output + cacheWrite`:

<p class="code-caption">src/components/TokenUsage.astro</p>

```js
// Anthropic bills new prompt tokens as cache writes, OpenAI as input:
// count both so providers compare fairly.
const io = (m) => (m.input || 0) + (m.output || 0) + (m.cacheWrite || 0);
```

With that one change on the same dataset (115 active days through 2026-12-02), Claude jumped from 27M to 533M and the overall total reached 806.7M—finally matching reality. Model ranking still sums all four fields (including `cacheRead`), and the UI labels explicitly state "input + output + cache write" so the methodology is transparent.

## Stamping real upload times into a static sitemap

After fixing the totals, I noticed another gap: the site maintains discovery surfaces for both search engines and AI agents, and a new page is effectively invisible if those surfaces do not list it.

Adding `/zh-tw/usage`, `/en/usage`, and `/api/token-usage.json` to `llms.txt` and `/.well-known/api-catalog` was straightforward. The trickier piece was `<lastmod>` in `/sitemap.xml`. Blog post timestamps are known at build time, but the usage pages change whenever R2 receives a fresh `usage.json`, not when Astro compiles.

To keep `lastmod` honest, the Worker intercepts `GET /sitemap.xml`, fetches the static sitemap asset alongside `env.TOKEN_USAGE.head('usage.json')`, and injects the R2 object's actual upload timestamp into both `/usage` entries:

<p class="code-caption">src/worker.js</p>

```js
if (url.pathname === '/sitemap.xml' && request.method === 'GET') {
  const [asset, usage] = await Promise.all([
    env.ASSETS.fetch(new Request(url)),
    Promise.resolve(env.TOKEN_USAGE?.head('usage.json')).catch(() => null),
  ]);
  if (!asset.ok || !usage?.uploaded) return asset;
  const lastmod = `<lastmod>${usage.uploaded.toISOString()}</lastmod>`;
  const xml = (await asset.text()).replace(
    /(<loc>[^<]*\/(?:zh-tw|en)\/usage<\/loc>)/g,
    `$1${lastmod}`
  );
  // ...
}
```

There is an easy-to-miss caching gotcha here: once a crawler fetches the static `sitemap.xml`, it remembers the version tag (`ETag`) assigned by Cloudflare and later asks whether the file has changed. If the Worker forwards the original `request` straight to static assets, Cloudflare sees that the site was not redeployed and replies with `304`, skipping the step where we inject the fresh R2 timestamp.

Using `new Request(url)` sends a clean request so we always get the full XML back, and we strip the stale `ETag` and `Content-Length` headers after rewriting it. If R2 is unavailable or throws, the Worker falls back to returning the static sitemap unchanged.

## Where it stands now

A day later I renamed the navigation label from "Usage" to `AI token` to make it clearer at a glance, and when I upgraded the site's WebMCP tools I also wired `/api/token-usage.json` into a `get_token_usage` tool so browser agents can query a structured summary instead of scraping charts.

So far, pairing a static Astro site with a single JSON object in R2 has been low-maintenance: no database to babysit and no daily CI rebuilds. The main limitation is that updates depend on a local scheduled job—if the machine is offline, the "data through" date pauses at the last upload until the next run catches up, while days before that cutoff with no recorded usage appear as small gap dots on the heatmap. For a personal log, that feels honest enough to live with for now.
