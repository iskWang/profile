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

  test("rejects missing front matter", () => {
    expect(() => parseResumeMarkdown("no frontmatter")).toThrow("missing YAML front matter");
  });
});
