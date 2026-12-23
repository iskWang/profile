---
schema: blog-post
lang: en
title: Speeding Up My Taiwan Stock Bot Without Downgrading the Model
date: 2026-12-23
summary: Following up on my Orca Bot Taiwan stock assistant, using a Template Pattern checklist script cuts multi-turn lookups to ~1 second locally while reducing AI guesswork and calculation errors
topics:
  - ai-agent
  - orca
  - mcp
  - performance
  - taiwan-stock
origin: original
translation: machine-assisted
---

In my previous post, [[orca-telegram-bot-beginner-guide|Remote-Controlling Orca Bot on Mac via Telegram: Build a Taiwan Stock Assistant with Agy, Claude, or Codex]], we built a Mac-based assistant you can message from Telegram.

Using it every day quickly revealed one annoyance: **asking for my current holdings P&L, the market index, and latest news took way too long.**

The fix wasn't switching to a weaker, shallower AI model. Instead, I borrowed the idea of the **Template Pattern**: turn the unchanging steps of every stock lookup into one fixed checklist tool, and leave only the final plain-language summary to the AI.

That gave me two wins right away:
- **Much faster**: instead of sending the AI on **4–5 separate errands** (waiting for it to think between every step), it now takes **2 turns** (run one tool → write the reply). On my Mac mini, fetching everything including news takes about **0.58–1.08 seconds**.
- **Less AI guesswork**: the AI doesn't have to guess where to look or do mental P&L math—the tool computes the numbers first and marks missing quotes as `NA`, greatly reducing calculation mistakes or made-up prices.

## Before vs. after: how the data flows now

The new flow is simple: the tool reads your local portfolio first (so it knows which stocks and costs to track), then fetches the other three external sources **all at once** before handing the full summary to the AI.

<figure class="post-figure">
  <img src="/blog/assets/twstock-bot-fast-snapshot/before-after-flow.en.webp" alt="Side-by-side comparison showing 4 to 5 serial AI lookup turns on the left versus a 2-turn Template Pattern checklist fetching broker quotes, TWSE index, and news in parallel on the right" width="1344" height="896" loading="eager" decoding="async" />
  <figcaption>Turning fixed lookups into one reusable checklist cuts 4–5 serial errands down to 2 turns</figcaption>
</figure>

| Source | What it handles | Safety & backup |
| --- | --- | --- |
| **Local portfolio** | Read first: tickers, shares, average cost, cash | Read-only—works with your own ledger or a plain JSON file |
| **SinoPac Shioaji MCP** | Fetched together: live trade & bid/ask prices | This tool **only calls the quote endpoint**—never any ordering tool |
| **TWSE public quotes** | Fetched together: TAIEX index, prev close, volume | Automatically fills in stock prices if Shioaji is unreachable |
| **Public news feeds** | Fetched together: Yahoo Taiwan market + Google News holdings | Optional via `--news` (my current version queries both when holdings exist) |

## Three small tweaks that made it fast and steady

<figure class="post-figure">
  <img src="/blog/assets/twstock-bot-fast-snapshot/guardrails-summary.en.webp" alt="Three-card infographic summarizing skipping a dead legacy page to drop lookup time from 8.5s to 1.1s, showing NA instead of -100% when no trades exist, and keeping brokerage access read-only under a 5.5s limit" width="1344" height="896" loading="lazy" />
  <figcaption>Three practical safeguards: cut wasted waits, avoid bogus -100% math, and stay read-only with a 5.5s limit</figcaption>
</figure>

- **Cut a dead 2.66-second wait**: my older public-quote script always visited a legacy page that, in my local tests, failed after stalling ~2.66 seconds. Removing that step and targeting each market directly cut standalone public lookups in the same environment from **8.51 seconds down to 1.10 seconds**.
- **No bogus `-100%` before market open**: when a stock hasn't traded yet, the price field can arrive blank or as `0`. Counting only prices above `0` as real trades stops fake `-100%` drops and shows `NA` alongside bid/ask instead.
- **A 5.5-second collection budget so one slow site doesn't stall the lookup**: public news or market sites occasionally lag. The tool sets a 5.5-second budget covering data collection (reading the ledger plus waiting on external feeds); once time is up, it immediately aggregates whatever arrived and notes what timed out.

## Let your own AI build a version for your Mac

Everyone tracks holdings differently, so instead of dumping hundreds of lines of code, we'll use the same approach as the previous post: **hand one clear prompt** to desktop **Agy, Claude, or Codex** and let it build the tool for your setup.

Any portfolio format works—here is a sanitized example (dummy numbers only; just point your AI to wherever you keep yours):

<p class="code-caption">Sample portfolio format (illustrative dummy data)</p>

