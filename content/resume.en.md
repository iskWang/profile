---
schema: resume
lang: en
name: Josh Wang
title: Senior Software Engineer
---

# Josh Wang — Resume

Senior Software Engineer | Software engineer working across backend services, full-stack architecture, cloud operations, and automated developer tooling

## Summary
- 10+ years of software development experience across Rails and Node.js (Fastify) backend services, database design, and AWS / Cloudflare infrastructure, recently building Go search APIs for independent products
- Led architecture for 7+ web systems and 2 mobile apps, hired and led 3–4 person teams, and often step in to untangle legacy debt, integrate data flows, and streamline monorepos and CI/CD pipelines
- Lately focused on async job queues, test automation, and AI workflows — mostly because tasks that can reliably retry in a queue shouldn't wake humans up after hours

## Experience
### Senior Software Engineer — Independent (Product & Developer Tooling)
Jan 2026 – Present
#### [TaiwanHaul — Taiwan Shopping & Price Guide for Southeast Asian Travelers (Independent Product, WIP)](https://taiwanhaul.com/)
- Built the product search and ranking API in Go, paired with a React frontend so travelers can look up Taiwanese products and reference prices before their trip
- Designed price-freshness workflows that direct users to verify in-store when pricing data is stale or insufficient
- Deployed on Cloudflare Workers and D1 to keep edge latency low and independent operating costs minimal
#### [PickleScout — AI-Driven E2E Website Test Generator (Open Source, May 2026)](https://github.com/iskWang/PickleScout)
- Built and open-sourced in one week, using Fastify, BullMQ, and Redis to run an async job queue with retries and status tracking
- Paired a browser agent with self-healing logic to explore websites and export Gherkin specs, Playwright tests, and GitHub Actions workflows
- Designed exported test suites to run deterministically in daily CI with zero runtime AI model calls
#### [MCP Gateway — Remote MCP Endpoint for Obsidian & agentmemory (Nov 2026)](https://joshwang.dev/en/blog/agent-memory-remote-mcp-gateway)
- Connected local Obsidian vaults and agentmemory behind a single remote MCP endpoint via Cloudflare Tunnel so Claude on the web can continue terminal project memory
- Gated connections with Cloudflare Access and scoped agentmemory down to 4 essential memory tools to minimize exposure

### Senior Engineer / Manager — 擁樂數據
Nov 2025 – Jan 2026
#### Release Workflow Optimization & Security Patching
- Consolidated 5 fragmented development branches into 2 and restructured the Monorepo and CI/CD pipeline to cut release and maintenance overhead
- Urgently patched the critical Next.js middleware bypass vulnerability (CVE-2025-29927) to protect production access security
- Introduced Claude with Playwright MCP to auto-generate Gherkin acceptance tests, establishing automated acceptance checks for more reliable releases

### Project Manager (technical individual contributor) — Sinyi Realty (信義房屋)
May – Sep 2025
#### Core Property Search System Evolution
- Owned technical decisions and hands-on development on a high-traffic property search platform, shipping 500m neighborhood search and multi-POI filtering on top of Google Maps on schedule
- Introduced Claude Code and MCP-assisted workflows to deliver an "AI One-Click Clear" feature prototype in 1.5 days, speeding up API integration and requirement validation
- Used AI tooling to decompose and refactor dozens of legacy modules, clearing long-standing architectural debt while iterating on product requirements

### Front-End Developer (Platform & Architecture) — TeamT5 (Cybersecurity)
Oct 2021 – Jun 2023
#### ThreatSonar Product Architecture Planning
- Acted as a technical strategy advisor handling early feasibility validation and system planning, delivering technical specifications to guide a 4-person engineering team
- Leveraged prior Rails backend experience to advise on frontend/backend separation architecture and run technical selection experiments as the foundation for implementation
#### Website Cloud Migration & Event Platforms (CYBERSEC 2022/2023, InterOp23)
- Led the official website cloud migration and rebuild, cutting cloud costs by 90%, reducing page load time from 2.47s to 1.6s, and shrinking total page weight from 13.7MB to 8.4MB
- Replaced Firebase and Cloudinary with AWS S3, CloudFront, and Next.js, refactored 50%+ of legacy code, audited DNS records with MIS to eliminate redundant queries, built an auto-thumbnail file upload system with TypeScript and AWS SDK, and reused the same static deployment pipeline for major event sites
- Proactively identified plaintext password transmission and auth flaws in an external vendor system, escalating to leadership to drive remediation

