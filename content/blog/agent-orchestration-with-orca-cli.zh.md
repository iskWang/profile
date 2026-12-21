---
schema: blog-post
lang: zh
title: 我喜歡叫 AI Agent 跳來跳去，怎麼樣？
date: 2026-11-27
updated: 2026-12-21
summary: 把指揮官跟寫程式的 AI 拆開後，Antigravity、Claude Code、Codex 都能接手同一套流程，用三張圖看懂原理、跨工具切換跟常見的四個坑
topics:
  - orca
  - ai-coding
  - multi-agent
  - worktree
  - cli
origin: original
---

<figure class="post-figure">
  <img src="/blog/assets/agent-orchestration-with-orca-cli/agent-jumping-meme.webp" alt="九品芝麻官梗圖，字幕寫著：我喜歡叫 AI Agent 跳來跳去，怎麼樣？" width="1200" height="741" loading="eager" decoding="async" />
  <figcaption>我喜歡叫 AI Agent 跳來跳去，怎麼樣？（圖片為 AI 生成）</figcaption>
</figure>

## 一個好奇的問題：主 AI 是怎麼遙控 Orca 的？

之前在[[omp-orca-mac-mini-notes|不用再手寫 handoff 文件：我怎麼用 Oh My Pi 跟 Orca 遠端寫程式]]裡，我寫過怎麼用 [Orca](https://orca.dev/) 遠端盯場

後來我更懶了：直接叫一個「指揮官 AI」（目前常用 Antigravity）幫我開好獨立資料夾，把寫程式跟檢查程式分派給底下的 AI，用順了之後突然好奇兩件事：

1. 主 AI 到底是靠什麼「魔法」控制 Orca 的？
2. 換成 Claude Code、Codex，或再開一個 Antigravity，一樣做得到嗎？

## 背後其實只有兩樣東西：遙控器 + 操作手冊

<figure class="post-figure">
  <img src="/blog/assets/agent-orchestration-with-orca-cli/coordinator-architecture.webp" alt="架構示意圖：指揮官 AI 透過 orca CLI 與操作手冊控制 Orca 工作台，替每個任務開獨立資料夾並分開寫程式與檢查分頁" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>指揮官負責派工跟收尾，底下的 AI 在各自獨立的資料夾裡做事（圖片為 AI 生成）</figcaption>
</figure>

沒有什麼隱藏功能，靠的就兩件很單純的事：

- **文字遙控器（`orca` CLI）**：只要 AI 能在終端機下指令，就能幫每個任務開獨立資料夾、開分頁、指定模型做事，做完再關掉
- **純文字操作手冊（Skills 與規則檔）**：寫清楚什麼時候該怎麼派工，以及我的個人習慣，像是寫程式跟檢查用不同模型、同一個任務最多開兩個分頁

這樣拆開之後，**負責指揮的跟動手寫程式的完全不綁死，想換哪一邊都可以**

## 換成別家 AI 工具當指揮官也行嗎？

<figure class="post-figure">
  <img src="/blog/assets/agent-orchestration-with-orca-cli/swap-coordinators.webp" alt="示意圖：Antigravity、Claude Code、Codex 三種工具都能接上同一套 orca CLI 與純文字操作手冊" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>三種工具共用同一套遙控器與手冊，差別只在各自怎麼讀規則跟開權限（圖片為 AI 生成）</figcaption>
</figure>

**都可以，只是換工具時要順手微調一下規則跟權限**：

- **Antigravity**：共用原本的規則與手冊，直接就能用
- **Claude Code**：預設看自己的 `CLAUDE.md`，要把共用的手冊跟規則接進去
- **Codex**：原生看得懂共用規則，但預設保護環境（沙盒）比較嚴格，呼叫 `orca` 時可能會被擋下來，遇到時通常只要單獨放行 `orca` 指令，不用把整個保護關掉

用了一陣子，我覺得這套做法最實用的點就是**不被綁死在單一家 AI**：

- **看哪家額度剛重置**：例如 Gemini 額度剛滿，就讓它當指揮官拆任務，底下寫程式跟檢查照樣交給 Claude 或 Codex
- **看當下順手程度**：規劃、長對話、寫程式各自挑順手的工具混搭

不過老實說，這不是丟著就能去睡覺的全自動工廠，我還是會在旁邊看進度、碰到重要操作自己按確認，只是省掉以前最煩的開資料夾、切視窗跟複製貼上

## 其他工具怎麼解這個問題？

市面上一堆主打「同時跑多個 AI」的工具，底層幾乎都靠 Git 的 [worktree](https://git-scm.com/docs/git-worktree) 功能——幫同一個專案切出好幾個獨立資料夾，避免不同任務的 AI 同時改檔案互踩，差別主要在操作介面：

| 類型 | 代表工具 | 特色 | 適合誰 |
| --- | --- | --- | --- |
| **多 AI 工作台** | **Orca**、**Paradev（原 Superset）** | 自動切資料夾、管多個分頁與差異檢查，AI 也能互相派工 | 想用原本文字版 AI 工具，但不想手動管視窗的人 |
| **對話框桌面 App** | **Conductor** | 像聊天視窗，把任務資料夾、修改差異跟合併收在一起 | 喜歡圖形化介面的人 |
| **純終端機派** | **cmux**、**tmux**（搭配腳本） | 把終端機切格子，自己用腳本串起多個 AI | 習慣全鍵盤操作或常連遠端電腦的人 |

## 同時放多個 AI 跑，最常踩的四個坑

<figure class="post-figure">
  <img src="/blog/assets/agent-orchestration-with-orca-cli/parallel-pitfalls.webp" alt="四格圖解：同時執行多個 AI 常見的四個坑，包含測試網站搶 port、裝套件互卡、改到同檔案衝突、共用帳號混淆" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>同時放多個 AI 開工時，這四個問題最常碰到（圖片為 AI 生成）</figcaption>
</figure>

- **測試網站搶位子**：兩個任務同時開 `localhost:3000` 一定有一個起不來，幫每個任務分不同編號（port）就行
- **裝套件偶爾互卡**：兩邊同時安裝套件有時會搶電腦共用的暫存資料夾，碰到時調整暫存設定或錯開即可
- **改到同一個檔案**：兩張任務動到同份核心設定，最後合併一樣要解衝突，一開始就把修改範圍切開，每個任務也限制最多開兩個分頁（寫程式 + 檢查）沿用就好
- **帳號一定要跟本尊分開**：切開資料夾**不等於安全隔離**，密碼設定檔跟帳號都還是共用的，我後來乾脆開一個專門給 AI 用的 GitHub 帳號，誰動的手一目了然，推送、合併、部署這些大事一樣留給人按確認

## 結語

這套做法最省心的地方就是「帶得走」：核心靠的只是 `orca` 遙控器加上純文字操作手冊，今天想讓 Gemini 指揮、明天換 Claude Code 或 Codex 接手，把規則接好就能繼續跑

## 參考資料

- [Orca 官方文件](https://orca.dev/docs)
- [Oh My Pi 官方文件](https://omp.sh/docs)
- [Claude Code 官方文件：Memory 與 CLAUDE.md](https://code.claude.com/docs/en/memory)
- [Git 官方文件：git-worktree](https://git-scm.com/docs/git-worktree)
- [[omp-orca-mac-mini-notes|不用再手寫 handoff 文件：我怎麼用 Oh My Pi 跟 Orca 遠端寫程式]]
- [DEV.to：Orca: The Agent Development Environment for Running AI Coding Agents in Parallel](https://dev.to/arshtechpro/orca-explained-the-agent-development-environment-for-running-ai-coding-agents-in-parallel-440n)
- [Alex Lavaee：Designing the Multi-Agent Development Environment](https://alexlavaee.me/blog/parallel-agent-sessions-infrastructure-gap/)
- [Reddit r/ClaudeCode：My thoughts on Conductor vs Superset vs cmux](https://www.reddit.com/r/ClaudeCode/comments/1rxwkoz/my_thoughts_on_conductor_vs_superset_vs_cmux_vs/)
