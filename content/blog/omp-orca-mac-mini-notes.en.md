---
schema: blog-post
lang: en
title: "Oh My Pi & Orca: Remote Coding, No Handoff Notes"
date: 2026-10-30
updated: 2026-12-25
summary: I used to connect to my Mac mini over SSH and copy handoff notes between Claude Code and Codex by hand. Oh My Pi and Orca bring multi-model work and phone approvals into one place
topics:
  - omp
  - orca
  - ai-coding
origin: original
translation: machine-assisted
---

<aside class="post-callout post-callout--warning">

**Warning:** Anthropic does not allow third-party tools to use login credentials from Claude subscription plans (Free, Pro, Max) to send requests, and does not allow third-party developers to collect, store, or intermediate Claude.ai credentials or session tokens. Sign-in must go through Anthropic's own flow. The official documentation is [Legal and compliance: Authentication and credential use](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use). This is just my personal usage log; please check the terms for your own account and services before deciding whether to use it this way

</aside>

## Where I used to get stuck: playing messenger between two AIs

I often use a laptop or phone while away from home to connect back to my Mac mini and code

My old setup was straightforward: open a plain SSH session home and run Claude Code and Codex side by side in the terminal. I like letting different models handle different parts of the job—for example, one looks at the architecture or tweaks the frontend while another builds the feature or reviews the code

The problem is that the two tools are completely separate and have no idea what the other just talked about. Whenever work had to change hands, I had to do two things myself:

1. Ask the first AI to write up the current progress and context in a handoff note saved inside the project
2. Switch to the other window, paste the file path to the next AI, and tell it to pick up from there

Once or twice is fine, but doing that back and forth every day made me feel like a human message relay. What I actually wanted wasn't yet another tool to juggle, but one single chat window that could call on different models and keep all handoffs in the same place

The setup I eventually landed on is [Oh My Pi](https://omp.sh/docs) (omp for short) paired with [Orca](https://www.onorca.dev/)

<figure class="post-figure">
  <img src="/blog/assets/omp-orca-mac-mini-notes/before-after-handoff.webp" alt="Before and after comparison: left shows SSH to a Mac mini with manual handoff notes copied between Claude Code and Codex; right shows Orca connecting to one unified omp main chat that dispatches to both models automatically" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>Before: copying handoff notes between two terminals. Now: talking to one omp window over Orca</figcaption>
</figure>

## Coordinating models in omp: one main window, separate writer and reviewer

The biggest change after switching to omp is that **I no longer have to carry context around by hand**. I just talk to one main window. When a task calls for a different specialty, omp hands it off to a specialist AI helper (subagent) and brings the result right back to the main chat

The setup is pretty simple. In `config.yml` under `modelRoles`, omp lets you pick models for general-purpose roles like `task` (everyday coding) and `scout` (code search). Right now I assign `task` to OpenAI Codex GPT-6 Luna, while planning (`plan`) and deeper thinking (`slow`) go to Claude Opus 5.5 (high)

On top of that, I keep five custom Markdown role files under `~/.omp/agent/agents/` to split up checking architecture, writing risky changes, adjusting UI, and doing the final review across different models:

| Subagent | Responsibility | Model |
| --- | --- | --- |
| `codex-architect` | Read-only. Checks module boundaries and architectural risks before coding starts; does not edit code | GPT-6 Astra (low) |
| `high-risk-implementer` | Implements high-risk changes involving public interfaces, shared state, or permissions | GPT-6 Astra (high) |
| `high-risk-implementer-sonnet` | A comparison for the previous role, used only for model A/B comparisons | Claude Sonnet 5 |
| `designer` | Frontend layout and UI changes | Claude Sonnet 5.5 |
| `claude-reviewer` | Read-only. Performs an independent code review after implementation | Claude Opus 5.5 (high) |

<figure class="post-figure">
  <img src="/blog/assets/omp-orca-mac-mini-notes/omp-subagent-roles.webp" alt="omp multi-model workflow diagram: the main omp window routes work to everyday coding, architecture review, UI tweaks, and an approval-gated high-risk implementer, then sends finished changes to a read-only claude-reviewer" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>Keeping everyday coding, a high-risk pause point, and independent review separate inside one omp window</figcaption>
</figure>

Splitting roles this way gives me two practical benefits:

- **The writer and the reviewer are never the same model**: sending Codex's work to Claude Opus for review (or the other way around) catches far more blind spots than asking a model to check its own output
- **High-risk changes have a clear brake**: everyday small edits go straight to `task`, but anything touching low-level interfaces or permissions forces a pause to ask me first. Only after I say yes does it go to `high-risk-implementer`

## Switching remote access to Orca: checking progress and the mobile approval trap

Once model handoffs were sorted out, the other question was how to keep an eye on the session when I'm away from my desk

Plain SSH works if you only need to log into the Mac mini, but I switched my remote entry point to Orca because it feels much smoother on a phone or a travel laptop. I can glance at where omp is at, drop in a quick follow-up note, or approve a prompt when it pauses to wait

For commands with external side effects like `git push`, I don't let the AI run them automatically—omp stops and pops up a confirmation prompt. At a keyboard that's one keypress, but when using Orca on my phone I ran into a very real trap:

**When a confirmation prompt appears, do not type `approve` into the input box and send it**

In omp, sending text through the input box counts as interrupting the agent, so instead of approving the command, it cancels and rejects it. To approve a prompt from your phone, you have to send the actual shortcut key—I always use `Ctrl+Q` or `Ctrl+Enter`

<figure class="post-figure">
  <img src="/blog/assets/omp-orca-mac-mini-notes/orca-mobile-approval.webp" alt="Orca mobile approval diagram: when omp pauses on a git push prompt, typing approve is treated as an interrupt and cancels the command, while sending Ctrl+Q or Ctrl+Enter approves and runs it" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>On a phone, don't type a reply to a confirmation prompt—send Ctrl+Q or Ctrl+Enter to approve</figcaption>
</figure>

I also set a rule for myself: don't ask the AI to rewrite `git push` into something like `git -C ... push` just to dodge the rule check and save a keypress. I accidentally bypassed it once, then realized that's basically tearing down my own safety rail. I'd rather just press the shortcut

## How it feels after the switch

With everything running together, the division of labor is clear: omp **coordinates Claude and Codex inside one window**, and Orca **lets me watch progress and approve prompts from my phone**

If you also like tuning your rule files (`AGENTS.md`, global rules, and helper roles) locally on your Mac mini before connecting from elsewhere, replacing "SSH plus hand-written handoff notes" with this combo has one immediate payoff: I finally stopped being the messenger between two AIs

## References

- [Oh My Pi documentation](https://omp.sh/docs)
- [Oh My Pi on GitHub: README (including installation)](https://github.com/can1357/oh-my-pi)
- [Oh My Pi: Authoring subagents](https://omp.sh/docs/subagent-authoring)
- [Oh My Pi: Agents & model roles](https://omp.sh/docs/agents-and-roles)
- [Orca official website](https://www.onorca.dev/)
- [Orca: Mobile companion](https://www.onorca.dev/docs/mobile)
- [Orca: Remote Orca Servers](https://www.onorca.dev/docs/remote-servers)
- [Anthropic: Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use)