### Front-End Lead — OEC Group
May 2019 – Oct 2021
#### Global Back-Office Platform & Team Leadership
- Hired 2 mid-level engineers and led a 3–4 person team, owning sprint planning, code reviews, and cross-department alignment while participating in regional server separation planning for internal users across 50+ countries
- Rebuilt the back-office architecture with React and WebSocket real-time notifications, advised on China and overseas server separation, engineered validated forms with nearly 100 fields for performance, and pioneered GitHub Actions CI/CD adoption in Aug 2019
#### Multilingual Official Website Rebuild
- Took over static HTML/CSS from an external vendor and launched a 13-language official website architecture within one month
- Implemented with Next.js and i18n routing to balance page load performance with ongoing content maintainability

### Web / Rails Developer — Startups (Fullinn, CatFi, myTreat, Ecowork)
Jul 2014 – Apr 2019
#### Full-Stack Development & API Design | Fullinn, myTreat, Ecowork (AWS Partner)
- Started in backend development at an AWS partner (Ecowork), delivering full-stack features and a standalone customer service back-office with Ruby on Rails and Angular.js
- Built an OTA configuration platform and booking order system with React.js and GraphQL, migrating existing projects from Redux to Apollo 2.0
- Led initial REST API format design, establishing API conventions to streamline backend and frontend collaboration
#### Testing & Dev Workflow | Ecowork (AWS Partner)
- Implemented Cucumber and RSpec to fulfill client automated test report requirements and assisted DevOps in building automated test environments
- Introduced Vagrant and unified deployment workflows to standardize local development environments for faster onboarding
#### Website Builder Architecture & SEO | Fullinn
- Led hotel website builder architecture with Next.js SSR for SEO, where the first client ranked on Google's first page within one week of launch
- Introduced Flow.js and ESLint to reduce code review overhead and improve code reliability
#### Cross-Platform Mobile Apps | Fullinn, CatFi
- Built cross-platform mobile apps with React Native, Redux, and Redux-saga to manage state and async data flows
- Integrated Firebase Push Notification and Code Push to lower release and operational costs, and connected WebRTC / RTMP live video streaming

