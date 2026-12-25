---
schema: blog-post
lang: zh
title: Oh My Pi 與 Orca 遠端寫程式：不用再手寫 handoff 交接
date: 2026-10-30
updated: 2026-12-25
summary: 以前出門連回家裡的 Mac mini 寫程式，想讓兩個 AI 輪流幫忙都要自己整理交接筆記，改用 Oh My Pi 搭配 Orca 後，分工跟手機按確認終於能留在同一個工作流裡
topics:
  - omp
  - orca
  - ai-coding
origin: original
---

<aside class="post-callout post-callout--warning">

**警語：** Anthropic 官方不允許第三方工具拿 Claude 訂閱方案（Free、Pro、Max）的登入憑證來送出請求，也不允許第三方開發者收集、儲存或中介 Claude.ai 的憑證或 session token，登入必須走 Anthropic 自己的流程，官方文件在 <a href="https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use">Legal and compliance 的 Authentication and credential use</a>，下面只是我個人的使用紀錄，請先確認自己的帳號和服務條款，再決定要不要這樣用

</aside>

## 以前卡在哪裡：自己當兩個 AI 的傳話筒

我很常在外面用筆電或手機，連回家裡的 Mac mini 寫程式

以前的做法很直接，就是開一般的 SSH 遠端連線回家，在終端機裡同時開 Claude Code 跟 Codex 兩個 AI 工具，因為我習慣讓不同模型各司其職，像是請一個看架構或調前端畫面，另一個負責寫功能或幫忙檢查程式碼

問題是這兩個工具各自獨立，看不到對方剛剛聊過什麼，所以只要工作要換手，我就得自己動手做兩件事：

1. 先請前一個 AI 把目前的進度跟背景整理成一份交接筆記（handoff 文件），存進專案裡
2. 切到另一個視窗，把筆記路徑貼給下一個 AI，叫它接著做

偶爾一兩次還好，每天這樣切來切去，就會覺得自己像個人肉傳話筒，我真正想要的其實不是再多裝一個工具，而是有一個統一的對話視窗，能同時叫不同模型來幫忙，交接也留在同一個地方

