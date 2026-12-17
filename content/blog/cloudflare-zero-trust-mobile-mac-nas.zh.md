---
schema: blog-post
lang: zh
title: 用 Cloudflare Zero Trust 串起手機（以 iOS 為例）與家中 Mac mini / NAS 的完整設定筆記
date: 2026-12-17
summary: 整理從零申請 Cloudflare Zero Trust 免費方案（50 人內免費），到手機端（以 iOS 為例）、Mac mini 與 NAS 的完整設定流程、安全順序取捨與可直接派工的 AI Agent Prompt
topics:
  - cloudflare
  - zero-trust
  - ios
  - macos
  - nas
  - self-hosted
origin: original
---

## 為什麼改用 Cloudflare Zero Trust 取代傳統 VPN

在外面連咖啡廳 Wi-Fi，或是想從手機安全連回家裡的 Mac mini 跟 NAS 時，傳統 VPN 通常得申請固定 IP、在路由器上開 Port，還得自己顧憑證跟防火牆

Cloudflare Zero Trust（Cloudflare One）提供最高 50 位活躍使用者免費的方案，個人或小家庭就能直接用上加密通道、惡意網域 DNS 攔截，以及免開路由器 Port 的內網存取

這篇筆記依照 Cloudflare 最新版介面與 App 規格整理，走完 Zero Trust 申請、手機端連線（以 iOS 畫面為例，Android 與 ChromeOS 流程幾乎相同）、Mac mini 與 NAS 內網接入，最後附上一段含官方參考網址、可直接交給 AI Agent 執行的完整 Prompt

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/01-architecture-hero.webp" alt="Cloudflare Zero Trust 與手機端、家中內網連線架構示意圖" width="1344" height="756" />
  <figcaption>Cloudflare Zero Trust 與行動裝置、內網服務的整體連線架構示意圖</figcaption>
</figure>

## 開始前的準備與免費方案限制

整套流程可以分成五個階段：

1. 在 Cloudflare 開通 Zero Trust 組織、建立 Team Name 與選擇 Free 方案
2. 設定登入驗證方式（像是 One-time PIN）與允許註冊的 Email 規則
3. 在手機安裝 Cloudflare One Agent（以下以 iOS 為例），完成登入並授權 VPN 描述檔
4. 開啟 DNS 日誌驗證與第一條威脅攔截規則，有需要 HTTPS 過濾時再選配根憑證
5. 在家中 Mac mini 或 NAS 架設 Cloudflare Tunnel，先設存取政策再開通內網路由與 Split Tunnels

開始前先準備三樣東西：

