---
schema: blog-post
lang: en
title: "Controlling Orca Bot on a Mac from Telegram: Pairing Agy, Claude, or Codex for a Taiwan Stock Helper"
date: 2026-12-21
updated: 2026-12-23
summary: Notes on using desktop Agy, Claude, or Codex to wire up Orca Bot and Telegram on a Mac, pass Hello World, and build a weekday Taiwan stock closing digest.
topics:
  - ai-agent
  - orca
  - telegram
origin: original
translation: machine-assisted
---

I recently put together a daily setup on my Mac that lets me message Telegram (or iMessage, or Slack) from my phone to have the computer at home look things up and run scheduled jobs.

This post documents the setup I actually use, trimmed down so non-engineers can follow along without writing code. The trickiest parts—checking the local environment and wiring up the bot—are packaged into two copy-paste prompts. Paste them into a desktop AI (**Agy / Antigravity**, **Claude**, or **Codex**), pass a Hello World check first, and then build a lightweight "Taiwan Stock Helper" powered only by public market data.

## How the three pieces fit together

- **Telegram (or iMessage / Slack)**: your walkie-talkie. Send a message from your phone whenever you are out, and get the reply back in the same chat.
- **Orca Bot**: the switchboard running on your Mac. It watches for incoming messages, hands them off to an AI agent, and sends the result back.
- **Agy / Claude / Codex**: the AI doing the actual lookups, summaries, and scheduled tasks. Pick one to start; you can switch anytime later.

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/architecture-overview.en.webp" alt="Architecture overview diagram showing bidirectional communication between Telegram on a phone, Orca Bot on a Mac, and AI agents (Agy, Claude, Codex)" width="1344" height="757" loading="lazy" />
  <figcaption>Your phone only passes messages; the actual lookups and scheduled runs happen on your Mac.</figcaption>
</figure>

## Install these two things first (pick one AI)

Make sure you install a **desktop app or CLI that can actually operate your Mac**. A browser-only chat window cannot inspect your machine or configure local tools.