後來找到的解法，就是用 [Oh My Pi](https://omp.sh/docs)（以下簡稱 omp）搭配 [Orca](https://www.onorca.dev/)

<figure class="post-figure">
  <img src="/blog/assets/omp-orca-mac-mini-notes/before-after-handoff.webp" alt="前後流程對照圖：左邊是以前用 SSH 連回 Mac mini，手動在 Claude Code 與 Codex 之間存交接筆記，右邊是改用 Orca 連到同一個 omp 主對話視窗，自動派工給不同模型並收回結果" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>以前要自己在兩個終端機之間貼筆記交接，換成 Orca 加 omp 後，只需要對同一個主視窗說話</figcaption>
</figure>

## 用 omp 統一派工：只對一個視窗說話，寫跟審分開來

換成 omp 之後，最有感的改變就是**不用再自己搬運對話脈絡**，平常我只要跟同一個主視窗講話就好，遇到需要不同專長的工作，omp 會直接把任務派給對應的 AI 助手（subagent），等它跑完再把結果帶回主對話

做法其實滿單純，omp 可以直接在設定檔（`config.yml` 裡的 `modelRoles`）幫通用的 `task`（一般實作）和 `scout`（翻找檔案）指定模型，我目前把 `task` 交給 OpenAI Codex 的 GPT-6 Luna，需要規劃方向的 `plan` 和深度思考的 `slow` 則用 Claude Opus 5.5（high）

除此之外，我還在 `~/.omp/agent/agents/` 底下放了五個自訂的 Markdown 角色檔，把「動工前看架構」、「動到重要底層的實作」、「調前端畫面」跟「最後把關檢查」拆給不同模型負責：

| Subagent | 負責的事情 | 模型 |
| --- | --- | --- |
| `codex-architect` | 唯讀，動工前先看模組邊界與架構風險，不直接改 code | GPT-6 Astra（low） |
| `high-risk-implementer` | 動到公開介面、共用狀態、權限這類高風險的實作 | GPT-6 Astra（high） |
| `high-risk-implementer-sonnet` | 上一個角色的對照組，只在做模型 A/B 比較時用 | Claude Sonnet 5 |
| `designer` | 前端版面與 UI 調整 | Claude Sonnet 5.5 |
| `claude-reviewer` | 唯讀，實作完成後做獨立的 code review | Claude Opus 5.5（high） |

<figure class="post-figure">
  <img src="/blog/assets/omp-orca-mac-mini-notes/omp-subagent-roles.webp" alt="omp 多模型分工圖：從 omp 主對話視窗依任務分派給一般實作、看架構、前端調整與需先確認的高風險實作，最後統一交給唯讀的 claude-reviewer 獨立檢查" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>在同一個 omp 主視窗裡把寫程式、高風險煞車點跟獨立檢查拆開來</figcaption>
</figure>

這樣切開來跑，有兩個滿實際的好處：

- **寫程式跟檢查的不是同一個模型**：Codex 寫完的東西交給 Claude Opus 來看（或是反過來），比叫同一個模型自己找自己寫的盲點有效得多
- **高風險改動有明確的煞車點**：一般小改動就讓 `task` 直接處理，但只要會動到底層介面或權限設定，規則裡會強制先停下來問我，等我點頭同意才會交給 `high-risk-implementer`

## 遠端換成 Orca：手機上看進度，還有按確認的坑

分工的問題解決了，剩下就是「人不在電腦前，要怎麼看著它跑」

如果只是想連回 Mac mini，原本的 SSH 其實就能用，但我把遠端入口換成 Orca，主要是因為在手機或外面的筆電上用起來順手得多，隨時能看 omp 目前做到哪一步、臨時補一句指示，或是在它停下來等確認時按一下放行

像是 `git push` 這種會影響外部環境的指令，我不會讓 AI 全自動執行，而是設定成讓 omp 跳出確認框等我點頭，人在電腦前按個鍵就過了，但在手機上透過 Orca 操作時，我踩過一個很實際的坑：

**看到確認框時，千萬不要在輸入框裡打 `approve` 送出**

在 omp 的設計裡，你在輸入框打字送出會被當成「使用者插話打斷（interrupt）」，結果不是同意放行，而是直接中斷並拒絕這條指令，想在手機上同意確認框，得送出對應的快捷鍵，我目前固定用 `Ctrl+Q` 或 `Ctrl+Enter`

<figure class="post-figure">
  <img src="/blog/assets/omp-orca-mac-mini-notes/orca-mobile-approval.webp" alt="Orca 手機確認快捷鍵示意圖：當 omp 停在 git push 確認框時，打 approve 送出會被當成插話中斷而取消指令，必須送出 Ctrl+Q 或 Ctrl+Enter 才會放行" width="1344" height="896" loading="lazy" decoding="async" />
  <figcaption>在手機上遇到確認框別直接打字回覆，送出 Ctrl+Q 或 Ctrl+Enter 才是真的同意</figcaption>
</figure>

另外，我也替自己定了一條規矩：不要為了少按一次確認，就叫 AI 把 `git push` 改寫成 `git -C ... push` 之類的寫法來閃過規則檢查，以前不小心繞過一次，後來想想這樣等於親手拆掉原本設好的安全欄杆，寧可乖乖按快捷鍵放行

## 換完之後的體感

整套用下來，兩個工具的分工很清楚：omp 負責**在同一個視窗裡調度 Claude 跟 Codex**，Orca 負責**讓我用手機隨時盯場跟按確認**

如果你跟我一樣，習慣先在家裡的 Mac mini 把規則檔（`AGENTS.md`、全域規則、各個助手角色）調好，出門再連回來做事，把「SSH 加手寫交接筆記」換成這套組合，最有感的差別就是終於不用再當兩個 AI 之間的傳話筒了

## 參考資料

- [Oh My Pi 官方文件](https://omp.sh/docs)
- [Oh My Pi GitHub：README（含安裝方式）](https://github.com/can1357/oh-my-pi)
- [Oh My Pi：Authoring subagents](https://omp.sh/docs/subagent-authoring)
- [Oh My Pi：Agents & model roles](https://omp.sh/docs/agents-and-roles)
- [Orca 官方網站](https://www.onorca.dev/)
- [Orca：Mobile companion](https://www.onorca.dev/docs/mobile)
- [Orca：Remote Orca Servers](https://www.onorca.dev/docs/remote-servers)
- [Anthropic：Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use)