```json
{
  "active_holdings": [
    { "symbol": "2330", "name": "TSMC", "market": "TWSE", "currency": "TWD", "quantity": 1000, "avg_cost": 980.0, "cost_basis": 980000 },
    { "symbol": "0050", "name": "Yuanta Taiwan Top 50", "market": "TWSE", "currency": "TWD", "quantity": 2000, "avg_cost": 185.5, "cost_basis": 371000 }
  ],
  "cash_layers": [{ "id": "broker-cash-twd", "amount": 150000 }]
}
```

Paste this prompt into desktop **Agy, Claude, or Codex** (update the first three lines to match your machine):

<p class="code-caption">Prompt for desktop Agy / Claude / Codex</p>

```text
Please build a one-shot, strictly read-only Taiwan stock snapshot tool (Python standard library only, no third-party packages) for my Orca stock assistant and wire it as a Bot Skill so turn 1 fetches everything at once.

[Update these three lines for your machine]
- My local portfolio source: (e.g., ~/portfolio/summary.json or my existing read-only ledger script)
- Local SinoPac Shioaji MCP (optional): (provide URL like http://127.0.0.1:8765/mcp/, or skip to use TWSE public quotes only)
- My Orca Bot rules & Skill folder: (inspect my local Orca Bot directory before writing)

Official references (use these when checking setup or protocol details):
- Orca: https://www.onorca.dev/ and https://github.com/stablyai/orca
- SinoPac Shioaji: https://sinotrade.github.io/
- Taiwan Stock Exchange (TWSE): https://www.twse.com.tw/

Rules and guardrails to keep:
1. Strictly read-only: read the portfolio only; if SinoPac Shioaji MCP is enabled, call ONLY `get_snapshots` and never any order tools.
2. Flow & time limit: read the local portfolio synchronously first, then use daemon threads to fetch in parallel: (1) Shioaji MCP (if enabled), (2) TWSE MIS (`tse_t00.tw` + holdings), and (3) with `--news`, Yahoo market RSS; only add Google News RSS queried by holding names (without share counts or costs) if I explicitly opt in (otherwise keep market RSS only or use custom public keywords). Share one 5.5s budget across the whole data-collection phase (reading the ledger plus waiting on external sources), degrade gracefully, and record failures in `warnings`.
3. Public quote fixes: skip the dead `index.jsp` request; use exact `tse_`/`otc_` channels; treat only > 0 as valid trade prices and mark missing values `NA`.
4. MCP connection guards (if enabled): run `initialize` -> attempt `notifications/initialized` (tolerant of lightweight servers that ignore it) -> `tools/call`, support JSON and line-by-line SSE matching, with a 512 KB cap and best-effort socket deadlines.
5. Test & wire up: include unit tests (non-positive prices, single-source timeout, SSE matching), and update Bot rules to run this tool on turn 1 without multi-turn lookups and without lowering model reasoning effort.
```

Once set up, asking on your phone runs the tool once and hands the AI compact notes like this (dummy numbers), which it turns into a clean Telegram reply on turn 2:

<p class="code-caption">Sample tool output (illustrative dummy data)</p>

```text
As of: 2026-12-23T13:35:00+08:00 (total 780ms)
TAIEX: 23,120.50 | +145.30 (+0.63%) | time 13:30:00
2330 TSMC (1000 sh) | price 1,065.00 [shioaji] | day +1.43% | P&L +85,000 (+8.67%) | vol 28,450 lots
0050 Yuanta Taiwan Top 50 (2000 sh) | price 194.20 [shioaji] | day +0.73% | P&L +17,400 (+4.69%) | vol 12,310 lots
Total: MV 1,453,400 | Cost 1,351,000 | Unrealized +102,400 (+7.58%) | Cash 150,000
News: TSMC leads large-cap rally as TAIEX closes up over 100 points (Yahoo TW)
```

## Three quick reminders

- **Watch holding-name privacy**: in my current version, enabling news when holdings exist sends holding names (not share counts or costs) to Google News. If you prefer not to expose which stocks you watch, follow the prompt above to put holdings news behind a separate opt-in flag and default to market news only.
- **Public sites can change anytime**: exchange and news feeds come with no uptime guarantee—keeping `warnings` visible lets you spot right away when one source breaks.
- **Read-only only; trade in your broker app**: keep SinoPac MCP restricted to quotes, keep trading certificates away from the bot, and always verify prices in your official brokerage app before placing orders.

## References

- Previous post: [[orca-telegram-bot-beginner-guide|Remote-Controlling Orca Bot on Mac via Telegram: Build a Taiwan Stock Assistant with Agy, Claude, or Codex]]
- [Orca Official Website](https://www.onorca.dev/) & [GitHub Repository](https://github.com/stablyai/orca)
- [SinoPac Shioaji Official Documentation](https://sinotrade.github.io/)
- [Taiwan Stock Exchange (TWSE) Official Website](https://www.twse.com.tw/)
