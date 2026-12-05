---
schema: blog-post
lang: zh
title: 把每日 AI Token 用量搬上靜態個人站：從 R2、快取計費差異到 Sitemap
date: 2026-12-05
summary: 在 Astro 靜態個人站加上公開的 AI token 用量頁，記錄為什麼用 R2 單檔 JSON、為什麼 Anthropic 的 cacheWrite 會讓跨模型比較失真，以及怎麼在 Worker 裡給 sitemap 寫上真實的 lastmod
topics:
  - cloudflare
  - astro
  - ai-workflow
  - observability
origin: original
---

最近我在個人網站上加了一個公開的 [AI token 用量頁](/zh-tw/usage)，把平常寫程式用掉的 token 畫成 53 週熱力圖、各模型的每日趨勢折線圖，還有 token 類別組成

起因其實很單純，我每天都在用不同的 AI 工具寫程式，但自己也搞不太清楚到底花了多少量、主力都落在哪些模型上，乾脆直接做成一個公開頁面順便觀察

不過我的個人站是部署在 Cloudflare Workers 上的 Astro 靜態站，我不太想為了這件事多養一台後端或資料庫，也不想每天為了更新數據就重新 build 整個網站

## 為什麼只用 R2 放一支 JSON

最後選了最省事的拆法：資料更新跟網站部署完全分開

```text
本機每日排程（彙整與過濾敏感欄位）
        │ 上傳 usage.json
        ▼
Cloudflare R2（TOKEN_USAGE）
        │ Worker 讀取
        ▼
GET /api/token-usage.json（Cache-Control: public, max-age=300）
        │ 瀏覽器 fetch
        ▼
TokenUsage.astro（53 週熱力圖 + Chart.js 模型趨勢圖 + Token 組成）
```

這樣網站本身還是純靜態的，只有 `/api/token-usage.json` 這條路由由 Worker 讀 R2 的單檔 `usage.json`，這條 API 只開 `GET` 和 `HEAD`，其他方法回 `405`，如果 R2 缺檔就回 `503` 並加上 `Cache-Control: no-store`，避免邊緣快取把錯誤頁面暫存下來

公開資料的邊界我也先劃清楚：JSON 裡只留日期、白名單內的模型名稱，以及 `input`、`output`、`cacheRead`、`cacheWrite` 四種 token 數量，不包含花費金額、本機路徑或專案名稱

前端則交給 `TokenUsage.astro` 在瀏覽器載入後自行渲染，熱力圖用 CSS Grid 模仿 GitHub contribution graph，依每日用量的四分位數著色，趨勢圖用 Chart.js 畫前 6 名模型加「其他模型」，並且用 `MutationObserver` 監聽淺色與深色主題切換時重繪圖表

## 跨廠商比較時才發現的快取計費差異

頁面上線後我看著數字越看越怪，原本只把 `input + output` 加總當成總用量，結果畫面上的 Claude 累計只有 27M，GPT 卻有 273M，跟我實際每天寫程式主力都在用 Claude 的體感差了十倍

回頭翻原始資料才發現問題出在各家廠商記帳的方式不同：OpenAI 會把新送進去的 prompt token 記在 `input`，但 Anthropic 會把大量新 prompt token 記在 `cacheWrite`（快取寫入），只加 `input + output` 等於把 Claude 的大半用量直接漏掉

後來我把整個頁面的共用計算函式改成 `input + output + cacheWrite`，同步套用到頁首累計總量、每日熱力圖、趨勢折線圖和 hover tooltip

<p class="code-caption">src/components/TokenUsage.astro</p>

```js
// Anthropic bills new prompt tokens as cache writes, OpenAI as input:
// count both so providers compare fairly.
const io = (m) => (m.input || 0) + (m.output || 0) + (m.cacheWrite || 0);
```

改完之後，同一份截至 2026-12-02（115 個活躍日）的資料裡，Claude 從 27M 跳回 533M，全站累計總量變成 806.7M，總算跟實際使用體感對得上

至於模型排行則維持四種欄位加總（包含 `cacheRead`），並在畫面標註清楚計算方式是「輸入＋輸出＋快取寫」

## 讓靜態站的 Sitemap 帶上真實更新時間

資料算對了之後，我又想到另一個容易漏掉的細節：這個網站有幫搜尋引擎跟 AI Agent 準備探索入口，如果只加了頁面卻沒補進這些清單，外面根本不會知道它存在

把 `/zh-tw/usage`、`/en/usage` 跟 `/api/token-usage.json` 加進 `llms.txt` 和 `/.well-known/api-catalog` 都很直覺，比較麻煩的是 `/sitemap.xml` 裡的 `<lastmod>`

部落格文章的更新時間在 build 時就決定了，但用量頁的資料是靠 R2 每天更新，寫死 build 時間並不準確

最後我在 Worker 攔截 `GET /sitemap.xml`，同時抓靜態產出的 sitemap 和 R2 的 `head('usage.json')`，用 R2 物件真正的上傳時間動態補上兩個 `/usage` 網址的 `<lastmod>`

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

這裡有個容易漏掉的小坑：爬蟲之前抓過靜態 `sitemap.xml` 時會記住 Cloudflare 配的版本編號（`ETag`），下次來抓會順便問「檔案有變嗎」，如果 Worker 直接把原本的 `request` 轉給靜態資源，靜態檔本身沒重新部署就會直接回 `304`，結果 Worker 根本來不及把 R2 今天剛上傳的新時間塞進去

所以這裡刻意改用 `new Request(url)` 重發一個乾淨請求，確保一定拿到完整 XML，改完後再把舊的 `ETag` 和 `Content-Length` 清掉，另外如果 R2 暫時讀不到或出錯，就直接退回原本的靜態 sitemap，不影響整個網站的索引

## 目前跑起來的樣子

上線隔天，我順手把導覽列上的名稱從原本的「用量 / usage」改成更直覺的 `AI token`，後來升級站上的 WebMCP 工具時，也順便把 `/api/token-usage.json` 接成 `get_token_usage`，讓瀏覽器裡的 AI 助手可以直接查摘要，不用自己去爬圖表

整體來說，靜態站配一支 R2 JSON 的架構維護起來非常輕量，沒有資料庫要顧，也不用為了每天的新數據重跑 CI

目前比較明顯的限制是資料全靠本機排程推送，哪天排程沒跑或機器離線，頁面上的資料截止日就會停在上一次上傳的日期，得等下次排程重跑時再一次補齊，至於截止日之前沒寫程式或沒紀錄到的日子，熱力圖上則會以小圓點標示無資料，對個人紀錄頁來說這樣其實也滿誠實的，就先這樣跑著看吧
