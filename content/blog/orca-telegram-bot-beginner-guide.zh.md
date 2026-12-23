---
schema: blog-post
lang: zh
title: 用 Telegram 遙控 Mac 上的 Orca Bot：搭配 Agy、Claude、Codex 做出台股小幫手
date: 2026-12-21
updated: 2026-12-23
summary: 紀錄怎麼用桌面版 Agy、Claude 或 Codex 帶你串起 Mac 上的 Orca Bot 與 Telegram，先跑通 Hello World，再接著做出一個會平日收盤自動推播的台股小幫手
topics:
  - ai-agent
  - orca
  - telegram
origin: original
---

最近整理了一套在 Mac 上跑的日常做法：用手機上的 Telegram（或 iMessage、Slack），像傳訊息一樣叫家裡的電腦幫我查資料跟跑排程

這篇記錄我實際在用的架構，整理成給非工程師朋友也能照著做的精簡版，把最麻煩的環境檢查跟設定寫成兩段指令（Prompt），直接貼給桌面版的 **Agy（Antigravity）**、**Claude** 或 **Codex** 帶你一步步做，先跑通 Hello World，再做出一個只查公開行情的「台股小幫手」

## 三個角色的分工

- **Telegram（或 iMessage、Slack）**：你手上的對講機，出門在外傳訊息就能下指令、收結果
- **Orca Bot**：住在你 Mac 裡的總機，收到訊息就轉交給 AI，做完再回傳給你
- **Agy / Claude / Codex**：實際幫你查資料、整理重點、跑排程的 AI 幕僚，三選一就行，之後隨時能換

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/architecture-overview.webp" alt="手機 Telegram、Mac 上的 Orca Bot 與 AI 幕僚（Agy、Claude、Codex）三者雙向串接的運作原理圖" width="1344" height="757" loading="lazy" />
  <figcaption>手機只負責傳話，真正查資料跟跑排程的都在你自己的 Mac 上完成</figcaption>
</figure>

## 開始前先裝好這兩樣（選一個 AI 就夠）

注意要下載「**能操作本機電腦的桌面版或 CLI**」，純網頁版聊天室沒辦法幫你動電腦裡的設定

