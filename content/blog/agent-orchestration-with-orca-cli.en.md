---
schema: blog-post
lang: en
title: "Orca CLI Multi-Agent Setup: Decoupling Workers"
date: 2026-11-27
updated: 2026-12-21
summary: Splitting coordinator and coding AIs lets Antigravity, Claude Code, and Codex share one workflow—explained in three diagrams plus four common pitfalls
topics:
  - orca
  - ai-coding
  - multi-agent
  - worktree
  - cli
origin: original
translation: machine-assisted
---

<figure class="post-figure">
  <img src="/blog/assets/agent-orchestration-with-orca-cli/agent-jumping-meme.webp" alt="Hail the Judge meme with Traditional Chinese caption reading: I like having AI agents jump back and forth, what about it?" width="1200" height="741" loading="eager" decoding="async" />
  <figcaption>"I like having AI agents jump back and forth, what about it?" (AI-generated meme)</figcaption>
</figure>

## A simple question: how is the main AI controlling Orca?

In [[omp-orca-mac-mini-notes|Replacing hand-written handoffs with Oh My Pi and Orca for remote coding]], I wrote about watching AI coding sessions remotely in [Orca](https://orca.dev/).

Since then, I got lazier: I let one "coordinator AI" (usually Antigravity) spin up isolated task folders and delegate coding and review to workers underneath. Once that became routine, two questions came up:

1. What "magic" is the main AI using to control Orca?
2. Could Claude Code, Codex, or another Antigravity session do the exact same thing?

## Only two pieces under the hood: a remote control and plain-text manuals

<figure class="post-figure">
  <img src="/blog/assets/agent-orchestration-with-orca-cli/coordinator-architecture.webp" alt="Architecture diagram showing a Coordinator AI controlling Orca Workbench via orca CLI and plain-text manuals, with separate Task A and Task B folders" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>The coordinator dispatches and closes tabs while worker AIs stay in isolated task folders (AI-generated illustration)</figcaption>
</figure>

There is no hidden API—just two simple building blocks:

- **A text remote control (`orca` CLI)**: any AI allowed to run terminal commands can create isolated folders, open tabs, pick models, and close tabs when finished.
- **Plain-text manuals (skills and rule files)**: short guides explaining how to dispatch tasks plus personal habits like separating coding and review models and capping each task at two tabs.

Keeping them separate means **neither the coordinator nor the coding AI is locked in—you can swap either side anytime.**

## Can Claude Code or Codex act as the coordinator too?

<figure class="post-figure">
  <img src="/blog/assets/agent-orchestration-with-orca-cli/swap-coordinators.webp" alt="Diagram showing Antigravity, Claude Code, and Codex plugging into the same shared orca CLI and plain-text playbook" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>All three tools share the same remote and playbook; only rule loading and sandbox permissions differ (AI-generated illustration)</figcaption>
</figure>

**Yes, with small per-tool tweaks:**

- **Antigravity**: shares the same rules and manuals out of the box.
- **Claude Code**: defaults to `CLAUDE.md`, so you need to link or import the shared manuals and rules.
- **Codex**: reads the shared rules natively, though its stricter default sandbox may block `orca`—usually allowing just the `orca` command is enough without disabling the sandbox.

After a while, the real value is **not being tied to one AI provider**:

- **Follow fresh quota**: when Gemini's quota resets, it can coordinate while Claude or Codex still handle coding and review.
- **Mix and match**: pick whichever tool feels best for planning, long chats, or coding.

To be clear, this is not a "walk away and sleep" factory. I still watch progress and approve risky steps—it just removes the busywork of juggling folders, tabs, and copy-pasted context.

## How other tools solve the same problem

Most recent multi-AI tools share the same foundation: Git's [worktree](https://git-scm.com/docs/git-worktree) feature creates separate folders for one project so separate tasks do not overwrite each other's files. They mainly differ in UI:

| Style | Examples | How it works | Best fit |
| --- | --- | --- | --- |
| **Multi-AI workbenches** | **Orca**, **Paradev (formerly Superset)** | Auto-creates folders, manages multiple tabs and diffs, and lets AIs dispatch to each other | People who like CLI AIs without manual window juggling |
| **Chat-first desktop apps** | **Conductor** | Chat-style window combining task folders, diffs, and merging | People who prefer a visual all-in-one GUI |
| **Terminal-first setups** | **cmux**, **tmux** (with scripts) | Split terminal panes wired together with scripts | Keyboard-first or remote-server workflows |

## Four common pitfalls when running parallel AIs

<figure class="post-figure">
  <img src="/blog/assets/agent-orchestration-with-orca-cli/parallel-pitfalls.webp" alt="2x2 visual grid of four parallel AI pitfalls: Port Collision, Cache Contention, Same-File Edits, and Shared Account" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>Four practical snags that show up quickly once multiple AIs run at once (AI-generated illustration)</figcaption>
</figure>

- **Port collisions**: two tasks starting `localhost:3000` at once will clash; assign a different port per task.
- **Cache contention**: parallel package installs occasionally stall on shared caches; adjust cache settings or stagger installs.
- **Same-file edits**: two tasks touching the same core config still cause merge conflicts; split scope upfront and cap each task at two reused tabs (coding + review).
- **Separate accounts**: separate folders are **not a security boundary**—secrets and accounts are still shared. I use a dedicated GitHub account for AIs so human vs. AI history stays clear, while keeping manual approval on push, merge, and deploy.

## Takeaway

The best part of this setup is portability: the core is just the `orca` remote plus plain-text manuals. Whether Gemini coordinates today or Claude Code or Codex takes over tomorrow, hook up the rules and the workflow keeps running.

## References

- [Orca Documentation](https://orca.dev/docs)
- [Oh My Pi Documentation](https://omp.sh/docs)
- [Claude Code Documentation: Memory and CLAUDE.md](https://code.claude.com/docs/en/memory)
- [Git Documentation: git-worktree](https://git-scm.com/docs/git-worktree)
- [[omp-orca-mac-mini-notes|Replacing hand-written handoffs with Oh My Pi and Orca for remote coding]]
- [DEV.to: Orca: The Agent Development Environment for Running AI Coding Agents in Parallel](https://dev.to/arshtechpro/orca-explained-the-agent-development-environment-for-running-ai-coding-agents-in-parallel-440n)
- [Alex Lavaee: Designing the Multi-Agent Development Environment](https://alexlavaee.me/blog/parallel-agent-sessions-infrastructure-gap/)
- [Reddit r/ClaudeCode: My thoughts on Conductor vs Superset vs cmux](https://www.reddit.com/r/ClaudeCode/comments/1rxwkoz/my_thoughts_on_conductor_vs_superset_vs_cmux_vs/)