## Selected Writing
- [agentmemory MCP Gateway for Claude and ChatGPT](https://joshwang.dev/en/blog/agent-memory-remote-mcp-gateway)
- [React SSR & TypeScript Backend: SSR or Control](https://joshwang.dev/en/blog/react-ssr-backend-tradeoffs)

## Education
Wenzao Ursuline University of Languages — B.A. Digital Content Application and Management (Sep 2009 – Jun 2013)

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
  "subtitle": "Software engineer working across backend services, full-stack architecture, cloud operations, and automated developer tooling",
  "heroDescription": "10+ years of software development experience across Rails, Node.js, and Go backend services, cloud architecture, and AI developer tooling — because tasks that can reliably retry in a queue shouldn't wake humans up after hours",
  "location": "Taipei, Taiwan",
  "email": "spjay1@gmail.com",
  "site": "joshwang.dev",
  "siteHref": "https://joshwang.dev",
  "pdfHideProjects": true,
  "sectionLabels": {
    "summary": "Summary",
    "achievements": "Key Achievements",
    "experience": "Experience",
    "projects": "Projects",
    "writing": "Selected Writing",
    "education": "Education",
    "skills": "Skills"
  },
  "summaryLines": [
    "10+ years of software development experience across Rails and Node.js (Fastify) backend services, database design, and AWS / Cloudflare infrastructure, recently building Go search APIs for independent products",
    "Led architecture for 7+ web systems and 2 mobile apps, hired and led 3–4 person teams, and often step in to untangle legacy debt, integrate data flows, and streamline monorepos and CI/CD pipelines",
    "Lately focused on async job queues, test automation, and AI workflows — mostly because tasks that can reliably retry in a queue shouldn't wake humans up after hours"
  ],
  "achievements": [
    [
      "Built independent products & AI test tools with Go, Fastify, and Cloudflare",
      "Cut cloud costs by 90% and page load time to 1.6s"
    ],
    [
      "Supported systems across 50+ countries while hiring and leading teams",
      "Cut AI-assisted feature prototype validation to 1.5 days"
    ]
  ],
  "jobs": [
    {
      "title": "Senior Software Engineer",
      "company": "Independent (Product & Developer Tooling)",
      "period": "Jan 2026 – Present",
      "groups": [
        {
          "subhead": "TaiwanHaul — Taiwan Shopping & Price Guide for Southeast Asian Travelers (Independent Product, WIP)",
          "href": "https://taiwanhaul.com/",
          "bullets": [
            "Built the product search and ranking API in Go, paired with a React frontend so travelers can look up Taiwanese products and reference prices before their trip",
            "Designed price-freshness workflows that direct users to verify in-store when pricing data is stale or insufficient",
            "Deployed on Cloudflare Workers and D1 to keep edge latency low and independent operating costs minimal"
          ]
        },
        {
          "subhead": "PickleScout — AI-Driven E2E Website Test Generator (Open Source, May 2026)",
          "href": "https://github.com/iskWang/PickleScout",
          "bullets": [
            "Built and open-sourced in one week, using Fastify, BullMQ, and Redis to run an async job queue with retries and status tracking",
            "Paired a browser agent with self-healing logic to explore websites and export Gherkin specs, Playwright tests, and GitHub Actions workflows",
            "Designed exported test suites to run deterministically in daily CI with zero runtime AI model calls"
          ]
        },
        {
          "subhead": "MCP Gateway — Remote MCP Endpoint for Obsidian & agentmemory (Nov 2026)",
          "href": "https://joshwang.dev/en/blog/agent-memory-remote-mcp-gateway",
          "bullets": [
            "Connected local Obsidian vaults and agentmemory behind a single remote MCP endpoint via Cloudflare Tunnel so Claude on the web can continue terminal project memory",
            "Gated connections with Cloudflare Access and scoped agentmemory down to 4 essential memory tools to minimize exposure"
          ]
        }
      ]
    },
    {
      "title": "Senior Engineer / Manager",
      "company": "擁樂數據",
      "period": "Nov 2025 – Jan 2026",
      "groups": [
        {
          "subhead": "Release Workflow Optimization & Security Patching",
          "bullets": [
            "Consolidated 5 fragmented development branches into 2 and restructured the Monorepo and CI/CD pipeline to cut release and maintenance overhead",
            "Urgently patched the critical Next.js middleware bypass vulnerability (CVE-2025-29927) to protect production access security",
            "Introduced Claude with Playwright MCP to auto-generate Gherkin acceptance tests, establishing automated acceptance checks for more reliable releases"
          ]
        }
      ]
    },
    {
      "title": "Project Manager (technical individual contributor)",
      "company": "Sinyi Realty (信義房屋)",
      "period": "May – Sep 2025",
      "groups": [
        {
          "subhead": "Core Property Search System Evolution",
          "bullets": [
            "Owned technical decisions and hands-on development on a high-traffic property search platform, shipping 500m neighborhood search and multi-POI filtering on top of Google Maps on schedule",
            "Introduced Claude Code and MCP-assisted workflows to deliver an \"AI One-Click Clear\" feature prototype in 1.5 days, speeding up API integration and requirement validation",
            "Used AI tooling to decompose and refactor dozens of legacy modules, clearing long-standing architectural debt while iterating on product requirements"
          ]
        }
      ]
    },
    {
      "title": "Front-End Developer (Platform & Architecture)",
      "company": "TeamT5 (Cybersecurity)",
      "period": "Oct 2021 – Jun 2023",
      "borderBottom": false,
      "groups": [
        {
          "subhead": "ThreatSonar Product Architecture Planning",
          "bullets": [
            "Acted as a technical strategy advisor handling early feasibility validation and system planning, delivering technical specifications to guide a 4-person engineering team",
            "Leveraged prior Rails backend experience to advise on frontend/backend separation architecture and run technical selection experiments as the foundation for implementation"
          ]
        },
        {
          "subhead": "Website Cloud Migration & Event Platforms (CYBERSEC 2022/2023, InterOp23)",
          "bullets": [
            "Led the official website cloud migration and rebuild, cutting cloud costs by 90%, reducing page load time from 2.47s to 1.6s, and shrinking total page weight from 13.7MB to 8.4MB",
            "Replaced Firebase and Cloudinary with AWS S3, CloudFront, and Next.js, refactored 50%+ of legacy code, audited DNS records with MIS to eliminate redundant queries, built an auto-thumbnail file upload system with TypeScript and AWS SDK, and reused the same static deployment pipeline for major event sites",
            "Proactively identified plaintext password transmission and auth flaws in an external vendor system, escalating to leadership to drive remediation"
          ]
        }
      ]
    },
    {
      "title": "Front-End Lead",
      "company": "OEC Group",
      "period": "May 2019 – Oct 2021",
      "groups": [
        {
          "subhead": "Global Back-Office Platform & Team Leadership",
          "bullets": [
            "Hired 2 mid-level engineers and led a 3–4 person team, owning sprint planning, code reviews, and cross-department alignment while participating in regional server separation planning for internal users across 50+ countries",
            "Rebuilt the back-office architecture with React and WebSocket real-time notifications, advised on China and overseas server separation, engineered validated forms with nearly 100 fields for performance, and pioneered GitHub Actions CI/CD adoption in Aug 2019"
          ]
        },
        {
          "subhead": "Multilingual Official Website Rebuild",
          "bullets": [
            "Took over static HTML/CSS from an external vendor and launched a 13-language official website architecture within one month",
            "Implemented with Next.js and i18n routing to balance page load performance with ongoing content maintainability"
          ]
        }
      ]
    },
    {
      "title": "Web / Rails Developer",
      "company": "Startups (Fullinn, CatFi, myTreat, Ecowork)",
      "period": "Jul 2014 – Apr 2019",
      "borderBottom": false,
      "groups": [
        {
          "subhead": "Full-Stack Development & API Design | Fullinn, myTreat, Ecowork (AWS Partner)",
          "bullets": [
            "Started in backend development at an AWS partner (Ecowork), delivering full-stack features and a standalone customer service back-office with Ruby on Rails and Angular.js",
            "Built an OTA configuration platform and booking order system with React.js and GraphQL, migrating existing projects from Redux to Apollo 2.0",
            "Led initial REST API format design, establishing API conventions to streamline backend and frontend collaboration"
          ]
        },
        {
          "subhead": "Testing & Dev Workflow | Ecowork (AWS Partner)",
          "bullets": [
            "Implemented Cucumber and RSpec to fulfill client automated test report requirements and assisted DevOps in building automated test environments",
            "Introduced Vagrant and unified deployment workflows to standardize local development environments for faster onboarding"
          ]
        },
        {
          "subhead": "Website Builder Architecture & SEO | Fullinn",
          "bullets": [
            "Led hotel website builder architecture with Next.js SSR for SEO, where the first client ranked on Google's first page within one week of launch",
            "Introduced Flow.js and ESLint to reduce code review overhead and improve code reliability"
          ]
        },
        {
          "subhead": "Cross-Platform Mobile Apps | Fullinn, CatFi",
          "bullets": [
            "Built cross-platform mobile apps with React Native, Redux, and Redux-saga to manage state and async data flows",
            "Integrated Firebase Push Notification and Code Push to lower release and operational costs, and connected WebRTC / RTMP live video streaming"
          ]
        }
      ]
    }
  ],
  "project": {
    "title": "PickleScout — AI-Driven E2E Website Test Generator",
    "period": "May 2026",
    "subtitle": "Open Source Side Project",
    "href": "https://github.com/iskWang/PickleScout",
    "bullets": [
      "Built and open-sourced in one week, using Fastify, BullMQ, and Redis to run an async job queue with retries and status tracking",
      "Paired a browser agent with self-healing logic to export Gherkin specs, Playwright tests, and GitHub Actions workflows that run in daily CI with zero runtime AI calls"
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
      "title": "TaiwanHaul — Taiwan Shopping & Price Guide for Southeast Asian Travelers",
      "period": "2026",
      "subtitle": "Independent Product (WIP)",
      "href": "https://taiwanhaul.com/",
      "bullets": [
        "Built the product search and ranking API in Go with a React frontend and price-freshness workflows that direct users to verify in-store when pricing is stale",
        "Deployed on Cloudflare Workers and D1 to keep edge latency low and independent operating costs minimal"
      ]
    },
    {
      "title": "PickleScout — AI-Driven E2E Website Test Generator",
      "period": "May 2026",
      "subtitle": "Open Source Side Project",
      "href": "https://github.com/iskWang/PickleScout",
      "bullets": [
        "Built and open-sourced in one week, using Fastify, BullMQ, and Redis to run an async job queue with retries and status tracking",
        "Paired a browser agent with self-healing logic to export Gherkin specs, Playwright tests, and GitHub Actions workflows that run in daily CI with zero runtime AI calls"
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
      "title": "agentmemory MCP Gateway for Claude and ChatGPT",
      "href": "https://joshwang.dev/en/blog/agent-memory-remote-mcp-gateway"
    },
    {
      "title": "React SSR & TypeScript Backend: SSR or Control",
      "href": "https://joshwang.dev/en/blog/react-ssr-backend-tradeoffs"
    }
  ],
  "education": {
    "school": "Wenzao Ursuline University of Languages",
    "period": "Sep 2009 – Jun 2013",
    "degree": "B.A. Digital Content Application and Management"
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
