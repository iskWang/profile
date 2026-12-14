---
schema: resume
lang: zh
name: Josh Wang
title: Senior Software Engineer
---

# Josh Wang — 履歷

Senior Software Engineer | 橫跨後端服務、全端系統架構、雲端維運與自動化工具鏈的軟體工程師

## Summary
- 10+ 年軟體開發經驗，從 Rails、Node.js（Fastify）後端服務、資料庫設計到 AWS 與 Cloudflare 雲端架構都實際滾過一輪，近期也以 Go 打造獨立產品搜尋 API
- 主導過 7 個以上 Web 系統與 2 個 Mobile App 架構，曾負責招聘與帶領 3–4 人團隊，習慣重整 Monorepo 與 CI/CD 流程，並在既有系統裡整合 API、資料流與拆解技術債
- 近期專注把非同步任務佇列、測試自動化與 AI Workflow 接進日常開發——畢竟能讓機器穩定重試的事，就不該半夜找人類加班

## Experience
### Senior Software Engineer — Independent（獨立產品與開源工具）
2026/01 – 至今
#### [TaiwanHaul — 給東南亞旅客的台灣商品與價格指南（獨立產品，WIP）](https://taiwanhaul.com/)
- 以 Go 實作商品搜尋 API 處理查詢與排序邏輯，搭配 React 前端讓旅客行前查詢台灣商品與參考價
- 設計價格新鮮度管理機制，資料過舊或不足時主動引導改向店家確認，避免提供過期報價
- 部署於 Cloudflare Workers 與 D1 資料庫，兼顧邊緣低延遲與極低獨立維運成本
#### [PickleScout — AI 自動化網站測試產生工具（個人開源專案，2026/05）](https://github.com/iskWang/PickleScout)
- 一週內完成並開源，以 Fastify、BullMQ 與 Redis 建立非同步任務佇列，負責失敗重試與執行狀態追蹤
- 結合瀏覽器代理與自動修復機制走訪網站，自動產出 Gherkin 規格、Playwright 腳本與 GitHub Actions 設定
- 匯出後日常 CI 即可直接穩定執行，不再依賴或呼叫 AI 模型
#### [MCP Gateway — 整合 Obsidian 與 agentmemory 的遠端 MCP 端點（2026/11）](https://joshwang.dev/zh-tw/blog/agent-memory-remote-mcp-gateway)
- 透過 Cloudflare Tunnel 將本機 Obsidian 與 agentmemory 整併到單一遠端 MCP 端點，讓網頁版 Claude 接續終端機專案記憶
- 以 Cloudflare Access 控管連線權限，並將 agentmemory 限縮為只開放 4 項必要記憶工具，降低暴露面

### 資深工程師／經理 — 擁樂數據
2025/11 – 2026/01
#### 發版流程優化與資安修補
- 整併原本過度拆分的 5 條開發線為 2 條，重整 Monorepo 與 CI/CD 流程，降低團隊發版與維運負擔
- 緊急修補 Next.js 中介層繞過重大資安漏洞（CVE-2025-29927），守住線上服務存取安全
- 導入 Claude 搭配 Playwright MCP 自動產出 Gherkin 驗收測試，建立自動化驗收機制提升發版穩定度

### 專案經理（技術職） — 信義房屋
2025/05 – 2025/09
#### 核心找屋系統開發與翻新
- 負責高流量找屋網站的技術決策與實作，在既有 Google Maps 架構上如期上線「生活圈找屋」500 公尺範圍與多 POI 篩選功能
- 導入 Claude Code 與 MCP 輔助開發，一天半內完成「AI 一鍵清空」功能雛形並加速 API 串接與需求驗證
- 運用 AI 工具拆解並重構數十個既有模組，在持續迭代需求的同時清理長期累積的架構技術債

### Front-End Developer (Platform & Architecture) — TeamT5 杜浦數位安全
2021/10 – 2023/06
#### 資安產品架構規劃（ThreatSonar）
- 擔任技術策略角色，負責前期可行性驗證與系統規劃，產出技術規格提供 4 人開發小組作為實作依據
- 結合過去 Rails 後端開發背景，擔任產品前後端分離架構規劃與技術選型實驗顧問，建立後續開發依據
#### 官方網站翻新與大型活動頁（CYBERSEC 2022/2023、InterOp23）
- 主導官網雲端搬遷與翻新，成功降低 90% 雲端費用，網頁開啟速度從 2.47 秒縮短至 1.6 秒，檔案體積從 13.7MB 降至 8.4MB
- 以 AWS S3、CloudFront 與 Next.js 取代原有 Firebase 與 Cloudinary，重構超過 50% 舊程式碼並與 MIS 盤點 DNS 紀錄減少重複查詢，同時以 TypeScript 與 AWS SDK 實作自動縮圖上傳系統，沿用同套部署架構交付多場大型活動網站
- 主動盤查並發現外部廠商密碼明碼傳輸與權限漏洞，即時提報高層並推動改善

