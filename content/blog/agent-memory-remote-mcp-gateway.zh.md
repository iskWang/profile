---
schema: blog-post
lang: zh
title: agentmemory MCP Gateway：把本機記憶接上 Claude 與 ChatGPT
date: 2026-11-06
updated: 2026-12-15
summary: 想讓網頁版 Claude 跟 ChatGPT 也能讀寫終端機裡的 agentmemory，又不想多管一條連線，最後沿用原本的公開網址，由自建 gateway 分流到 Obsidian 與 agentmemory，並用白名單只留四個記憶工具
topics:
  - mcp
  - agentmemory
  - omp
  - claude
  - chatgpt
  - cloudflare
origin: original
vault_path: 30_Resources/AI/Agent 工作流/omp 記憶共用到 Claude 與 ChatGPT 網頁：遠端 MCP 可行性調查.md
---

## 想把所有 Agent 的記憶統一起來

這篇想做的事很單純：把平常在用的 AI 記憶統一起來，不管在電腦、筆電還是手機上都能共用，同時靠 Cloudflare Tunnel 跟 Cloudflare Access 做門禁，不讓外人直接連進家裡的機器

原本的狀態跟痛點大概是這樣：

- **電腦裡已經打通**：家裡 Mac mini 上的終端機 AI（omp、Claude Code、Codex）都共用同一套 [agentmemory](https://github.com/rohitg00/agentmemory)，踩過的坑或專案習慣記進去後，換別的工具接手都查得到
- **離開電腦就斷鏈**：出門用手機或筆電開 Claude.ai、ChatGPT 聊事情時，這些記憶全用不到，背景常得從頭講一遍
- **有現成做法可以照抄**：之前在[[obsidian-remote-mcp-cloudflare-access|把家裡的 Obsidian 接上雲端 AI：一次 Cloudflare Access 的踩雷紀錄]]裡，已經把家裡的 Obsidian 筆記接給網頁版 AI，這次就照同樣做法把共用記憶也接出來

## 要接哪一套記憶，跟為什麼不能直接開出去

看了一下電腦裡的設定，omp 其實有兩套記憶：

1. **Mnemopi**：omp 內建記憶（在 `~/.omp/agent/config.yml`），只給終端機自己用，外面連不進去
2. **agentmemory**：獨立跑在本機的記憶服務（v0.9.28），有對外介面，也是幾個 AI 工具真正共用記憶的地方

要接出去的對象很明確是 `agentmemory`，但動手前馬上撞到三個卡關點：

- **連線方式不合**：官方工具只能在電腦裡自己對講（stdio），網頁版 Claude 或 ChatGPT 連不到
- **完全沒設密碼**：本機介面（`127.0.0.1:3113`）沒有密碼或驗證，直接開出去等於門戶大開
- **功能太多又危險**：我這台實機列出來有 58 個工具，包含匯出全部資料、刪除記憶、跨機同步、改系統設定等危險操作；全塞給網頁 AI 不只會吃掉大量對話空間，萬一 AI 手滑刪資料也很麻煩

## 方案取捨：合進同一個入口，加一層轉接站

原本想過三種做法：

- **幫 agentmemory 另外開一個連線網址**：最直接，但 Claude 跟 ChatGPT 都要各管兩條連線、多管一組登入授權，手機上用起來太瑣碎（而且 Claude Free 方案本來就只能加一條自訂連線）
- **定時匯出成 Obsidian 筆記，靠原本的筆記連線讀**：不用多一條連線，但只能單向看，網頁聊出的結論寫不回去，也少了原本好用的語意搜尋
- **沿用原本的公開網址，改由轉接站（`mcp-gateway`）分流**：最後選這個。對外只留原本那一個網址，後面由自己寫的轉接站負責分流、轉換呼叫跟過濾工具

這套做法不綁定 Obsidian，單獨只接 `agentmemory` 也完全能跑，把它們合在一起純粹是因為原本那套已經架好、懶得再多管一條

改完後的路徑長這樣：

```text
Claude / ChatGPT
   │ 加密連線＋登入驗證（Cloudflare Access，只放行本人信箱）
   ▼
cloudflared tunnel: mcp.example.com
   ▼
mcp-gateway 127.0.0.1:3012（再驗一次通行證與信箱，並把 MCP 工具轉送到對應本機介面）
   ├─ Obsidian MCP 127.0.0.1:3010 → 12 個筆記工具，原樣轉送
   └─ agentmemory（本機介面，例如這台跑在 127.0.0.1:3113）→ 白名單：只放行 4 個工具
        memory_smart_search、memory_recall、memory_lesson_recall（讀）
        memory_save（寫）
```

轉接站做的事不多，核心就三件：

1. **合併工具清單**：把 Obsidian（12 個）跟記憶工具（4 個）合成同一份清單給網頁 AI 用
2. **只開白名單**：`agentmemory` 的 58 個工具只放行 4 個（3 讀 1 寫）；刪除、匯出、跨機同步這些不只從清單藏起來，就算外面硬呼叫也會直接被轉接站擋掉
3. **雙重驗身分**：外層有 Cloudflare Access 擋人，轉接站收到請求還會再驗一次它核發的通行證（JWT），確認信箱真的是本人

### 串接跟實測踩到的細節

實際接上去測完，有幾個容易踩的坑順手記下來：

- **一邊掛掉不能拖另一邊下水**：後面兩個服務要分開檢查；就算哪天 Obsidian 剛好在重啟或短暫掛掉，也不能整支報錯、害 `agentmemory` 跟著不能用
- **錯誤訊息要讓 AI 看得懂（但不能洩密）**：第一版只要後面出錯，我都一律回「操作失敗」，結果 AI 分不清是斷線還是檔名打錯；改成把常見錯誤轉成清楚的公開原因（未知錯誤仍回通用訊息），AI 才知道怎麼自己修正
- **網頁端刪不了筆記（先不處理）**：Obsidian 刪筆記前會跳出二次確認，我的轉接站沒幫忙轉送這步，所以網頁刪筆記會直接失敗。平常在手機或網頁也沒什麼刪檔需求，就先放著；不過這不算真正的安全鎖（寫入工具一樣能把筆記覆寫清空），真正的保險還是每天的備份快照
- **各家平台實際支援度跟文件不太一樣**：
  - **Claude**：Free、Pro、Max 都能加遠端 MCP（Free 上限 1 個）；連線是從 Anthropic 雲端打進來，Cloudflare Access 要開 Managed OAuth 讓它能自動走完驗證流程（不要為了連線對整個網域開 Bypass）
  - **ChatGPT**：寫這篇時用自己的 **Plus** 帳號走舊 Obsidian 連線實測已經能建筆記，跟當時官方文件寫的方案限制有落差，還是自己測比較準（走新 gateway 則還沒用 ChatGPT 測過）
  - **Gemini**：上次測在 OAuth 動態用戶端註冊（DCR）就卡住、原因不明，這次沒重測
- **存成「事實」，查出來變「決定」**：實測存一筆標記成 `fact`（事實）的記憶，查回來卻顯示成 `decision`（決定）；確認轉接站沒動過資料，也不影響搜尋，就沒繼續追

## 驗收上線、目前狀態與心得

上線前先用自己簽的假通行證在電腦裡模擬 Cloudflare Access，確認沒問題才切流量：

- **門禁測試**：沒帶通行證、拿假通行證或信箱不對全擋掉（401），Host 不對也擋掉（403）
- **白名單與防呆**：工具清單固定 16 個（Obsidian 12 + 記憶 4），刻意呼叫藏起來的刪除工具會直接被擋；模擬 Obsidian 掛掉時，記憶工具照常運作
- **本機讀寫測試**：透過轉接站各存再讀回一筆隨機測試字，確認沒問題後清掉
- **正式上線實測**：把 Cloudflare Tunnel 改指到轉接站 port，回 claude.ai 重連（出問題改回原本 port 就能退回）；在對話框叫 Claude 記一組測試字，成功寫進 `memory_save`，再請它搜關鍵字，第一筆就撈回來，測完再從本機清掉

目前的狀態跟風險取捨：

- **已打通**：終端機裡的 AI 跟網頁版 Claude 已經共用同一份 Obsidian 筆記跟 `agentmemory`（omp 內建自動回想的 Mnemopi 仍只在終端機裡）
- **還沒測**：手機 App 跟 ChatGPT 走這個新轉接站還沒實際測過
- **接受的風險**：網頁 AI 可以搜到全部記憶，裡面難免有本機路徑或內部網址；白名單能擋掉沒核准的危險工具，擋不住「讀」，也擋不住已開放寫入工具的覆寫，這點評估後決定接受

原本做這個轉接站只是懶得多管一條網址，跑起來後反而覺得最大好處是多了這層過濾，把不該給網頁碰的危險工具跟多餘雜訊直接擋在門外

## 給 Agent 的實作方式

想在自己電腦也架一套（單接 `agentmemory`，或跟原本的本機 MCP 合併都行），**不用自己先改裡面的參數**，直接把下面整段貼給 Claude Code、Codex 或 omp 就好

裡面的 `mcp.example.com`、`3012`、`3113`、`you@example.com` **都只是舉例**，Prompt 已經要求 Agent 先主動問你、幫你定好自己的參數再動手；Cloudflare 端也附上官方文件，讓 Agent 帶你用最小權限設定，不用開過高權限的 API Key

```markdown
請幫我在這台機器上做一個本機 MCP 轉接站（支援網頁端連線的 Streamable HTTP），把本機的 agentmemory（以及可選的其他本機 MCP）整合成單一入口，並協助我接上 Cloudflare Tunnel 與 Cloudflare Access 給 Claude.ai / ChatGPT 使用。

### 第一步：先檢查本機，再主動問我定義參數（以下數值只是舉例，不要直接照抄）
動手前，先檢查我本機目前的 `agentmemory`、既有 MCP 與 `cloudflared` 設定（注意：盤點時不要把任何 Token 或密鑰印在對話或日誌裡），再逐項向我確認：
- 轉接站要開在哪個本機 port（固定只綁 `127.0.0.1`，port 舉例：`3012`）
- `agentmemory` 目前跑在哪個本機 port 與介面（舉例：我這台是 `127.0.0.1:3113`，但依版本與設定可能是不同 port 或本機 REST API / stdio MCP，請先實測確認實際介面並只限本機監聽、沒對區網開放）
- 要不要合併其他既有本機 MCP（舉例：`127.0.0.1:3010`，沒有就只接 `agentmemory`）；若要合併，先列出它的工具清單讓我逐一確認要開放哪些
- 提醒並向我確認資料可見範圍：放行 4 個記憶工具代表網頁 AI 可以搜尋全部可見記憶，也能寫入共用記憶
- 對外完整 MCP 網址與路徑（舉例：`https://mcp.example.com/mcp`）
- Cloudflare Access 資訊：Team Domain（舉例：`your-team.cloudflareaccess.com`）、允許登入的本人信箱（舉例：`you@example.com`），以及 **Application Audience（AUD）Tag**（不是 API 的 Application ID；若還沒建 Access App，標記為建立後取得）

### 第二步：協助操作 Cloudflare 平台（嚴守最小權限，不要開高權限 API Key）
請照以下官方文件協助我設定公開服務 Tunnel、Access 門禁與 Managed OAuth：
- Cloudflare Tunnel（公開服務）：https://developers.cloudflare.com/tunnel/
- Cloudflare Access Managed OAuth：https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/managed-oauth/
- 驗證 Access 通行證（JWT）：https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
- 建立最小權限 API Token：https://developers.cloudflare.com/fundamentals/api/get-started/create-token/
- API Token 權限對照表：https://developers.cloudflare.com/fundamentals/api/reference/permissions/

操作原則：
- **絕對不要**要求 Global API Key，或整個帳號的全權限 API Token。
- **預設優先引導我在 Cloudflare 網頁後台手動點選**（建立或調整 Tunnel、開 Access 應用程式、只放行本人信箱、開啟 Managed OAuth），這樣完全不用開 API Token。
- 如果我希望你用 API / CLI 幫忙操作，請只對這次**確實會修改**的資源逐項列出最小權限（沒有要改的 Tunnel、DNS 或規則就不要開對應寫權限；注意 `Cloudflare Tunnel` 與 `Access: Apps and Policies` 屬帳號層權限，選單一網域只會限縮該網域的 `DNS` 權限；若只是幫既有 Access App 開 Managed OAuth，優先用較窄的 `Access: Apps Write`，並先讀取原設定、保留既有欄位再更新）。
- 所有 API Token 與 `cloudflared` Tunnel token 都由我在本機私下設定環境變數或設定檔，**不要叫我貼進對話，也不要寫進程式碼、git 或印在輸出與日誌裡**；你只檢查環境變數是否存在即可。一次性管理 API Token 設短效期限，做完後提醒我撤銷（運作中的 Tunnel 憑證另外管理）。
- **Access 門禁規則**：由 Managed OAuth 保護實際 MCP 端點，未登入的非瀏覽器連線應收到帶 `WWW-Authenticate` 的 `401`，並能從 `/.well-known/oauth-authorization-server` 取得驗證資訊；**絕對不要**為了讓探索通過而對整個網域或 MCP 路徑加 Bypass。

### 第三步：轉接站的功能與安全要求
1. **只綁本機介面**：轉接站必須只監聽 `127.0.0.1`，這個 MCP hostname / path 的公開 Tunnel 路由最後只指向這個轉接站（不要動到同一個 Tunnel 上其他服務的路由），也不要直接把後端服務暴露出去。
2. **嚴格白名單與單一對照表**：
   - `agentmemory` 只開放 4 個工具：`memory_smart_search`、`memory_recall`、`memory_lesson_recall`（讀）與 `memory_save`（寫）；其餘（刪除、匯出、跨機同步等）不只從清單藏起來，外面硬呼叫也要在轉接站直接擋掉。
   - 若有合併其他本機 MCP，使用同一份「核准工具名稱 → 指定後端與工具」對照表來產生清單與轉送呼叫，拒絕撞名與未經我確認的工具。
3. **雙重驗證與來源檢查**：
   - 驗證 Cloudflare Access 送來的 `Cf-Access-Jwt-Assertion` 標頭：從預設 Team Domain 的 `/cdn-cgi/access/certs` 取公鑰、依 `kid` 驗簽（限 `RS256` 並支援金鑰輪替），核對 `iss`、`aud`（AUD Tag）、必填且未過期的 `exp`、存在時的 `nbf`，最後才比對已驗簽的 `email`；驗證失敗一律回 `401`，正式設定絕不信任測試金鑰。
   - 同時檢查 `Host` 與 `Origin`：Host 不符或帶有不受信任的 `Origin` 一律回 `403`（保留合法非瀏覽器客戶端未送 `Origin` 的情形）。
4. **故障隔離**：每個本機服務分開檢查與連線；其中一個掛掉或重啟時，不能影響其他服務的工具清單與使用。
5. **安全地回傳錯誤原因**：把後端常見的業務錯誤（例如找不到筆記、參數不合法）映射成固定的公開錯誤訊息讓模型能自己修正，未知錯誤仍只回通用失敗；不要把後端原文（可能夾帶授權標頭、憑證、請求參數、筆記內容或堆疊）直接透傳出去。
6. **保留退路**：如果我原本已有 Cloudflare Tunnel 指向舊的 MCP，先保留原本設定方便回退，等本機測完再由我確認切換。

### 第四步：驗收測試（請寫自動測試並實際跑過）
- **本機門禁測試**（用自簽測試憑證模擬）：無通行證、假簽章、錯 `iss`、同團隊其他 App 的 `aud`、缺少 `exp`、已過期、`nbf` 尚未生效、未知 `kid`、錯信箱全回 `401`；模擬金鑰輪替後換成新的合法 `kid` 仍能通過；錯 `Host` 或「`Host` 正確但 `Origin` 不受信任」回 `403`；並確認正式設定不接受測試金鑰。
- **切換前本機監聽與預計路由檢查**：確認轉接站與任何 TCP 後端服務都只綁 loopback（沒對區網開放；純 stdio 後端則確認沒有對外監聽的 socket），並先列出預計只修改「這個 MCP hostname / path」的 Tunnel 路由變更，**等我點頭確認後才實際套用切換**。
- **白名單、故障隔離與錯誤防洩漏**：確認工具清單只出現核准工具，刻意呼叫被藏起來的記憶刪除或匯出工具會直接被擋；若有合併多個服務，模擬其中一個斷線時，另一個仍正常；模擬後端回傳含敏感字串的未知錯誤時，確認不會原樣洩漏出去。
- **本機讀寫與精確清理**：透過轉接站用 `memory_save` 存一筆隨機測試字、記下回傳的測試資料 ID，再用 `memory_smart_search` 搜回來；測完從本機依該 ID 精確清除測試資料（**不要**為了清理把刪除工具加回公開白名單）。
- **上線後外網驗證（負向＋正向）**：經我同意切流量後，先確認該 MCP hostname / path 的 Tunnel 路由只指向新轉接站，用未登入請求測公開 MCP 網址，確認 Cloudflare edge 回帶 `WWW-Authenticate` 的 `401`（不是 `302` 導向 HTML 登入頁），且 `/.well-known/oauth-authorization-server` 回傳正常；接著由我從目標客戶端（Claude.ai / ChatGPT）完成登入並列出工具——若只驗讀取，先在本機新建一筆隨機測試記憶並記下 ID，再用 `memory_smart_search` 核對搜回該字串；若驗完整讀寫，由客戶端先 `memory_save` 再搜回核對；兩種流程測完皆從本機依該 ID 清理，並分別記錄各客戶端結果，才算上線完成。

### 執行節奏
先完成第一步的環境檢查與參數確認，給我一份簡短實作計畫與預計檔案位置，等我點頭後再開始寫程式。
```

## 參考資料

- [agentmemory GitHub 儲存庫](https://github.com/rohitg00/agentmemory)
- [Claude Help Center: Get started with custom connectors using Remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)
- [OpenAI Help: Connecting custom MCP servers in ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- [[obsidian-remote-mcp-cloudflare-access|把家裡的 Obsidian 接上雲端 AI：一次 Cloudflare Access 的踩雷紀錄]]