- **Orca desktop app (required)**: download the macOS build from the [Orca website](https://www.onorca.dev/).
- **One AI tool (install and sign in to any one)**:
  - [Google Antigravity (Agy)](https://antigravity.google/): signs in with a Google account, lowest barrier to start.
  - [Anthropic Claude Code](https://code.claude.com/): good fit if you already have a Claude subscription.
  - [OpenAI Codex](https://openai.com/codex/): good fit if you already have a ChatGPT subscription.
- **Chat app**: sign in to **Telegram** on your phone or computer (used as the main walkthrough here; iMessage and Slack also work).

## Part 1: Let your desktop AI wire up Orca and pass Hello World

Once Orca and one desktop AI are installed, you do not need to memorize terminal commands. Open your desktop AI (Agy, Claude, or Codex) and paste the prompt below so it can inspect your Mac and walk you through pairing step by step.

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/desktop-ai-setup-flow.en.webp" alt="Three-step setup flowchart showing a desktop AI prompt guiding Orca and Agent CLI installation, chat bot pairing, and a Hello World test on mobile" width="1344" height="757" loading="lazy" />
  <figcaption>Let the desktop AI check your environment and guide pairing one step at a time instead of wrestling with configs yourself.</figcaption>
</figure>

<p class="code-caption">Setup prompt for desktop Agy / Claude / Codex</p>

```text
Please act as my setup assistant and help me connect Orca Bot, one AI CLI (Agy, Claude, or Codex), and my preferred chat app on this Mac until I pass a Hello World test from my phone.

Use these official docs as reference when checking installation or setup steps:
- Orca: https://www.onorca.dev/ and https://github.com/stablyai/orca
- Telegram Bots: https://core.telegram.org/bots
- Google Antigravity (Agy): https://antigravity.google/
- Claude Code: https://code.claude.com/
- OpenAI Codex: https://openai.com/codex/

Walk me through in order, giving only 1 to 2 simple steps at a time and waiting for me to say "done" before moving on:
1. Check whether Orca (and the `orca` CLI) is installed on this Mac, and check whether at least one of Agy, Claude Code, or Codex is installed and signed in. If at least one works, continue directly—do not ask me to install all three. If none are installed yet, guide me through installing Agy (Google account sign-in).
2. Ask which chat app I want to connect (recommend Telegram; iMessage and Slack are also supported). If I pick Telegram, guide me through `@BotFather` (`/newbot`) to get a Token, and remind me to paste it directly into the Orca UI without sharing it anywhere else.
3. Confirm the Orca Bot is created, bound to the default AI agent, and paired with my account.
4. Give me a short test message to send from my phone and verify that the bot replies.

Communication style: keep explanations plain and concise, avoid dumping long terminal blocks at once, and explain in one sentence what you are about to do whenever a permission prompt will appear.
```

If you prefer following along manually, the main **Agy + Telegram** path comes down to four steps:

1. **Install the apps**: open Orca on your Mac and confirm Agy is signed in with your Google account.
2. **Get a Bot Token from `@BotFather`**: search for the verified `@BotFather` account (blue checkmark) in Telegram, send `/newbot`, choose a display name and a username ending in `bot`, and copy the **Token** it returns.
3. **Paste the Token into Orca**: open **Bots** in Orca's sidebar → create a new Bot → set the default AI to **Antigravity (Agy)** → paste the Token into the Telegram channel field and complete owner pairing.
4. **Test on your phone**: open your new Telegram bot and send `Hello, which AI are you using right now?`. Once it replies, the round trip is working.

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/botfather-token-analogy.en.webp" alt="Diagram comparing a Telegram BotFather Token to a house key plugged into Orca Bot on a Mac, with a warning never to share the key" width="1344" height="757" loading="lazy" />
  <figcaption>Treat the Token like a house key: paste it only into your own Orca app. If it ever leaks, send /token to @BotFather to rotate it immediately.</figcaption>
</figure>

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/botfather-setup-mockup.en.webp" alt="UI mockup showing BotFather issuing a masked Token on the left and Orca Bot settings highlighting default AI selection and Token paste field on the right" width="1344" height="757" loading="lazy" />
  <figcaption>UI mockup: follow the red boxes in order—(1) copy the Token, (2) select the default AI, and (3) paste the key to pair (placeholder values only).</figcaption>
</figure>

### Switching to Claude or Codex later

You can swap the bot's default agent in Orca's Bot settings anytime without re-pairing Telegram.

| AI Tool | Account Needed | How to Switch |
| --- | --- | --- |
| **Agy (Antigravity)** | Google account | Select `Antigravity` in Bot settings (easiest entry point) |
| **Claude (Claude Code)** | Claude subscription | Sign in to Claude Code locally, then select `Claude` in Bot settings |
| **Codex** | ChatGPT subscription | Sign in to Codex locally, then select `Codex` in Bot settings |

## Part 2: Paste one more prompt to build a Taiwan Stock Helper

I run a weekday closing tracker on my Mac using Orca Bot and scheduled automations. Below is a simplified version that avoids connecting any brokerage account—reducing the risk of unintended trading actions—and relies only on public market quotes and news (such as TWSE public feeds or Yahoo Finance), which is plenty for after-hours tracking.

Paste this prompt into desktop **Agy, Claude, or Codex** after editing the first three lines with your bot name and watchlist (the example sticks to common tickers `2330` and `0050`):

<p class="code-caption">Taiwan Stock Helper setup prompt for desktop Agy / Claude / Codex</p>

```text
Please set up a "Taiwan Stock Helper" using my Orca Bot on this Mac. Do not connect any brokerage account or trading tool—use only public market quotes and financial news (such as TWSE public data or Yahoo Finance).

[Edit these three lines first]
- My Orca Bot name: my-assistant
- My watchlist: 2330 TSMC, 0050 Yuanta Taiwan Top 50
- Daily push time: Monday–Friday 14:00 (Asia/Taipei)

Please complete these steps in order:
1. Run `orca bot list` to confirm my bot exists and is paired (if not found, list available bots and ask me which one to use).
2. Create a plain text file `tw-stock-watchlist.md` in a folder the bot can read, store the watchlist above, and remember to update this file whenever I ask in chat to add or remove a ticker.
3. Configure the reply format: when I ask about a Taiwan stock ticker or company name, reply in a mobile-friendly bullet list covering closing/reference price and daily change, 2–3 recent news highlights, and the data source + timestamp (with a note that it is for reference only, not investment advice). If a quote cannot be fetched, say so honestly instead of guessing.
4. Create a scheduled automation via `orca automations create` (bound to `--bot`, with `--runs-in new` and `--results-to owner`): every weekday at 14:00 Asia/Taipei, read `tw-stock-watchlist.md`, briefly note or skip if it is a Taiwan market holiday, and otherwise send a closing summary with reference prices and key news to my chat.

After creating it, run `orca automations list` and `orca automations show` to verify the timezone and `nextRunAt` match 14:00 Asia/Taipei, trigger one manual test run with `orca automations run` to confirm delivery to my chat, and give me two test messages to try from my phone. Explain in one sentence before asking me to approve any permission prompt.
```

Once setup finishes, verify all three behaviors:

- Send from your phone: `How did 2330 do today? Give me the key highlights.`
- Send from your phone: `Show my current watchlist, then test adding one ticker and removing it.`
- On the next trading day at 14:00, confirm the scheduled automation fires on its own and lands in your chat (a manual `orca automations run` only proves the delivery path; a live trading-day run confirms the schedule actually triggers, while Taiwan market holiday handling will need to be verified on an actual holiday).

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/telegram-stock-demo-mockup.en.webp" alt="Mobile Telegram UI mockup showing an on-demand 2330 query on the left and a 14:00 closing watchlist digest for 2330 and 0050 on the right" width="1344" height="757" loading="lazy" />
  <figcaption>Chat mockup: on-demand stock lookup on the left, and the automated weekday 14:00 closing digest on the right (illustrative sample values only).</figcaption>
</figure>

## Three things to watch out for

- **Keep your Mac awake**: Orca Bot runs locally on your computer. If the Mac sleeps or loses Wi-Fi, the bot goes quiet. On a Mac mini, enable "Prevent automatic sleeping when the display is off" in System Settings and keep it plugged in.
- **Never leak your Token**: mask the BotFather Token before taking screenshots or sharing configs. If it ever slips out, send `/token` to `@BotFather` to issue a new key immediately.
- **Public quotes are for reference only**: skipping brokerage integrations keeps things safe for after-hours summaries, but public prices can lag and AI search occasionally picks up stale pages. Always check your brokerage app before placing orders.

## Local vs. Cloud AI Agents: how they compare

Besides running an agent locally on your own computer (**local agent**), major AI providers now offer proactive personal **cloud AI agents** that run tasks in the background from a web browser or official app:

- **Anthropic — [Claude Duet](https://claude.com/product/claude-duet)**: a proactive cloud AI agent for work that keeps tasks moving in a cloud environment while you are away and asks for approval before important actions.
- **OpenAI — [ChatGPT dot](https://chatgpt.com/dots/)**: an always-on personal AI assistant built into ChatGPT with its own cloud environment, designed to follow up and move tasks forward across work and everyday life.
- **Google — [Gemini agent](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/)**: a proactive personal agent inside the Gemini app, tightly integrated with Google services like Gmail and Calendar to handle multi-step errands in one conversation.
- **Meta — [Muse](https://muse.ai/)**: Meta's personal cloud AI agent that gives each user their own cloud computer to handle everyday tasks such as schedules, shopping, and personal errands.

The tradeoff mostly comes down to whether your computer needs to stay on and how much control you want over data boundaries:

| Comparison | Local Agent (Mac + Orca Bot) | Cloud AI Agent (Claude Duet / dot / Gemini agent / Muse) |
| --- | --- | --- |
| **Computer must stay on?** | Yes—must stay powered on, online, and awake | No—runs even when your laptop is shut down |
| **Access to local files & tools** | Can read and write folders and tools you expose locally | Runs primarily in the vendor's cloud environment; cannot touch your local drive by default |
| **Data flow & privacy boundary** | Files stay on your machine, and you can narrow access via each tool's folder/permission settings and review commands before execution (not full isolation by default, and prompts/file snippets sent for inference still go to the cloud model provider) | Execution environment and data live in the vendor's cloud; harder to observe per-file data access, though by default (without granting local access) it also cannot reach other private files on your local disk |
| **Personal chat integration** | Flexible—connects directly to Telegram, iMessage, or Slack | Mostly tied to each provider's own web or mobile app |
| **Best fit for** | Remote-controlling your own Mac from a daily chat app with local files and recurring schedules | Hands-off cloud tasks and everyday cross-app errands when you do not want to leave a computer running |

If you want a private assistant inside Telegram that can read specific local files and push a daily digest, a local Mac with Orca Bot fits nicely. If you always shut down your computer when leaving home and do not need local file access, a cloud agent is less maintenance.

## References

- Follow-up: [[twstock-bot-fast-snapshot|Speeding Up My Taiwan Stock Bot Without Downgrading the Model]]
- [Orca Official Website](https://www.onorca.dev/)
- [Orca GitHub Repository](https://github.com/stablyai/orca)
- [Telegram Bots Documentation (BotFather)](https://core.telegram.org/bots)
- [Google Antigravity (Agy)](https://antigravity.google/)
- [Anthropic Claude Code](https://code.claude.com/)
- [OpenAI Codex](https://openai.com/codex/)
- [Anthropic Claude Duet](https://claude.com/product/claude-duet)
- [OpenAI ChatGPT dot](https://chatgpt.com/dots/)
- [Google Gemini agent Announcement](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/)
- [Meta Muse](https://muse.ai/)