### Front-End Lead — 海碩集團 鑫享科技 (OEC Group)
2019/05 – 2021/10
#### 全球營運後台系統與團隊帶領
- 負責招募 2 位中階工程師並帶領 3–4 人開發小組，主導工作排程、程式碼審查與跨部門溝通，參與跨國伺服器分離規劃，支援全球 50 國以上內部人員日常作業
- 以 React 重建後台架構並透過 WebSocket 實作即時通知，提供中國與海外伺服器分離設計建議，設計單頁近百欄位的複雜表單驗證與效能控制，並於 2019 年率先導入 GitHub Actions 建立自動化部署（CI/CD）
#### 多語系官方網站改版
- 接手外部廠商靜態頁面，在一個月內完成 13 種語言的官方網站架構並順利上線
- 採用 Next.js 搭配 i18n 多語系架構，兼顧網站載入效能與後續內容維護

### Web / Rails Developer — 新創公司（Fullinn、CatFi、myTreat、Ecowork）
2014/07 – 2019/04
#### 全端開發與 API 設計 | Fullinn、myTreat、Ecowork（AWS 代理商）
- 從 AWS 代理商（Ecowork）的後端開發起步，以 Ruby on Rails 與 Angular.js 進行全端開發，獨立實作客服後台系統
- 使用 React.js 及 GraphQL 開發 OTA 設定平台及訂單系統，協助既有專案從 Redux 遷移至 Apollo 2.0
- 主導初期 REST API 格式設計，建構 API 設計流程加速前後端協作
#### 測試環境與開發流程建置 | Ecowork（AWS 代理商）
- 研究並實作 Cucumber、RSpec 完成客戶自動化測試報告需求，協助 DevOps 同事建立自動測試環境
- 導入 Vagrant 與統一上版作業流程，標準化開發環境讓新進同仁可迅速上手
#### 旅宿建站架構與 SEO 優化 | Fullinn 滿房寶
- 主導旅宿官網建站系統架構，以 Next.js Server-Side Rendering 打造 SEO 導向建站平台，首位客戶上線一週內即登上 Google 搜尋第一頁
- 引入 Flow.js 及 ESLint，減少 Code Review 負擔並提升程式碼可靠度
#### 跨平台手機 App 開發 | Fullinn、CatFi
- 以 React Native、Redux 與 Redux-saga 開發跨平台行動應用程式，負責狀態管理與非同步資料流
- 整合 Firebase Push Notification 與 Code Push，降低上架與維運成本，並串接 WebRTC / RTMP 即時影像傳輸