- 一個 Cloudflare 帳號（可先到 [Cloudflare 註冊頁](https://dash.cloudflare.com/sign-up) 免費建立，建議開啟 2FA）
- 一張信用卡或 PayPal 帳號（選擇 Zero Trust Free 方案時仍需綁定付款方式才能開通，但 50 位使用者內 $0/月 不扣款）
- 一支行動裝置（Cloudflare One Agent 同時支援 iOS 15+、Android 7.0+ 與 2019 年後的 ChromeOS，本文以 iOS 操作畫面示範）

<aside class="post-callout">
  <p><strong>Zero Trust Free 方案的實際限制</strong></p>
  <p>免費版最多支援 50 位活躍使用者，超過會擋登入而不會自動扣超額費，活動日誌保留 24 小時，對個人防釣魚與連回家中內網已經相當夠用</p>
</aside>

## 申請並開通 Cloudflare Zero Trust 組織

1. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com/)，在左側選單點選 **Zero Trust**（也可直接前往 [Cloudflare One Dashboard](https://one.dash.cloudflare.com)）
2. 進入初次設定畫面後，輸入專屬的 **Team Name**（像是 `my-team`），這個名稱會成為你的登入網域 `<團隊名稱>.cloudflareaccess.com`，忘記的話隨時可以到 **Zero Trust > Settings** 查詢
3. 在方案選擇頁點選 **Zero Trust Free（$0 / month）**，依指示填入付款資訊完成開通

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/02-dashboard-create-org.webp" alt="Cloudflare Zero Trust 建立團隊名稱與選擇 Free 方案介面模擬示意圖" width="1344" height="756" />
  <figcaption>設定 Team Name 並選擇 Zero Trust Free 方案（介面模擬示意圖）</figcaption>
</figure>

## 設定登入驗證與裝置註冊權限

開通組織後還不能直接從手機登入，必須先告訴 Cloudflare 誰可以把裝置加入這個組織

### 確認或新增 One-time PIN（一次性 Email 驗證碼）

新版 Cloudflare Zero Trust 預設已內建 **Cloudflare identity provider**，讓使用者直接用 Cloudflare 帳號登入，如果想讓家人或成員「只要收 Email 驗證碼就能登入」，不用另外申請 Cloudflare 帳號，建議把 **One-time PIN（OTP）** 加進來：

1. 在 Cloudflare Dashboard 進入 **Zero Trust > Integrations > Identity providers**
2. 在 **Your identity providers** 區塊點選 **Add new identity provider**
3. 選擇 **One-time PIN** 並儲存

OTP 驗證碼寄出後有效期為 10 分鐘，如果不在允許名單內的 Email 嘗試登入，畫面一樣會顯示已寄出驗證碼，但實際上不會發信，這是為了避免洩漏允許名單

### 設定裝置註冊權限（Device Enrollment Permissions）

1. 進入 **Zero Trust > Team & Resources > Devices > Device profiles > Management**
2. 找到 **Device enrollment > Device enrollment permissions**，點選 **Manage**
3. 在 **Policies** 分頁新增一條規則：

| 項目 | 設定值 | 說明 |
| :--- | :--- | :--- |
| **Rule Action** | `Allow` | 允許符合條件者註冊 |
| **Rule type** | `Include` | 包含條件 |
| **Selector** | `Emails` 或 `Emails ending in` | 個人用可選特定 Email，團隊可填 `@example.com` |
| **Value** | `you@example.com` | 填入你允許登入的信箱 |

4. 切換到 **Login methods** 分頁，勾選剛剛啟用的登入方式（像是 `One-time PIN` 與 `Cloudflare`）
5. 點選 **Save** 儲存

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/03-dashboard-device-enrollment.webp" alt="Cloudflare Zero Trust 裝置註冊權限與登入方式設定介面模擬示意圖" width="1344" height="756" />
  <figcaption>在 Device enrollment permissions 中設定允許註冊的 Email 規則與登入方式（介面模擬示意圖）</figcaption>
</figure>

## 手機端安裝並註冊 Cloudflare One Agent（以 iOS 為例）

Cloudflare 官方已將行動端的 Zero Trust 專屬 App 統一更名為 **Cloudflare One Agent**，取代過去的 `1.1.1.1`，iOS（15+）與 Android（7.0+）的註冊流程幾乎完全相同，以下以 **iOS（iPhone）** 的操作步驟與畫面為例示範，Android 使用者改從 [Google Play](https://play.google.com/store/apps/details?id=com.cloudflare.cloudflareoneagent) 下載並依相同步驟操作即可

### 手動輸入 Team Name（以 iOS 操作為例）

1. 前往 App Store 下載並安裝 [Cloudflare One Agent](https://apps.apple.com/us/app/cloudflare-one-agent/id6443476492)（Android 請由 Google Play 搜尋同名 App）
2. 開啟 App，點選 **Next**
3. 檢視隱私權政策，點選 **Accept**
4. 輸入剛剛建立的 **Team Name**（只需填名稱本身，不需要輸入 `.cloudflareaccess.com`）
5. 畫面跳轉至登入驗證頁後，依設定好的方式完成登入（One-time PIN 就輸入允許的 Email 並貼上 6 位數驗證碼）
6. 驗證成功後點選 **Install VPN Profile**
7. 以 iOS 為例，系統會跳出「"Cloudflare One" 想要加入 VPN 設定」，點選 **允許（Allow / OK）** 並以 Face ID / Touch ID 或密碼確認（Android 端則在系統連線要求視窗點選確定）
8. 回到 App 主畫面將開關切換至 **Connected** 即完成

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/04-ios-app-enrollment.webp" alt="以 iOS 為例示範 Cloudflare One Agent 註冊與允許 VPN 設定流程" width="1344" height="756" />
  <figcaption>以 iOS 為例示範安裝 Cloudflare One Agent、輸入 Team Name 與允許加入 VPN 設定流程（iOS 介面模擬示意圖）</figcaption>
</figure>

### 用專屬連結或 QR Code 快速部署（支援 iOS / Android）

如果要幫家人或多位成員設定，怕大家打錯 Team Name，可以用 Cloudflare 支援的 Deep Link（iOS 1.10+、Android 與 ChromeOS 2.4+ 皆支援）：

```text
cf1app://oneapp.cloudflare.com/team?name=<你的團隊名稱>
```

將這段網址轉成 QR Code，讓手機裝好 **Cloudflare One Agent** 後直接掃描，就會自動帶入 Team Name 進入登入流程，直接點擊連結目前支援 Safari 與 Firefox，若預設瀏覽器是 Chrome 建議直接掃 QR Code

## 驗證連線、開啟 DNS 防護與選配根憑證

看到手機 App 顯示 **Connected** 後，先到後台確認流量真的有經過 Cloudflare，再順手把基本防護打開

### 檢查裝置與開啟第一條 DNS 安全防護規則

1. 回到 Cloudflare Dashboard，前往 **Zero Trust > Team & Resources > Devices**，確認你的手機已出現在裝置清單中
2. 前往 **Zero Trust > Traffic controls > Traffic settings**，在 **Log traffic activity** 下開啟所有 DNS 日誌記錄
3. 用手機打開瀏覽器隨便瀏覽幾個網頁，再回到後台 **Zero Trust > Insights > Logs > DNS** 確認查詢紀錄出現
4. 前往 **Zero Trust > Traffic controls > Firewall policies**，在 **DNS** 分頁點選 **Add a policy**
5. 命名規則（像是 `Block Security Threats`），在 **Traffic** 選擇 `Security Categories` `in` *All security risks*，**Action** 選 **Block**，點選 **Create policy** 立即生效

### 進階選配：安裝 Cloudflare 根憑證以啟用 HTTPS 檢查（以 iOS 為例）

如果只需要 **DNS 層級的惡意網站攔截** 或 **內網連線（Cloudflare Tunnel）**，做到上面就完全足夠，不需要安裝根憑證，只有在需要使用 **Gateway HTTP 過濾** 或顯示**自訂封鎖頁面**時，才需要安裝並信任 Cloudflare 根憑證

以下以 **iOS** 步驟為例（Android 則走 `設定 > 安全性 > 加密與憑證 > 安裝憑證 > CA 憑證`）：

1. 在 iPhone 的 **Safari** 登入 Zero Trust 後台，前往 **Traffic controls > Traffic settings > Inspection certificates**，確認憑證狀態為 **Available / In-Use** 後，下載 `.pem` 格式的 Cloudflare 根憑證
2. 開啟「檔案（Files）」App 的 **最近項目（Recents）**，點擊剛下載的憑證檔，看到「已下載描述檔」提示後點選 **關閉**
3. 前往 iOS **設定**，點選 Apple 帳號下方的 **已下載描述檔**（或 **一般 > VPN 與裝置管理**），選擇 **Gateway CA - Cloudflare Managed G1**
4. 點選 **安裝（Install）**，輸入解鎖密碼並再次確認安裝，最後點選 **完成（Done）**
5. 前往 **設定 > 一般 > 關於本機 > 憑證信任設定（Certificate Trust Settings）**，將 **Gateway CA - Cloudflare Managed G1** 開關打開，跳出警告時點選 **繼續（Continue）**
6. 回到 Cloudflare Dashboard 的 **Traffic controls > Traffic settings**，開啟 **TLS decryption**，Gateway HTTP 規則才能真正檢查 HTTPS 流量

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/05-ios-connected-and-cert.webp" alt="以 iOS 為例示範 Cloudflare One Agent 連線成功畫面與根憑證信任設定" width="1344" height="756" />
  <figcaption>以 iOS 為例：左為 Cloudflare One Agent 連線成功畫面，右為選配的根憑證完全信任設定（iOS 介面模擬示意圖）</figcaption>
</figure>

<aside class="post-callout">
  <p><strong>憑證釘選 App 例外提醒</strong></p>
  <p>部分銀行 App 或企業內部 App 有憑證釘選（Certificate Pinning）機制，開啟 HTTPS 解密後如果發現特定 App 連不上，記得在 Gateway HTTP 規則中替該網域加上 Do Not Inspect 例外</p>
</aside>

## Mac mini 與 NAS 設定流程（免開 Port 連回家中內網）

想在外面用手機開啟 **Cloudflare One Agent** 就直接連回家裡的 Mac mini（SSH、遠端桌面、本機服務）或 NAS（Synology DSM、QNAP、Docker 服務），而且完全不在路由器開 Port，標準做法是在家中主機跑一個 **Cloudflare Tunnel（`cloudflared`）**

如果家裡同時有 Mac mini 和 NAS 且在同一個區網（像是 `192.168.1.0/24`），只要在其中一台（或兩台各跑一個做備援）安裝 `cloudflared`，設定好 Private Network CIDR 路由後就能連到整個家中內網

<figure class="post-figure">
  <img src="/blog/assets/cloudflare-zero-trust-mobile-mac-nas/06-mac-mini-nas-tunnel.webp" alt="Mac mini 與 NAS 透過 Cloudflare Tunnel 接入 Zero Trust 架構示意圖" width="1344" height="756" />
  <figcaption>Mac mini 與 NAS 透過 Cloudflare Tunnel 接入 Zero Trust，免開路由器 Port 安全連回內網（架構模擬示意圖）</figcaption>
</figure>

### 在 Cloudflare 後台建立遠端管理型 Tunnel

1. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com/)，前往 **Networking > Tunnels**
2. 點選 **Create a tunnel**，命名通道（像是 `home-mac-mini` 或 `home-nas`），點選 **Create Tunnel**
3. 進入安裝步驟後取得專屬的 `<TUNNEL_TOKEN>` 妥善保存，若家裡防火牆有限制出站連線，請確認主機可對外連線至 Cloudflare 的 **Port `7844`（UDP/TCP）**

### Mac mini 端安裝 `cloudflared` 背景服務

打開 Mac mini 的終端機依序執行，為了避免 Token 殘留在 `~/.zsh_history`，也避免未換行 EOF 導致截斷 Token 仍觸發安裝，這裡把隱藏輸入、非空檢查與安裝串在同一條 `&&` 條件鏈中（同時相容 zsh 與 bash）：

```bash
# 1. 透過 Homebrew 安裝 cloudflared
brew install cloudflared

# 2. 隱藏輸入讀取 Token，讀取成功且非空才會執行安裝，並於安裝後立即清除變數
printf 'Paste Tunnel Token: ' && read -rs CF_TUNNEL_TOKEN && echo "" && [ -n "$CF_TUNNEL_TOKEN" ] && sudo cloudflared service install "$CF_TUNNEL_TOKEN"
unset CF_TUNNEL_TOKEN

# 3. 確認背景服務已啟動
sudo launchctl list | grep cloudflared
```

回到後台 **Networking > Tunnels** 看到狀態變成綠色的 **`Healthy`** 即建立成功，如果也想讓 Mac mini 本身套用 Gateway DNS 防護，可另行安裝 [Cloudflare One Client (macOS)](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/download/)，從上方選單列點選 **Preferences > Account > Login with Cloudflare Zero Trust** 輸入 Team Name 登入

<aside class="post-callout post-callout--warning">
  <p><strong>Token 安全提醒</strong></p>
  <p>使用 read -rs 可避免 Token 寫入 shell 歷史紀錄，但執行 service install 當下 Token 仍會短暫出現在系統程序參數（ps）中，安裝後的系統設定檔也應保持僅限管理員可讀，若不慎外洩請立即到後台輪換 Token</p>
</aside>

### NAS 端安裝流程（Docker Compose）

在 Synology / QNAP / TrueNAS 上最乾淨的做法是用 Docker 跑 `cloudflared`，不影響原生系統套件：

1. 建立資料夾（像是 `/docker/cloudflared`），新增 `.env` 存放 Token 並鎖定權限（`chmod 600 .env`）：

<p class="code-caption">.env</p>

```env
CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoi你的實際TunnelToken...
```

2. 在同資料夾建立 `docker-compose.yml`：

<p class="code-caption">docker-compose.yml</p>

```yaml
services:
  cloudflared:
    image: cloudflare/cloudflared:latest
    container_name: cloudflared-tunnel
    restart: unless-stopped
    command: tunnel --no-autoupdate run
    environment:
      - TUNNEL_TOKEN=${CLOUDFLARE_TUNNEL_TOKEN}
    # 若 NAS 上有跑在 host network 的本機服務需用 localhost 連線，可取消下行註解
    # network_mode: host
```

3. 啟動容器並檢查連線紀錄：

```bash
docker compose up -d
docker compose logs -f cloudflared
```

看到 `Registered tunnel connection` 且後台顯示 **`Healthy`** 即完成，要注意 `.env` 仍是本機明文檔，具 Docker 權限者也能透過 `docker inspect` 看到容器環境變數，除了 `chmod 600 .env` 與 `.gitignore` 排除外，也要控管 NAS 的 Docker 管理權限，並避免在終端或日誌印出 `.env`

### 設定路由與安全順序（兩種方式二選一或並用）

Tunnel 顯示 `Healthy` 只代表主機連上 Cloudflare，還得決定哪些流量要送進通道，而且**一定要先建存取限制再開放路由**，才不會留出暴露空窗期

#### 方式 A：Private Network（直接連家中內網 IP，免網域）

適合用手機直接連 `192.168.1.10:5000`（NAS）、SSH 連 Mac mini、SMB 等所有內網服務：

1. **前置檢查**：在 **Traffic controls > Traffic settings > Proxy** 確認已啟用 **TCP**（有需要一併啟用 **UDP**），並確認 Device Profile 的連線模式為 **Gateway with WARP（Traffic and DNS）**（不可為 DNS-only）
2. **先建立內網存取權限**：一旦建立 CIDR 路由並開啟分流，預設所有已註冊進你組織的裝置都能存取該網段，請**先**到 **Traffic controls > Firewall policies > Network** 建立 **Gateway Network 政策**（先 Allow 指定使用者存取特定內網 IP/Port，再 Block 其他未授權裝置存取該 CIDR）
3. **再建立 Tunnel CIDR 路由**：前往 **Networking > Routes > Create route > Tunnel CIDR**，選取 Tunnel 並填入家中網段（像是 `192.168.1.0/24`）或單一主機 IP（`192.168.1.10/32`）
4. **對齊 Split Tunnels**：前往 **Zero Trust > Team & Resources > Devices > Device profiles > General profiles > Configure > Split Tunnels > Manage**
   - 預設的 Exclude 模式會自動排除 `192.168.0.0/16`、`10.0.0.0/8` 等私有網段，不調整的話手機流量永遠進不了 Tunnel
   - 如果希望只有指定內網 IP 流量走 Tunnel、其他 IP 流量直連：改用 **Include 模式**並加入家中網段與必要 Zero Trust 網域（注意：**Split Tunnels 僅控制 IP 流量，DNS 查詢預設仍會經過 Cloudflare Gateway 並受 DNS 政策過濾**，除非另外設定 Local Domain Fallback）
   - 如果維持 **Exclude 模式**（同時對外上網過濾）：請**先刪除**預設的 `192.168.0.0/16` 排除項目，再**重新加回扣除家中 `/24` 之後的其餘 CIDR 網段**，這樣可降低與外地飯店 Wi-Fi 或公司本機印表機衝突的風險（若外地網路剛好與家中 `/24` 重疊，目的 IP 仍會被導入 Tunnel 而無法連到當地資源，建議家中盡量選用較不常見的私有子網）

#### 方式 B：Published Application（綁定自己的網域）

適合把 NAS 網頁版綁成 `https://nas.example.com`（前提是網域已託管在 Cloudflare DNS）：

1. **先建立 Cloudflare Access 應用程式（先建門鎖再開門）**：Published Application 一旦發布即對外公開，請**先**到 **Zero Trust > Access controls > Applications** 新增 **Self-hosted** 應用程式保護 `nas.example.com`，並綁定 **Reusable Access Policy**（只允許自己的 Email 登入）
2. **再發布 Tunnel 路由並啟用 Token 驗證**：前往 **Networking > Tunnels** → 選取 Tunnel → **Routes > Add route > Published application**，填入子網域與內網 Service URL（像是 `http://192.168.1.10:5000`），**務必啟用 `Protect with Access`**（讓 `cloudflared` 自動驗證 Access token），或改由來源端服務自行驗證 Cloudflare Access JWT，兩者須至少落實其一，避免網路或 DNS 設定失誤時請求直接繞過 Access 抵達來源服務

### 端到端實測驗證

1. 將手機**關閉 Wi-Fi、改用 4G/5G 行動網路**，開啟 **Cloudflare One Agent** 確認狀態為 **Connected**
2. 測試授權帳號可正常開啟 `http://192.168.1.10:5000`（方式 A）或經 Access 驗證進入 `https://nas.example.com`（方式 B），並順手確認未授權帳號會被正確阻擋

## 常見問題快速排查

- **收不到 One-time PIN 驗證碼**：先檢查垃圾信件匣，確認 `notify.cloudflare.com`（`noreply@notify.cloudflare.com`）沒被擋，再回 **Device enrollment permissions** 確認該 Email 確實符合 `Include` 規則
- **連咖啡廳或飯店 Wi-Fi 跳不出登入頁（Captive Portal）**：Cloudflare One Agent 內建 Captive Portal 偵測，若卡住可先暫時關閉開關完成 Wi-Fi 認證後再重開
- **切換團隊時出現 `Already Authenticated`**：先在 App 內前往 **Settings > Account** 登出原本組織，再重新輸入新 Team Name 或掃描 QR Code

## 給 AI Agent 的完整執行 Prompt

如果想讓 AI Agent（像是 Claude Code、Codex、Antigravity、OMP）帶著你走完這整套設定，可以直接把下面這段 Prompt 複製貼給它，裡頭已經明確切分人類手動操作與 Agent 自動執行的邊界，也把所有官方參考網站與安全順序寫進去：

<details class="post-specimen">
  <summary>展開完整 AI Agent 執行 Prompt（含安全紅線、5 階段驗收與 15 個官方參考網址）</summary>
  <div class="post-specimen-content">

```markdown
# 任務：協助建置 Cloudflare Zero Trust + 手機端（以 iOS 為例）+ Mac mini / NAS 全套安全連線

你是資深網路與資安工程師，請依最新 Cloudflare One（Zero Trust）官方規格，循序漸進協助我完成全套建置與驗證

## 0. 執行原則與安全紅線（必守）
1. **先確認參數再動手**：開始前先一次問齊缺少的變數，不要自行猜測：
   - Cloudflare Team Name（例如 `my-team`）
   - 允許註冊裝置的 Email 或網域（例如 `me@example.com`）
   - 行動裝置類型：預設以 iOS（iPhone）為例，亦支援 Android / ChromeOS
   - 目標主機類型：Mac mini（macOS）、NAS（Docker），或兩者皆有
   - 家中內網 CIDR（例如 `192.168.1.0/24`）與欲連線的目標 IP/Port（例如 NAS `192.168.1.10:5000`）
   - 連線模式偏好：**Private Network CIDR（免網域）**、**Published Application（綁網域 + Access）**，或兩者並用
   - 是否需要 Gateway HTTPS 檢查（決定是否引導安裝根憑證並啟用 TLS Decryption）
2. **嚴禁洩漏敏感資訊（含本機殘留與日誌）**：
   - 絕不將 `TUNNEL_TOKEN`、`CLOUDFLARE_API_TOKEN` 或密碼寫死在程式碼、腳本或 Git 檔案中
   - Mac mini 執行 `cloudflared service install` 時，**不可**把明文 Token 直接打在互動式指令列（亦不可誤用僅影響子程序的 `HISTFILE=/dev/null sudo ...`），一律改用 `read -rs` 隱藏輸入至環境變數、安裝後立刻 `unset`，並提醒程序參數（`ps`）短暫可見風險與外洩輪換流程
   - NAS Docker 一律透過 `.env` 注入 `TUNNEL_TOKEN`，除了 `.gitignore` 排除外，**必須設定 `chmod 600 .env`**、控管 Docker 管理權限（`docker inspect` 可見環境變數），且**禁止**在終端或日誌中印出 `.env` 或 Token 內容
3. **區分人機分工**：
   - **請交由我手動執行並等待我確認**：Cloudflare 帳號註冊/綁卡、取得並本機輸入 Tunnel Token、手機 App Store / Google Play 安裝與授權 VPN、任何需要 `sudo` 或修改生產環境權限的操作
   - **由你負責執行或產出**：本機環境檢查、產出精確指令與 `docker-compose.yml` / `.env.example`、透過 `cf` CLI（若有授權）設定可重複使用的 Access Policy / DNS 規則、檢查本機服務狀態與除錯
4. **Cloudflare One 必守規格**：
   - 手機端一律使用 **Cloudflare One Agent**（不可使用已淘汰的舊版 `1.1.1.1`）
   - Access 政策一律建立 **Reusable Policy**，不可使用 legacy app-scoped policy
   - **先建 Access、再發布路由並驗證 Token**：若使用 Published Application，**必須先完成 Self-hosted Access Application 與 Reusable Policy 設定，再新增 Published application route**，且**必須啟用 `Protect with Access` 或在來源端驗證 Cloudflare Access JWT**（兩者至少落實其一），絕不可在未設 Access 或無 token 驗證下公開服務
   - **Private Network CIDR 先設權限再開路由**：
     - 確認 Gateway **Proxy（TCP / UDP）** 已啟用，且 Device Profile 為 **Gateway with WARP（Traffic and DNS）** 模式
     - **先**建立 **Gateway Network Policy** 限制特定使用者／裝置才可存取目標 CIDR/Port（預設所有已註冊裝置皆可存取路由 CIDR），**再**建立 Tunnel CIDR 路由與開啟 Split Tunnels
     - 對齊 **Split Tunnels**（純內網 IP 存取可用 Include 模式，並需說明 Split Tunnels 僅控制 IP 流量、DNS 查詢預設仍經 Gateway 過濾，若維持 Exclude 模式，須**先刪除**涵蓋家中子網的 `192.168.0.0/16` 排除項目，再**重新加回扣除家中子網的其餘 CIDR**）

## 1. 分階段執行流程（每完成一階段請驗收後再往下）

### Phase 1：Cloudflare Zero Trust 基礎開通與登入權限
- 引導我在 Cloudflare Dashboard 開通 **Zero Trust Free**（50 人免費）並設定 Team Name
- 確認 **Integrations > Identity providers** 已啟用 **One-time PIN**（或保留預設 Cloudflare IdP）
- 引導我在 **Team & Resources > Devices > Device profiles > Management > Device enrollment permissions** 建立 Allow 規則，允許指定 Email 註冊

### Phase 2：手機端 Cloudflare One Agent 註冊與連線（以 iOS 為例，亦支援 Android）
- 確認使用者的行動裝置平台（iOS 15+ 或 Android 7.0+），若未特別指定，以 **iOS（iPhone）** 流程引導安裝 **Cloudflare One Agent**（Android 改從 Google Play 安裝）
- 依我的 Team Name 產生專屬 Deep Link：`cf1app://oneapp.cloudflare.com/team?name=<TEAM_NAME>`，或引導手動輸入 Team Name、完成 OTP 驗證與安裝 VPN Profile
- （選配）若需 HTTPS 檢查：
  1. 引導至 **Traffic controls > Traffic settings > Inspection certificates**（確認狀態為 Available / In-Use）下載 `.pem` 根憑證
  2. 以 iOS 為例引導安裝描述檔並至 `設定 > 一般 > 關於本機 > 憑證信任設定` 開啟 `Gateway CA - Cloudflare Managed G1` 完全信任（Android 則走 `設定 > 安全性 > 加密與憑證 > 安裝憑證`）
  3. 引導在 **Traffic controls > Traffic settings** 開啟 **TLS decryption**（並為憑證釘選 App 預留 Do Not Inspect 例外）
- **驗收**：確認手機出現在 **Team & Resources > Devices**，且開啟 DNS 日誌後可在 **Insights > Logs > DNS** 看到查詢紀錄，建立第一條 DNS Policy 阻擋 *All security risks*

### Phase 3：Mac mini / NAS 架設 Cloudflare Tunnel
- 引導我在 **Networking > Tunnels** 建立 Remotely-Managed Tunnel 並取得 Token（由我本機輸入，不貼給第三方）
- **若為 Mac mini**：檢查 Homebrew 與網路連通性（Port `7844`），協助安裝 `cloudflared`，並引導使用相容 zsh / bash 的單一條件鏈隱藏輸入流程：`printf 'Paste Tunnel Token: ' && read -rs CF_TUNNEL_TOKEN && echo "" && [ -n "$CF_TUNNEL_TOKEN" ] && sudo cloudflared service install "$CF_TUNNEL_TOKEN"`，隨後 `unset CF_TUNNEL_TOKEN`（避免 Token 進入 shell 歷史，且讀取失敗或空輸入時皆不執行安裝），驗證 `launchctl list | grep cloudflared`
- **若為 NAS**：產出乾淨的 `docker-compose.yml` 與 `.env.example`（映像檔 `cloudflare/cloudflared:latest`，指令 `tunnel --no-autoupdate run`），提醒透過 `chmod 600 .env` 注入 `TUNNEL_TOKEN` 且不印出敏感值
- **驗收**：確認後台 Tunnel 狀態為 `Healthy`

### Phase 4：內網路由、Split Tunnels 與 Access 保護
- **若選 Private Network CIDR**：
  1. 確認 **Traffic controls > Traffic settings > Proxy**（TCP/UDP）已開啟，且 Device Profile 為 **Gateway with WARP（Traffic and DNS）** 模式
  2. **先**在 **Traffic controls > Firewall policies > Network** 建立最小權限的放行／封鎖規則，避免設定空窗期整個 CIDR 對全組織裝置無條件開放
  3. **再**到 **Networking > Routes** 建立 `Tunnel CIDR` 路由
  4. 最後對齊 **Device profiles > Split Tunnels**（Include 模式僅讓指定 IP 流量進 Tunnel、DNS 仍經 Gateway，若維持 Exclude 模式則先刪除原 `192.168.0.0/16` 排除規則再重新加回扣除家中子網的其餘 CIDR）
- **若選 Published Application**：
  1. **先**在 **Access controls > Applications** 建立 **Self-hosted Access Application** 並綁定 **Reusable Allow Policy**
  2. **再**到 **Networking > Tunnels > Routes** 新增 Published application route，並**務必啟用 `Protect with Access`** 或於來源端驗證 Cloudflare Access JWT（兩者至少落實其一）

### Phase 5：端到端實測與收尾清單
- 引導我將手機 **關閉 Wi-Fi 改用 4G/5G**，實測存取 Mac mini / NAS 目標服務（並測試未授權帳號應被阻擋）
- 幫我整理最終架構摘要、已設定的路由與規則清單，以及日後常見問題（OTP 收不到、Captive Portal 卡住、Tunnel 離線）的快速排查指令

## 2. 官方參考網站（執行前請以此為準核對最新 UI 與參數）
- Cloudflare Zero Trust 開始使用：https://developers.cloudflare.com/cloudflare-one/setup/
- Cloudflare One Client 下載（含 iOS / Android / macOS）：https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/download/
- App Store（iOS Cloudflare One Agent）：https://apps.apple.com/us/app/cloudflare-one-agent/id6443476492
- Google Play（Android Cloudflare One Agent）：https://play.google.com/store/apps/details?id=com.cloudflare.cloudflareoneagent
- 裝置註冊權限（Device Enrollment Permissions）：https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/deployment/device-enrollment/
- 手動部署與登入連結 / QR Code：https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/deployment/manual-deployment/
- One-time PIN 驗證碼設定：https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/
- Gateway DNS 過濾與日誌驗證：https://developers.cloudflare.com/cloudflare-one/traffic-controls/get-started/dns/
- Gateway HTTP 政策與 TLS 解密：https://developers.cloudflare.com/cloudflare-one/traffic-controls/http-policies/
- 手動安裝與信任根憑證（iOS / Android）：https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/user-side-certificates/manual-deployment/
- Split Tunnels 分流設定：https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/configure/route-traffic/split-tunnels/
- 建立遠端管理型 Cloudflare Tunnel：https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/
- 透過 cloudflared 連接私有網路（IP / CIDR）：https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/private-net/cloudflared/connect-cidr/
- Self-hosted Public Application 與 Access 保護：https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/
- Cloudflare Tunnel 連線事前檢查（Port 7844）：https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/troubleshoot-tunnels/connectivity-prechecks/
```

  </div>
</details>

## 附錄：官方參考網址

- [Cloudflare Zero Trust 開始使用與建立組織](https://developers.cloudflare.com/cloudflare-one/setup/)
- [Cloudflare One Client 官方下載頁（含 iOS / Android / macOS）](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/download/)
- [App Store：Cloudflare One Agent（iOS）](https://apps.apple.com/us/app/cloudflare-one-agent/id6443476492)
- [Google Play：Cloudflare One Agent（Android）](https://play.google.com/store/apps/details?id=com.cloudflare.cloudflareoneagent)
- [從舊版 1.1.1.1 遷移至 Cloudflare One Agent 指南](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/download/cloudflare-one-agent-migration/)
- [裝置註冊權限設定（Device Enrollment Permissions）](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/deployment/device-enrollment/)
- [手動部署與登入連結 / QR Code（Manual Deployment）](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/deployment/manual-deployment/)
- [One-time PIN 一次性驗證碼設定](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/)
- [Gateway DNS 過濾與日誌驗證入門](https://developers.cloudflare.com/cloudflare-one/traffic-controls/get-started/dns/)
- [Gateway HTTP 政策與 TLS 解密設定](https://developers.cloudflare.com/cloudflare-one/traffic-controls/http-policies/)
- [手動安裝與信任 Cloudflare 根憑證（iOS / Android）](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/user-side-certificates/manual-deployment/)
- [Split Tunnels 分流模式設定說明](https://developers.cloudflare.com/cloudflare-one/team-and-resources/devices/cloudflare-one-client/configure/route-traffic/split-tunnels/)
- [建立遠端管理型 Cloudflare Tunnel（Dashboard 教學）](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/)
- [透過 cloudflared 連接私有網路（IP / CIDR）](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/private-net/cloudflared/connect-cidr/)
- [Self-hosted Public Application 與 Cloudflare Access 保護](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)
- [Cloudflare Tunnel 連線事前檢查（Port 7844）](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/troubleshoot-tunnels/connectivity-prechecks/)
