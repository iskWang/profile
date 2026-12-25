#!/usr/bin/env bun
import fs from "node:fs";
import path from "node:path";
import { loadPosts } from "./blog-content-rules.mjs";

const LANGS = ["zh", "en"];
const REQUIRED_META = ["schema", "lang", "name", "title"];
const DATA_HEADING = /^##\s+Resume Data\s*$/m;
const JSON_BLOCK = /```(?:json|resume-json)\s*\n([\s\S]*?)\n```/m;

function parseFrontMatter(source, filePath) {
  const match = source.match(/^---\s*\n([\s\S]*?)\n---\s*(?:\n|$)/);
  if (!match) throw new Error(`${filePath}: missing YAML front matter`);
  const values = {};
  for (const [index, line] of match[1].split(/\r?\n/).entries()) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const separator = line.indexOf(":");
    if (separator < 1) throw new Error(`${filePath}: invalid front matter line ${index + 1}`);
    values[line.slice(0, separator).trim()] = line.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

export function parseResumeMarkdown(source, filePath = "resume.md") {
  const meta = parseFrontMatter(source, filePath);
  for (const key of REQUIRED_META) if (!meta[key]) throw new Error(`${filePath}: missing front matter field '${key}'`);
  if (meta.schema !== "resume") throw new Error(`${filePath}: unsupported schema '${meta.schema}'`);
  if (!LANGS.includes(meta.lang)) throw new Error(`${filePath}: lang must be zh or en`);
  if (!DATA_HEADING.test(source)) throw new Error(`${filePath}: missing '## Resume Data' heading`);
  const block = source.match(JSON_BLOCK);
  if (!block) throw new Error(`${filePath}: missing JSON resume data block`);
  let data;
  try { data = JSON.parse(block[1]); } catch (error) { throw new Error(`${filePath}: invalid resume data JSON: ${error.message}`); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(`${filePath}: resume data must be an object`);
  if (data.name !== meta.name || data.title !== meta.title) throw new Error(`${filePath}: front matter and resume data disagree`);
  return { ...data, lang: meta.lang, schema: meta.schema };
}
export function readResumeFile(filePath) { return parseResumeMarkdown(fs.readFileSync(filePath, "utf8"), filePath); }
export function loadResumes(contentDir) {
  const resumes = {};
  for (const lang of LANGS) {
    const filePath = path.join(contentDir, `resume.${lang}.md`);
    const resume = readResumeFile(filePath);
    if (resume.lang !== lang) throw new Error(`${filePath}: filename language does not match front matter`);
    resumes[lang] = resume;
  }
  return resumes;
}
export function toWebContent(resume) {
  if (resume.web) return resume.web;
  const { lang, schema, ...data } = resume;
  const isZh = lang === "zh";
  const labels = isZh
    ? { about: "關於", experience: "經歷", projects: "專案", skills: "技能", contact: "聯繫", experienceTitle: "工作經歷", skillsTitle: "技能樹", contactTitle: "聯繫方式", projectsTitle: "個人專案", highlightsTitle: "特色亮點" }
    : { about: "about", experience: "experience", projects: "projects", skills: "skills", contact: "contact", experienceTitle: "Experience", skillsTitle: "Skill Tree", contactTitle: "Contact Me", projectsTitle: "Projects", highlightsTitle: "Highlights" };
  const categories = Object.fromEntries(data.skills.map(({ cat, val }) => [cat.toLowerCase().split(" ")[0], val.split(" / ")]));
  const projectItems = (data.projects?.length ? data.projects : [data.project]).map((proj) => {
    const isPickleScout = proj.title.includes("PickleScout");
    const isTaiwanHaul = proj.title.includes("TaiwanHaul");
    return {
      title: proj.title,
      url: proj.href,
      linkType: proj.href?.includes("github.com") ? "github" : "web",
      tags: proj.tags ?? (isTaiwanHaul
        ? ["React", "Go", "Cloudflare Workers", "D1"]
        : ["AI Agent", "E2E Testing", "LLM", "Open Source"]),
      brandImages: isPickleScout
        ? {
            logo: "/picklescout-logo.webp",
            slogan: "/picklescout-slogan.webp",
            sloganAlt: "PickleScout — Web Scraping & Data Navigation",
          }
        : isTaiwanHaul
          ? {
              logo: "/taiwanhaul-logo.webp",
              label: "TaiwanHaul",
              tagline: isZh ? "給東南亞旅客的台灣商品與價格指南" : "Taiwan Shopping & Price Guide",
            }
          : null,
      highlights: proj.bullets,
    };
  });
  const experienceItems = [];
  for (const job of data.jobs) {
    const jobHighlights = job.groups.flatMap((group) => group.bullets);
    if (job.webGroup) {
      const prev = experienceItems[experienceItems.length - 1];
      const subItems = job.groups.map((group, idx) => ({
        title: idx === 0 ? `${job.company} — ${job.title}` : job.company,
        ...(group.subhead ? { subtitle: group.subhead } : {}),
        ...(idx === 0 ? { period: job.period } : {}),
        ...(group.href ? { url: group.href } : {}),
        highlights: group.bullets,
      }));
      if (prev && prev._webGroup === job.webGroup) {
        prev.highlights.push(...jobHighlights);
        prev.subProjects.push(...subItems);
      } else {
        experienceItems.push({
          _webGroup: job.webGroup,
          company: "",
          role: job.webGroup,
          period: "",
          highlights: [...jobHighlights],
          subProjects: subItems,
        });
      }
      continue;
    }
    experienceItems.push({
      company: job.company,
      role: job.title,
      period: job.period,
      highlights: jobHighlights,
      subProjects: job.groups.map((group) => ({
        title: group.subhead ?? "",
        ...(group.href ? { url: group.href } : {}),
        highlights: group.bullets,
      })),
    });
  }
  const normalizedExperienceItems = experienceItems.map(({ _webGroup, ...item }) => item);
  return {
    nav: { about: labels.about, experience: labels.experience, projects: labels.projects, skills: labels.skills, contact: labels.contact },
    hero: { name: data.name, title: data.title, experience: data.summaryLines[0]?.match(/\d+\+ years|\d+\+ 年/)?.[0] ?? "", focus: "", location: data.location, welcome: isZh ? `您好，我是 ${data.name.split(" ")[0]}!` : `Hi, I'm ${data.name.split(" ")[0]}!`, description: data.heroDescription ?? data.summaryLines.join(" "), tags: [], resumeBtn: isZh ? "查看完整履歷 (PDF)" : "View Full Resume (PDF)", resumeUrl: isZh ? "/JoshWang_ZH_Resume.pdf" : "/JoshWang_EN_Resume.pdf" },
    experience: { title: labels.experienceTitle, subtitle: "// Recent positions", earlyExperience: "", items: normalizedExperienceItems },
    skills: { title: labels.skillsTitle, subtitle: "// Tech stack overview", categories: { frontend: "Frontend", backend: "Back-End", ai: "AI Workflow", mobile: "Mobile", testing: "Architecture & Infra", testing_extra: "Testing" } },
    contact: { title: labels.contactTitle, subtitle: "// Feel free to contact me 🐱", quote: isZh ? "樂於參與討論分享觀點，通常不是會議中最安靜的那位" : "Passionate about sharing perspectives; rarely the quietest one in the room.", downloadBtn: isZh ? "下載完整履歷" : "Download Full Resume" },
    highlights: { title: labels.highlightsTitle, items: data.achievements.flatMap(([left, right], i) => [{ emoji: ["🚀", "🤖", "⚙️", "🔐"][i], title: left, description: right, color: ["cyan", "amber", "emerald", "cyan"][i] }]) },
    projects: { title: labels.projectsTitle, subtitle: "// Side projects & Open source", items: projectItems },
    skillsData: { frontend: categories.frontend ?? [], backend: categories.backend ?? [], devops: categories.architecture ?? [], ai: categories.ai ?? [], mobile: categories.mobile ?? [], testing: categories.testing ?? [] },
  };
}
export function renderLlmsMarkdown(resumes) {
  const site = "https://joshwang.dev";
  const links = [
    `- [English resume](${site}/resume.en.md)`,
    `- [中文履歷](${site}/resume.zh.md)`,
    `- [English PDF](${site}/JoshWang_EN_Resume.pdf)`,
    `- [中文 PDF](${site}/JoshWang_ZH_Resume.pdf)`,
    `- [Sitemap](${site}/sitemap.xml)`,
    `- [API catalog](${site}/.well-known/api-catalog)`,
    `- [Agent profile](${site}/.well-known/agent-skills/get-profile.md)`,
    `- [中文部落格 (Markdown)](${site}/zh-tw/blog/index.md)`,
    `- [English Blog (Markdown)](${site}/en/blog/index.md)`,
    `- [中文 RSS](${site}/zh-tw/blog/rss.xml)`,
    `- [English RSS](${site}/en/blog/rss.xml)`,
    `- [Token 用量](${site}/zh-tw/usage)`,
    `- [Token usage](${site}/en/usage)`,
    `- [Token usage data (JSON)](${site}/api/token-usage.json)`,
    `- [Go 實戰手冊（給資深 JS/TS 工程師）](${site}/go-handbook)`,
  ].join("\n");
  const sections = ["en", "zh"].map((lang) => {
    const resume = resumes[lang];
    const jobs = resume.jobs.map((job) => `- **${job.title}** — ${job.company} (${job.period})`).join("\n");
    const heading = lang === "en" ? "English profile" : "中文個人資料";
    const label = lang === "en" ? "Experience" : "工作經歷";
    return `## ${heading}\n\n**${resume.name} — ${resume.title}**\n\n${resume.location}\n\n${resume.summaryLines.join("\n\n")}\n\n### ${label}\n${jobs}`;
  }).join("\n\n");

  const { posts } = loadPosts();
  const recentPosts = posts.filter(post => !post.data.draft)
    .sort((a, b) => b.data.date.localeCompare(a.data.date))
    .map(post => `- [${post.data.title}](${site}/${post.lang === "zh" ? "zh-tw" : "en"}/blog/${post.slug}.md) (${post.data.date}) — ${post.data.summary}`)
    .join("\n");
  return `# Josh Wang — Resume\n\n> Senior Software Engineer with 10+ years of experience across Rails, Node.js, and Go backend services, cloud architecture, CI/CD automation, and AI developer tooling.\n\n## Files and machine-readable resources\n\n${links}\n\n${sections}\n\n## Recent blog posts\n\n${recentPosts}\n`;
}
export function generate({ contentDir, generatedFile, publicDir }) {
  const resumes = loadResumes(contentDir);
  const web = { zh: toWebContent(resumes.zh), en: toWebContent(resumes.en) };
  fs.mkdirSync(path.dirname(generatedFile), { recursive: true });
  fs.writeFileSync(generatedFile, `// Generated by scripts/resume-content.mjs. Do not edit.\nexport const CONTENT = ${JSON.stringify(web, null, 2)};\n`);
  fs.mkdirSync(publicDir, { recursive: true });
  for (const lang of LANGS) {
    fs.copyFileSync(path.join(contentDir, `resume.${lang}.md`), path.join(publicDir, `resume.${lang}.md`));
  }
  fs.writeFileSync(path.join(publicDir, "llms.txt"), renderLlmsMarkdown(resumes));
  return { resumes, web };
}
if (import.meta.main) {
  const profileDir = path.resolve(import.meta.dir, "..");
  const result = generate({ contentDir: path.join(profileDir, "content"), generatedFile: path.join(profileDir, "src/generated/content.js"), publicDir: path.join(profileDir, "public") });
  console.log(`Generated Web content and llms.txt for ${Object.keys(result.resumes).join(", ")}.`);
}