## Selected Writing
- [agentmemory MCP Gateway：把本機記憶接上 Claude 與 ChatGPT](https://joshwang.dev/zh-tw/blog/agent-memory-remote-mcp-gateway)
- [要 SSR 還是要控制權：我怎麼選 React 框架跟 TypeScript 後端](https://joshwang.dev/zh-tw/blog/react-ssr-backend-tradeoffs)

## Education
文藻外語大學　數位內容應用與管理系 (2009/09 – 2013/06)

## Skills
- **Backend & Database:** Node.js / Fastify / Go / Ruby on Rails / RESTful API / GraphQL / SQL / PostgreSQL / SQLite / Cloudflare D1 / Redis / BullMQ
- **Frontend:** TypeScript / React / Next.js / Vue 3 / Nuxt 3 / Pinia / Redux / Tailwind CSS
- **Architecture & Infra:** Monorepo / CI/CD / GitHub Actions / GitLab Runner / Docker / AWS / Cloudflare (Workers / Tunnel / Access)
- **AI Workflow:** Claude Code / MCP / Playwright MCP / Agent Workflow
- **Testing:** Playwright / Jest / Cucumber / RSpec
- **Mobile:** React Native / TestFlight

## Resume Data

```json
{
  "name": "Josh Wang",
  "title": "Senior Software Engineer",
  "subtitle": "橫跨後端服務、全端系統架構、雲端維運與自動化工具鏈的軟體工程師",
  "heroDescription": "10+ 年軟體開發經驗，從 Rails、Node.js 到 Go 後端服務、雲端架構與 AI 自動化工具鏈都實際滾過一輪——畢竟能讓機器穩定重試的事，就不該半夜找人類加班",
  "location": "Taipei, Taiwan",
  "email": "spjay1@gmail.com",
  "site": "joshwang.dev",
  "siteHref": "https://joshwang.dev",
  "pdfHideProjects": true,
  "sectionLabels": {
    "summary": "個人簡介",
    "achievements": "關鍵成果",
    "experience": "工作經歷",
    "projects": "個人專案",
    "writing": "技術文章",
    "education": "學歷",
    "skills": "技能"
  },
  "summaryLines": [
    "10+ 年軟體開發經驗，從 Rails、Node.js（Fastify）後端服務、資料庫設計到 AWS 與 Cloudflare 雲端架構都實際滾過一輪，近期也以 Go 打造獨立產品搜尋 API",
    "主導過 7 個以上 Web 系統與 2 個 Mobile App 架構，曾負責招聘與帶領 3–4 人團隊，習慣重整 Monorepo 與 CI/CD 流程，並在既有系統裡整合 API、資料流與拆解技術債",
    "近期專注把非同步任務佇列、測試自動化與 AI Workflow 接進日常開發——畢竟能讓機器穩定重試的事，就不該半夜找人類加班"
  ],
  "achievements": [
    [
      "以 Go / Fastify / Cloudflare 獨立打造產品與 AI 測試工具",
      "降低雲端費用 90%，網頁開啟縮短至 1.6 秒"
    ],
    [
      "支援全球 50+ 國系統，主導團隊招聘與架構落地",
      "導入 AI 工作流，將新功能雛形驗證縮短至 1.5 天內"
    ]
  ],
  "jobs": [
    {
      "title": "Senior Software Engineer",
      "company": "Independent（獨立產品與開源工具）",
      "period": "2026/01 – 至今",
      "groups": [
        {
          "subhead": "TaiwanHaul — 給東南亞旅客的台灣商品與價格指南（獨立產品，WIP）",
          "href": "https://taiwanhaul.com/",
          "bullets": [
            "以 Go 實作商品搜尋 API 處理查詢與排序邏輯，搭配 React 前端讓旅客行前查詢台灣商品與參考價",
            "設計價格新鮮度管理機制，資料過舊或不足時主動引導改向店家確認，避免提供過期報價",
            "部署於 Cloudflare Workers 與 D1 資料庫，兼顧邊緣低延遲與極低獨立維運成本"
          ]
        },
        {
          "subhead": "PickleScout — AI 自動化網站測試產生工具（個人開源專案，2026/05）",
          "href": "https://github.com/iskWang/PickleScout",
          "bullets": [
            "一週內完成並開源，以 Fastify、BullMQ 與 Redis 建立非同步任務佇列，負責失敗重試與執行狀態追蹤",
            "結合瀏覽器代理與自動修復機制走訪網站，自動產出 Gherkin 規格、Playwright 腳本與 GitHub Actions 設定",
            "匯出後日常 CI 即可直接穩定執行，不再依賴或呼叫 AI 模型"
          ]
        },
        {
          "subhead": "MCP Gateway — 整合 Obsidian 與 agentmemory 的遠端 MCP 端點（2026/11）",
          "href": "https://joshwang.dev/zh-tw/blog/agent-memory-remote-mcp-gateway",
          "bullets": [
            "透過 Cloudflare Tunnel 將本機 Obsidian 與 agentmemory 整併到單一遠端 MCP 端點，讓網頁版 Claude 接續終端機專案記憶",
            "以 Cloudflare Access 控管連線權限，並將 agentmemory 限縮為只開放 4 項必要記憶工具，降低暴露面"
          ]
        }
      ]
    },
    {
      "title": "資深工程師／經理",
      "company": "擁樂數據",
      "period": "2025/11 – 2026/01",
      "groups": [
        {
          "subhead": "發版流程優化與資安修補",
          "bullets": [
            "整併原本過度拆分的 5 條開發線為 2 條，重整 Monorepo 與 CI/CD 流程，降低團隊發版與維運負擔",
            "緊急修補 Next.js 中介層繞過重大資安漏洞（CVE-2025-29927），守住線上服務存取安全",
            "導入 Claude 搭配 Playwright MCP 自動產出 Gherkin 驗收測試，建立自動化驗收機制提升發版穩定度"
          ]
        }
      ]
    },
    {
      "title": "專案經理（技術職）",
      "company": "信義房屋",
      "period": "2025/05 – 2025/09",
      "groups": [
        {
          "subhead": "核心找屋系統開發與翻新",
          "bullets": [
            "負責高流量找屋網站的技術決策與實作，在既有 Google Maps 架構上如期上線「生活圈找屋」500 公尺範圍與多 POI 篩選功能",
            "導入 Claude Code 與 MCP 輔助開發，一天半內完成「AI 一鍵清空」功能雛形並加速 API 串接與需求驗證",
            "運用 AI 工具拆解並重構數十個既有模組，在持續迭代需求的同時清理長期累積的架構技術債"
          ]
        }
      ]
    },
    {
      "title": "Front-End Developer (Platform & Architecture)",
      "company": "TeamT5 杜浦數位安全",
      "period": "2021/10 – 2023/06",
      "borderBottom": false,
      "groups": [
        {
          "subhead": "資安產品架構規劃（ThreatSonar）",
          "bullets": [
            "擔任技術策略角色，負責前期可行性驗證與系統規劃，產出技術規格提供 4 人開發小組作為實作依據",
            "結合過去 Rails 後端開發背景，擔任產品前後端分離架構規劃與技術選型實驗顧問，建立後續開發依據"
          ]
        },
        {
          "subhead": "官方網站翻新與大型活動頁（CYBERSEC 2022/2023、InterOp23）",
          "bullets": [
            "主導官網雲端搬遷與翻新，成功降低 90% 雲端費用，網頁開啟速度從 2.47 秒縮短至 1.6 秒，檔案體積從 13.7MB 降至 8.4MB",
            "以 AWS S3、CloudFront 與 Next.js 取代原有 Firebase 與 Cloudinary，重構超過 50% 舊程式碼並與 MIS 盤點 DNS 紀錄減少重複查詢，同時以 TypeScript 與 AWS SDK 實作自動縮圖上傳系統，沿用同套部署架構交付多場大型活動網站",
            "主動盤查並發現外部廠商密碼明碼傳輸與權限漏洞，即時提報高層並推動改善"
          ]
        }
      ]
    },
    {
      "title": "Front-End Lead",
      "company": "海碩集團 鑫享科技 (OEC Group)",
      "period": "2019/05 – 2021/10",
      "groups": [
        {
          "subhead": "全球營運後台系統與團隊帶領",
          "bullets": [
            "負責招募 2 位中階工程師並帶領 3–4 人開發小組，主導工作排程、程式碼審查與跨部門溝通，參與跨國伺服器分離規劃，支援全球 50 國以上內部人員日常作業",
            "以 React 重建後台架構並透過 WebSocket 實作即時通知，提供中國與海外伺服器分離設計建議，設計單頁近百欄位的複雜表單驗證與效能控制，並於 2019 年率先導入 GitHub Actions 建立自動化部署（CI/CD）"
          ]
        },
        {
          "subhead": "多語系官方網站改版",
          "bullets": [
            "接手外部廠商靜態頁面，在一個月內完成 13 種語言的官方網站架構並順利上線",
            "採用 Next.js 搭配 i18n 多語系架構，兼顧網站載入效能與後續內容維護"
          ]
        }
      ]
    },
    {
      "title": "Web / Rails Developer",
      "company": "新創公司（Fullinn、CatFi、myTreat、Ecowork）",
      "period": "2014/07 – 2019/04",
      "borderBottom": false,
      "groups": [
        {
          "subhead": "全端開發與 API 設計 | Fullinn、myTreat、Ecowork（AWS 代理商）",
          "bullets": [
            "從 AWS 代理商（Ecowork）的後端開發起步，以 Ruby on Rails 與 Angular.js 進行全端開發，獨立實作客服後台系統",
            "使用 React.js 及 GraphQL 開發 OTA 設定平台及訂單系統，協助既有專案從 Redux 遷移至 Apollo 2.0",
            "主導初期 REST API 格式設計，建構 API 設計流程加速前後端協作"
          ]
        },
        {
          "subhead": "測試環境與開發流程建置 | Ecowork（AWS 代理商）",
          "bullets": [
            "研究並實作 Cucumber、RSpec 完成客戶自動化測試報告需求，協助 DevOps 同事建立自動測試環境",
            "導入 Vagrant 與統一上版作業流程，標準化開發環境讓新進同仁可迅速上手"
          ]
        },
        {
          "subhead": "旅宿建站架構與 SEO 優化 | Fullinn 滿房寶",
          "bullets": [
            "主導旅宿官網建站系統架構，以 Next.js Server-Side Rendering 打造 SEO 導向建站平台，首位客戶上線一週內即登上 Google 搜尋第一頁",
            "引入 Flow.js 及 ESLint，減少 Code Review 負擔並提升程式碼可靠度"
          ]
        },
        {
          "subhead": "跨平台手機 App 開發 | Fullinn、CatFi",
          "bullets": [
            "以 React Native、Redux 與 Redux-saga 開發跨平台行動應用程式，負責狀態管理與非同步資料流",
            "整合 Firebase Push Notification 與 Code Push，降低上架與維運成本，並串接 WebRTC / RTMP 即時影像傳輸"
          ]
        }
      ]
    }
  ],
  "project": {
    "title": "PickleScout — AI 自動化網站測試產生工具",
    "period": "2026/05",
    "subtitle": "個人開源專案",
    "href": "https://github.com/iskWang/PickleScout",
    "bullets": [
      "一週內完成並開源，以 Fastify、BullMQ 與 Redis 建立非同步任務佇列，負責失敗重試與執行狀態追蹤",
      "結合瀏覽器代理與自動修復機制走訪網站，自動產出 Gherkin 規格、Playwright 腳本與 GitHub Actions 設定，匯出後日常 CI 不需再呼叫 AI 模型"
    ],
    "tags": [
      "Node.js",
      "Fastify",
      "BullMQ",
      "Redis",
      "Playwright"
    ]
  },
  "projects": [
    {
      "title": "TaiwanHaul — 給東南亞旅客的台灣商品與價格指南",
      "period": "2026",
      "subtitle": "獨立產品 (WIP)",
      "href": "https://taiwanhaul.com/",
      "bullets": [
        "以 Go 實作商品搜尋 API 處理查詢與排序邏輯，搭配 React 前端與價格新鮮度管理機制，資料過舊時引導改向店家確認",
        "部署於 Cloudflare Workers 與 D1 資料庫，兼顧邊緣低延遲與極低獨立維運成本"
      ]
    },
    {
      "title": "PickleScout — AI 自動化網站測試產生工具",
      "period": "2026/05",
      "subtitle": "個人開源專案",
      "href": "https://github.com/iskWang/PickleScout",
      "bullets": [
        "一週內完成並開源，以 Fastify、BullMQ 與 Redis 建立非同步任務佇列，負責失敗重試與執行狀態追蹤",
        "結合瀏覽器代理與自動修復機制走訪網站，自動產出 Gherkin 規格、Playwright 腳本與 GitHub Actions 設定，匯出後日常 CI 不需再呼叫 AI 模型"
      ],
      "tags": [
        "Node.js",
        "Fastify",
        "BullMQ",
        "Redis",
        "Playwright"
      ]
    }
  ],
  "writing": [
    {
      "title": "agentmemory MCP Gateway：把本機記憶接上 Claude 與 ChatGPT",
      "href": "https://joshwang.dev/zh-tw/blog/agent-memory-remote-mcp-gateway"
    },
    {
      "title": "要 SSR 還是要控制權：我怎麼選 React 框架跟 TypeScript 後端",
      "href": "https://joshwang.dev/zh-tw/blog/react-ssr-backend-tradeoffs"
    }
  ],
  "education": {
    "school": "文藻外語大學　數位內容應用與管理系",
    "period": "2009/09 – 2013/06",
    "degree": ""
  },
  "skills": [
    {
      "cat": "Backend & Database",
      "val": "Node.js / Fastify / Go / Ruby on Rails / RESTful API / GraphQL / SQL / PostgreSQL / SQLite / Cloudflare D1 / Redis / BullMQ"
    },
    {
      "cat": "Frontend",
      "val": "TypeScript / React / Next.js / Vue 3 / Nuxt 3 / Pinia / Redux / Tailwind CSS"
    },
    {
      "cat": "Architecture & Infra",
      "val": "Monorepo / CI/CD / GitHub Actions / GitLab Runner / Docker / AWS / Cloudflare (Workers / Tunnel / Access)"
    },
    {
      "cat": "AI Workflow",
      "val": "Claude Code / MCP / Playwright MCP / Agent Workflow"
    },
    {
      "cat": "Testing",
      "val": "Playwright / Jest / Cucumber / RSpec"
    },
    {
      "cat": "Mobile",
      "val": "React Native / TestFlight"
    }
  ]
}
```
