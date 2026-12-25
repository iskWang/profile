import { describe, expect, test } from "bun:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPosts } from "./blog-content-rules.mjs";
import { loadResumes, parseResumeMarkdown, renderLlmsMarkdown, toWebContent } from "./resume-content.mjs";

const profileDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resumes = loadResumes(path.join(profileDir, "content"));

describe("resume Markdown source", () => {
  test("does not retain the removed contract qualifier", () => {
    const llms = renderLlmsMarkdown(resumes);
    const web = `${JSON.stringify(toWebContent(resumes.zh))}${JSON.stringify(toWebContent(resumes.en))}`;
    expect(llms).not.toContain("Contract-based");
    expect(web).not.toContain("Contract-based");
  });

  test("includes public blog resources without exposing private metadata", () => {
    const llms = renderLlmsMarkdown(resumes);
    expect(llms).toContain("https://joshwang.dev/zh-tw/blog/index.md");
    expect(llms).toContain("https://joshwang.dev/en/blog/index.md");
    expect(llms).toContain("https://joshwang.dev/zh-tw/blog/rss.xml");
    expect(llms).toContain("https://joshwang.dev/en/blog/rss.xml");
    expect(llms).toContain("https://joshwang.dev/zh-tw/usage");
    expect(llms).toContain("https://joshwang.dev/en/usage");
    expect(llms).toContain("https://joshwang.dev/api/token-usage.json");
    expect(llms).toContain("https://joshwang.dev/go-handbook");
    expect(llms).toContain("## Recent blog posts");
    expect(llms).not.toContain("vault_path");
    expect(llms).not.toContain("30_Resources/");
    const { posts } = loadPosts();
    for (const post of posts.filter(post => post.data.draft)) expect(llms).not.toContain(post.data.title);
  });

  test("exports both TaiwanHaul and PickleScout for both locales without sharing PickleScout branding", () => {
    for (const lang of ["zh", "en"]) {
      const web = toWebContent(resumes[lang]);
      expect(web.projects.items).toHaveLength(2);
      const [taiwanHaul, pickleScout] = web.projects.items;
      expect(taiwanHaul.title).toContain("TaiwanHaul");
      expect(taiwanHaul.linkType).toBe("web");
      expect(taiwanHaul.brandImages?.logo).toBe("/taiwanhaul-logo.webp");
      expect(taiwanHaul.brandImages?.slogan).toBeUndefined();
      expect(pickleScout.title).toContain("PickleScout");
      expect(pickleScout.linkType).toBe("github");
      expect(pickleScout.brandImages?.logo).toBe("/picklescout-logo.webp");

      const independentSubProjects = web.experience.items[0].subProjects;
      expect(independentSubProjects.map((item) => item.url)).toEqual([
        "https://taiwanhaul.com/",
        "https://github.com/iskWang/PickleScout",
        `https://joshwang.dev/${lang === "zh" ? "zh-tw" : "en"}/blog/agent-memory-remote-mcp-gateway`,
      ]);
    }
  });

  test("groups recent full-time roles on the web card while keeping separate llms.txt entries and intact Cloudflare skill tag", () => {
    const llms = renderLlmsMarkdown(resumes);
    expect(llms).toContain("- **資深工程師／經理** — 擁樂數據 (2025/11 – 2026/01)");
    expect(llms).toContain("- **專案經理（技術職）** — 信義房屋 (2025/05 – 2025/09)");
    expect(llms).toContain("- **Senior Engineer / Manager** — 擁樂數據 (Nov 2025 – Jan 2026)");
    expect(llms).toContain("- **Project Manager (technical individual contributor)** — Sinyi Realty (信義房屋) (May – Sep 2025)");

    const zhCard = toWebContent(resumes.zh).experience.items[1];
    expect(zhCard.role).toBe("近期正職經歷");
    expect(zhCard.company).toBe("");
    expect(zhCard.period).toBe("");
    expect(zhCard.subProjects.map(({ title, subtitle, period }) => ({ title, subtitle, period }))).toEqual([
      { title: "擁樂數據 — 資深工程師／經理", subtitle: "發版流程優化與自動化驗收", period: "2025/11 – 2026/01" },
      { title: "信義房屋 — 專案經理（技術職）", subtitle: "核心找屋系統開發與翻新", period: "2025/05 – 2025/09" },
    ]);

    const enCard = toWebContent(resumes.en).experience.items[1];
    expect(enCard.role).toBe("Recent Full-Time Roles");
    expect(enCard.company).toBe("");
    expect(enCard.period).toBe("");
    expect(enCard.subProjects.map(({ title, subtitle, period }) => ({ title, subtitle, period }))).toEqual([
      { title: "擁樂數據 — Senior Engineer / Manager", subtitle: "Release Workflow Optimization & Automated Acceptance Testing", period: "Nov 2025 – Jan 2026" },
      { title: "Sinyi Realty (信義房屋) — Project Manager (technical individual contributor)", subtitle: "Core Property Search System Evolution", period: "May – Sep 2025" },
    ]);

    const synthetic = structuredClone(resumes.en);
    synthetic.jobs[1].groups[0].href = "https://example.com/case-study";
    const syntheticCard = toWebContent(synthetic).experience.items[1];
    expect(syntheticCard.subProjects[0].url).toBe("https://example.com/case-study");
    expect(syntheticCard.subProjects[0].subtitle).toBe("Release Workflow Optimization & Automated Acceptance Testing");

    for (const lang of ["zh", "en"]) {
      const devops = toWebContent(resumes[lang]).skillsData.devops;
      expect(devops).toContain("Cloudflare (Workers, Tunnel, Access, DNS, CDN)");
      expect(devops).not.toContain("Cloudflare (Workers");
      expect(devops).not.toContain("Access)");
    }
  });

  test("rejects missing front matter", () => {
    expect(() => parseResumeMarkdown("no frontmatter")).toThrow("missing YAML front matter");
  });
});