- **Orca 桌面版（必裝）**：到 [Orca 官網](https://www.onorca.dev/) 下載 macOS 版本
- **AI 工具（三選一先裝好並登入）**：
  - [Google Antigravity（Agy）](https://antigravity.google/)：用 Google 帳號就能登入，入門門檻最低
  - [Anthropic Claude Code](https://code.claude.com/)：適合已有 Claude 訂閱的人
  - [OpenAI Codex](https://openai.com/codex/)：適合已有 ChatGPT 訂閱的人
- **聊天工具**：手機或電腦登入 **Telegram**（本篇主線示範，之後也能改接 iMessage 或 Slack）

## 第一階段：讓桌面版 AI 帶你串接並跑通 Hello World

裝好 Orca 跟其中一款桌面版 AI 之後，不用自己背指令，直接把下面這段 Prompt 貼進桌面版 AI 對話框，讓它一邊檢查電腦、一邊一步步帶你把聊天機器人串起來

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/desktop-ai-setup-flow.webp" alt="貼上一段 Prompt 給桌面版 AI 後，依序完成安裝 Orca 與 Agent CLI、串接聊天 Bot、手機測試 Hello World 的三步驟流程圖" width="1344" height="757" loading="lazy" />
  <figcaption>交給桌面版 AI 一步步檢查環境、引導配對，不用一次面對一堆設定</figcaption>
</figure>

<p class="code-caption">貼給桌面版 Agy / Claude / Codex 的串接指令</p>

```text
請當我的設定助手，帶我把這台 Mac 上的 Orca Bot、Agy / Claude / Codex，以及我常用的聊天工具串起來，直到手機跑通 Hello World。

參考官方文件（需要確認安裝方式或流程時請以這些為主）：
- Orca：https://www.onorca.dev/ 與 https://github.com/stablyai/orca
- Telegram Bots：https://core.telegram.org/bots
- Google Antigravity（Agy）：https://antigravity.google/
- Claude Code：https://code.claude.com/
- OpenAI Codex：https://openai.com/codex/

請照順序帶我做，每次只給 1 到 2 個步驟，等我回「做好了」再進下一步：
1. 檢查這台 Mac 有沒有裝好 Orca（以及 `orca` 指令是否可用），再確認 Agy、Claude Code、Codex 裡是否至少已經有一款安裝並登入；只要有一款可用就直接繼續，不要要求我把三款全裝完，若三款都還沒裝，優先帶我裝用 Google 帳號就能登入的 Agy。
2. 問我想接哪個聊天工具（推薦 Telegram，也支援 iMessage、Slack）。若選 Telegram，一步步帶我去 @BotFather 用 /newbot 拿到 Token，並提醒我直接貼進 Orca 畫面、絕不外流。
3. 幫我確認 Orca Bot 已建立、綁定好預設 AI，並完成本人配對。
4. 給我一句測試訊息，讓我用手機傳給機器人，確認收到回覆才算完成。

互動方式：全程用繁體中文白話說明，避免一次貼大量終端機指令，遇到英文按鈕順手翻譯；要我按「允許／同意」前先用一句話說明在做什麼。
```

如果想自己對照步驟，主線（**Agy ＋ Telegram**）其實就是這四步：

1. **裝好軟體**：打開 Mac 版 Orca，確認 Agy 已用 Google 帳號登入
2. **找 `@BotFather` 領鑰匙（Token）**：在 Telegram 搜尋有藍色官方勾勾的 `@BotFather`，傳 `/newbot`，取好顯示名稱與 `bot` 結尾的英文 ID，複製它給你的那串 **Token**
3. **把鑰匙貼進 Orca**：打開 Orca 左側 **Bots** → 新增 Bot → 預設 AI 選 **Antigravity（Agy）** → 在 Telegram 欄位貼上 Token，照畫面提示完成本人配對
4. **手機實測**：打開自己的 Telegram 機器人傳一句 `哈囉，你現在是用哪一個 AI？`，收到回覆就通了

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/botfather-token-analogy.webp" alt="BotFather 交出 Token 鑰匙給 Mac 上 Orca Bot，旁邊標註鑰匙絕不外流的警告圖解" width="1344" height="756" loading="lazy" />
  <figcaption>Token 就像家門鑰匙，貼進自己的 Orca 就好，萬一外流可回 @BotFather 傳 /token 立刻重發</figcaption>
</figure>

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/botfather-setup-mockup.webp" alt="BotFather 領取馬賽克 Token 與 Orca Bot 設定頁選擇預設 AI、貼上鑰匙的介面示意圖" width="1344" height="756" loading="lazy" />
  <figcaption>介面示意圖：照紅框順序①複製 Token、②選擇預設 AI、③貼上鑰匙完成配對（非真實帳密）</figcaption>
</figure>

### 之後想換成 Claude 或 Codex

隨時都能在 Orca 的 Bot 設定裡更換預設 Agent，原本配對好的 Telegram 不用重設

| AI 工具 | 對應帳號 | 切換方式 |
| --- | --- | --- |
| **Agy（Antigravity）** | Google 帳號 | Bot 設定選 `Antigravity`（入門門檻最低） |
| **Claude（Claude Code）** | Claude 訂閱 | 本機登入 Claude Code 後，Bot 設定改選 `Claude` |
| **Codex** | ChatGPT 訂閱 | 本機登入 Codex 後，Bot 設定改選 `Codex` |

## 第二階段：再丟一段 Prompt，做出台股小幫手

我自己平常在 Mac 上就是用 Orca Bot 配平日排程在追蹤台股，這裡整理成不綁券商帳號、只查公開行情與新聞（像是證交所公開資訊或 Yahoo Finance）的精簡版，避免直接授權下單介面以降低誤操作風險，適合日常盤後整理

把下面這段 Prompt 貼給桌面版的 **Agy、Claude 或 Codex**，先把前三行改成你的 Bot 名稱與自選股（示範只放常見的 `2330` 與 `0050`）：

<p class="code-caption">貼給桌面版 Agy / Claude / Codex 的「台股小幫手」建置指令</p>

```text
請幫我用這台 Mac 上的 Orca Bot 建立「台股小幫手」，不接任何券商帳號或下單工具，只查公開行情與新聞（例如 TWSE 證交所公開資訊或 Yahoo Finance）。

【請先改成你自己的資料】
- 我的 Orca Bot 名稱：my-assistant
- 我的自選股清單：2330 台積電、0050 元大台灣50
- 每日推播時間：週一到週五 14:00（台北時間 Asia/Taipei）

請依序幫我完成：
1. 用 `orca bot list` 確認我的 Bot 存在且已配對（找不到就列出清單問我）。
2. 在 Bot 讀得到的資料夾建立 `tw-stock-watchlist.md` 存上述自選股，並記住之後我在聊天室說「新增／移除某檔股票」時直接更新這份檔案。
3. 設定回覆規則：問台股代號或公司名時，用手機好讀的繁體中文條列「收盤／參考價與漲跌幅、2 到 3 點近期重點新聞、資料來源與時間（僅供參考，非投資建議）」，查不到就誠實說，不可編造數字。
4. 用 `orca automations create` 建立排程（綁定 `--bot`、設定 `--runs-in new` 與 `--results-to owner`）：每個交易日台北時間 14:00 讀取 `tw-stock-watchlist.md`，若遇休市簡短回報或略過，開盤日則整理收盤參考價與重點新聞送到我的聊天室。

建好後請用 `orca automations list` 與 `orca automations show` 確認時區與下次執行時間（`nextRunAt`）對應台北時間 14:00，再用 `orca automations run` 手動試跑一次確認聊天室收得到推播，最後給我兩句手機測試指令。過程中需要我按允許時，先用一句白話說明。
```

建好後建議實際驗收這三件事，確認查詢、檔案更新與定時推播都有照預期跑起來：
- 手機傳：`2330 今天怎麼樣？幫我整理重點`
- 手機傳：`幫我確認目前的自選股清單，並測試加一檔再移掉`
- 隔一個交易日下午 14:00 確認排程有準時自動觸發並送到手機（手動試跑只能測通推播路徑，交易日自然觸發才能確認定時生效，至於國定假日休市處理則需等實際遇到休市日再確認）

<figure class="post-figure">
  <img src="/blog/assets/orca-telegram-bot-beginner-guide/telegram-stock-demo-mockup.webp" alt="手機 Telegram 隨問隨答查詢 2330 與 14:00 收盤自動推播 2330、0050 摘要的對話示意圖" width="1344" height="756" loading="lazy" />
  <figcaption>對話示意圖：左邊是隨時在手機查個股，右邊是平日 14:00 自動推播的自選股摘要（數值僅為教學範例）</figcaption>
</figure>

## 上路前三個提醒

- **Mac 不能休眠**：Orca Bot 跑在自己電腦裡，休眠或斷網就會暫時失聯，Mac mini 建議在系統設定開啟「顯示器關閉時防止自動睡眠」並插電運行
- **Token 絕不外流**：截圖或分享設定時務必遮掉 BotFather 給的 Token，不小心漏掉就回 `@BotFather` 傳 `/token` 立刻重發
- **公開行情僅供參考**：免綁券商的做法適合盤後整理與看新聞，價格可能有延遲、AI 偶爾也會抓到舊來源，實際下單請以券商 App 為準

## 補充：地端 Agent 與各家雲端 AI Agent 差在哪

除了像這篇把 Agent 跑在自己電腦裡（**地端 Agent**），現在幾家主流廠商也都推出了主動式個人**雲端 AI Agent**，直接開網頁或官方 App 就能在背景替你跑任務：

- **Anthropic — [Claude Duet](https://claude.com/product/claude-duet)**：主動式工作型雲端 Agent，會在你離開時於雲端環境持續推進任務，碰到寄信、付款等重要動作前再請你確認
- **OpenAI — [ChatGPT dot](https://chatgpt.com/zh-Hant/dots/)**：內建於 ChatGPT 的常駐型個人 AI 助理，擁有獨立雲端環境，能跨工作與日常排程主動跟進並回報
- **Google — [Gemini agent](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/)**：整合在 Gemini App 的主動式個人助理，深度串接 Gmail、日曆等 Google 生態系，能在同一對話串裡背景處理跨 App 任務
- **Meta — [Muse](https://muse.ai/)**：Meta 的個人雲端 AI Agent，為每位使用者提供專屬雲端電腦，負責處理日常行程、消費比價與個人事務

兩邊的取捨主要在「電腦要不要開著」跟「資料進出有多可控」：

| 比較項目 | 地端 Agent（本篇的 Mac + Orca Bot） | 雲端 AI Agent（Claude Duet / dot / Gemini agent / Muse 等） |
| --- | --- | --- |
| **電腦要不要開著** | 需要開機、連網、不能休眠 | 不用，關機或只用手機也能繼續跑 |
| **讀取本機檔案與軟體** | 可以直接讀寫你開放的本機資料夾與工具 | 主要在廠商雲端環境裡執行，預設碰不到你電腦裡的檔案 |
| **資料進出與隱私界線** | 檔案留在本機，可依各工具的資料夾與權限設定縮小存取範圍、在執行前確認指令（並非預設完整隔離，且推論時送出的對話與檔案內容仍會傳給雲端模型） | 執行環境與資料都在廠商雲端，較難逐檔觀測資料進出授權，但在預設未授權本機連線的情況下，也碰不到你本機硬碟的其他檔案 |
| **串接個人聊天軟體** | 自由度高，可直接接自己的 Telegram / iMessage / Slack | 多半綁定自家網頁或 App 介面 |
| **適合什麼人** | 想用常用聊天軟體遙控電腦、整合本機檔案與日常排程 | 不想顧電腦開機、主要處理雲端服務或日常跨 App 事務 |

如果你的需求是想在 Telegram 裡養一隻「能讀指定本機檔案、每天定時推播」的私人助理，地端配 Orca Bot 會很順手，若出門電腦一定關機、也不需要碰本機檔案，直接用各家的雲端 Agent 會更省心

## 參考資料

- 進階續集：[[twstock-bot-fast-snapshot|幫台股小幫手加速：不降模型強度，把查價與新聞壓進 1 秒內]]
- [Orca 官方網站](https://www.onorca.dev/)
- [Orca GitHub 專案頁](https://github.com/stablyai/orca)
- [Telegram Bots 官方說明（BotFather）](https://core.telegram.org/bots)
- [Google Antigravity（Agy）官方網站](https://antigravity.google/)
- [Anthropic Claude Code 官方網站](https://code.claude.com/)
- [OpenAI Codex 官方網站](https://openai.com/codex/)
- [Anthropic Claude Duet 官方網站](https://claude.com/product/claude-duet)
- [OpenAI ChatGPT dot 官方網站](https://chatgpt.com/zh-Hant/dots/)
- [Google Gemini agent 官方介紹](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/)
- [Meta Muse 官方網站](https://muse.ai/)
