---
schema: blog-post
lang: zh
title: 每天都在用 AI 寫 Code，我到底用了多少 Token？
date: 2026-12-05
summary: 我在靜態個人站加上公開的 AI token 用量頁，記錄用 R2 單檔 JSON 避開後端維護的取捨、Anthropic cacheWrite 造成的統計落差，以及動態更新 sitemap lastmod 時踩到的快取坑
topics:
  - cloudflare
  - astro
  - ai-workflow
  - observability
origin: original
---

每天都在用 AI 寫程式，但我其實不太清楚自己到底燒了多少 token，也不知道主力究竟落在哪些模型上

乾脆在個人網站上加了一個公開的 [AI token 用量頁](/zh-tw/usage)，順便記錄自己的使用習慣

不過這座站是部署在 Cloudflare Workers 上的 Astro 靜態站，我不想為了這個頁面多養一台後端或資料庫，也不想每天為了更新數字就重新 build 整個網站

## 為什麼只用一支 R2 JSON

最後選了最省事的拆法：資料更新跟網站部署完全分開

```text
本機每日排程（彙整與過濾敏感欄位）
        │ 上傳 usage.json
        ▼
Cloudflare R2（TOKEN_USAGE）
        │ Worker 讀取
        ▼
/api/token-usage.json → 瀏覽器端渲染圖表
```

本機排程每天整理一份 `usage.json` 推上 Cloudflare R2，網站本身維持靜態，只讓 Worker 在 `/api/token-usage.json` 直接讀取這支檔案，前端再依資料畫出熱力圖、模型趨勢與 token 類別組成

對外公開的資料邊界也先劃清楚，JSON 裡只留日期、白名單內的模型名稱，以及 `input`、`output`、`cacheRead`、`cacheWrite` 四種 token 數，不包含花費金額、本機路徑或專案名稱

## 跨廠商比較才發現的 cacheWrite 落差

頁面上線後，我盯著數字越看越不對勁，一開始只把 `input + output` 加總當成總用量，結果畫面上的 Claude 累計只有 27M，GPT 卻有 273M，跟我每天主力都在用 Claude 的體感差了十倍

回頭翻原始資料才發現兩家廠商的記帳方式不同：OpenAI 把新送進去的 prompt token 記在 `input`，Anthropic 則會把大量新 prompt token 記在 `cacheWrite`（快取寫入），只加 `input + output` 等於把 Claude 的大半用量直接漏掉

後來我把總量與圖表的共用統計定義改成 `input + output + cacheWrite`，並刻意**不包含 `cacheRead`**，因為快取命中會重複計算大量上下文，放進總量反而會讓數字膨脹失真

<p class="code-caption">src/components/TokenUsage.astro</p>

```js
// Anthropic bills new prompt tokens as cache writes, OpenAI as input:
// count both so providers compare fairly.
const io = (m) => (m.input || 0) + (m.output || 0) + (m.cacheWrite || 0);
```

改完之後，同一份資料裡的 Claude 立刻從 27M 跳到 533M，總算跟實際體感對得上，畫面上也直接標明計算方式是「輸入＋輸出＋快取寫」

## Sitemap 更新時間的小坑

另一個本來沒想到的地方是 `/sitemap.xml` 的 `<lastmod>`，部落格文章的更新時間在 build 時就固定了，但用量頁的資料是靠 R2 每天更新，寫死 build 時間並不準確

所以我改由 Worker 攔截 `/sitemap.xml`，讀取 R2 上 `usage.json` 的實際上傳時間，動態塞進中英文 `/usage` 條目裡

過程中遇到一個容易漏掉的快取問題：爬蟲之前抓過靜態 `sitemap.xml` 會記住 Cloudflare 配的 `ETag`，如果 Worker 直接把原請求轉給靜態資源，靜態檔沒重新部署就會直接回 `304`，跳過塞入 R2 新時間的步驟

解法是在 Worker 裡用新的 `new Request(url)` 重發一個乾淨請求，拿到完整 XML 改寫後，再清掉舊的 `ETag` 與 `Content-Length`，如果 R2 暫時讀不到就退回原本的靜態檔

## 目前的狀態

上線隔天我把導覽列名稱改成更直覺的 `AI token`，後來升級站上 WebMCP 工具時，也順便把這份 JSON 接成 `get_token_usage`，讓瀏覽器裡的 AI 助手可以直接查摘要

這套靜態站配單檔 R2 的做法維護成本很低，沒有資料庫要顧，也不用每天重跑部署

目前比較明顯的限制是更新全靠本機排程，機器離線時頁面上的資料截止日會暫停在上一次上傳，等下次排程重跑再補齊，至於截止日之前沒寫程式的日子就以小圓點標示無資料，先這樣跑著看吧
