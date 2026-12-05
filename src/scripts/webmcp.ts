import { z } from 'zod';

type BlogPost = {
  lang: string;
  slug: string;
  url?: string;
  title: string;
  date?: string;
  updated?: string | null;
  summary: string;
  topics: string[];
  [key: string]: unknown;
};

type ModelTokens = {
  input?: number;
  output?: number;
  cacheRead?: number;
  cacheWrite?: number;
};

type UsageDay = {
  date: string;
  models: Record<string, ModelTokens>;
};

type TokenUsageData = {
  dataThrough: string;
  days: UsageDay[];
};

type ToolResult = {
  isError?: boolean;
  content: Array<{ type: 'text'; text: string }>;
};

type Tool = {
  name: string;
  description: string;
  inputSchema: object;
  outputSchema?: object;
  annotations: { readOnlyHint: boolean };
  execute: (input?: unknown, context?: { signal?: AbortSignal }) => Promise<ToolResult> | ToolResult;
};

type ModelContext = {
  registerTool: (tool: Tool, options: { signal: AbortSignal }) => void | Promise<void>;
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const LOCALES = ['zh-tw', 'en'] as const;
const PAGES = ['home', 'blog', 'usage', 'post'] as const;
const SECTIONS = ['about', 'projects', 'skills', 'experience', 'contact'] as const;
const RESOURCES = ['overview', 'resume-en', 'resume-zh'] as const;
const THEMES = ['light', 'dark'] as const;

const isBlogPost = (post: unknown): post is BlogPost => Boolean(
  post && typeof post === 'object'
  && 'title' in post && typeof post.title === 'string'
  && 'summary' in post && typeof post.summary === 'string'
  && 'lang' in post && typeof post.lang === 'string'
  && 'topics' in post && Array.isArray(post.topics) && post.topics.every((topic: unknown) => typeof topic === 'string')
);

const isIsoDate = (value: unknown): value is string => (
  typeof value === 'string' && ISO_DATE_PATTERN.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`))
);

const isPlainRecord = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

const isTokenUsageData = (data: unknown): data is TokenUsageData => Boolean(
  isPlainRecord(data)
  && isIsoDate(data.dataThrough)
  && Array.isArray(data.days)
  && data.days.every((day: unknown) => Boolean(
    isPlainRecord(day)
    && isIsoDate(day.date)
    && isPlainRecord(day.models)
    && Object.values(day.models).every((entry) => isPlainRecord(entry))
  ))
);

const searchInput = z.object({
  query: z.string().optional(),
  topic: z.string().optional(),
  lang: z.enum(LOCALES).optional(),
  limit: z.number().int().min(1).max(20).default(10),
}).strict();

const getPostInput = z.object({
  slug: z.string().regex(SLUG_PATTERN, 'Expected a kebab-case slug like "my-post-title"'),
  lang: z.enum(LOCALES).default('zh-tw'),
}).strict();

const profileInput = z.object({
  resource: z.enum(RESOURCES).default('overview'),
}).strict();

const tokenUsageInput = z.object({
  days: z.number().int().min(1).max(365).optional(),
  topModels: z.number().int().min(1).max(20).default(6),
}).strict();

const navigateInput = z.object({
  page: z.enum(PAGES).optional(),
  lang: z.enum(LOCALES).optional(),
  section: z.enum(SECTIONS).optional(),
  slug: z.string().regex(SLUG_PATTERN, 'Expected a kebab-case slug').optional(),
}).strict();

const themeInput = z.object({
  theme: z.enum(THEMES),
}).strict();

const jsonResult = (value: unknown): ToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
});

const textResult = (text: string): ToolResult => ({
  content: [{ type: 'text', text }],
});

const errorResult = (message: string): ToolResult => ({
  isError: true,
  content: [{ type: 'text', text: message }],
});

function parseInput<T>(schema: z.ZodType<T>, input: unknown): { ok: true; data: T } | { ok: false; result: ToolResult } {
  const parsed = schema.safeParse(input ?? {});
  if (parsed.success) return { ok: true, data: parsed.data };
  const details = parsed.error.issues
    .map((issue) => `${issue.path.length ? issue.path.join('.') : 'input'}: ${issue.message}`)
    .join('; ');
  return { ok: false, result: errorResult(`Invalid input: ${details}`) };
}

function getCurrentLocale(): 'zh-tw' | 'en' {
  const pathname = typeof location !== 'undefined' ? location.pathname : '';
  return /^\/en(?:\/|$)/.test(pathname) ? 'en' : 'zh-tw';
}

function addUtcDays(dateStr: string, delta: number): string {
  return new Date(Date.parse(`${dateStr}T00:00:00Z`) + delta * 86_400_000).toISOString().slice(0, 10);
}

(async () => {
  const documentContext = typeof document !== 'undefined' && 'modelContext' in document ? document.modelContext : undefined;
  const navigatorContext = typeof navigator !== 'undefined' && 'modelContext' in navigator ? navigator.modelContext : undefined;
  const mc = (documentContext ?? navigatorContext) as ModelContext | undefined;
  if (!mc || typeof mc.registerTool !== 'function') return;

  const controller = new AbortController();
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', () => controller.abort(), { once: true });
  }

  let blogIndex: Promise<BlogPost[]> | undefined;
  const getPosts = () => {
    blogIndex ??= (async () => {
      const response = await fetch('/blog-index.json', { signal: controller.signal });
      if (!response.ok) throw new Error(`Blog index request failed: ${response.status}`);
      const data: unknown = await response.json();
      const posts = Array.isArray(data)
        ? data
        : isPlainRecord(data) && 'posts' in data
          ? data.posts
          : undefined;
      if (!Array.isArray(posts) || !posts.every(isBlogPost)) throw new Error('Blog index has an invalid format');
      return posts;
    })().catch((error) => {
      blogIndex = undefined;
      throw error;
    });
    return blogIndex;
  };

  const tools: Tool[] = [
    {
      name: 'search_blog_posts',
      description: "Search or filter Josh Wang's published blog posts by keyword, topic tag, or language.",
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Keyword substring in title, summary, or topics' },
          topic: { type: 'string', description: 'Exact kebab-case topic tag' },
          lang: { type: 'string', enum: [...LOCALES] },
          limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
        },
        additionalProperties: false,
      },
      outputSchema: {
        type: 'object',
        properties: {
          total: { type: 'integer' },
          posts: { type: 'array', items: { type: 'object' } },
          availableTopics: { type: 'array', items: { type: 'string' } },
        },
      },
      annotations: { readOnlyHint: true },
      execute: async (input = {}) => {
        const parsed = parseInput(searchInput, input);
        if (!parsed.ok) return parsed.result;
        const { query, topic, lang, limit } = parsed.data;
        let posts: BlogPost[];
        try {
          posts = await getPosts();
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unable to load blog index.';
          return errorResult(`Failed to load blog posts: ${message}`);
        }
        const availableTopics = [...new Set(posts.flatMap((post) => post.topics))].sort();
        if (topic && !availableTopics.includes(topic)) {
          return errorResult(`Unknown topic "${topic}". Available topics: ${availableTopics.join(', ')}`);
        }
        const needle = query?.toLocaleLowerCase();
        const matched = posts.filter((post) => (
          (!lang || (lang === 'zh-tw' ? post.lang === 'zh-tw' || post.lang === 'zh' : post.lang === lang))
          && (!topic || post.topics.includes(topic))
          && (!needle || [post.title, post.summary, ...post.topics].some((value) => String(value).toLocaleLowerCase().includes(needle)))
        ));
        return jsonResult({
          total: matched.length,
          posts: matched.slice(0, limit),
          availableTopics,
        });
      },
    },

    {
      name: 'get_blog_post',
      description: "Fetch the full Markdown content of a specific blog post by slug and language.",
      inputSchema: {
        type: 'object',
        properties: {
          slug: { type: 'string', pattern: SLUG_PATTERN.source, description: 'Kebab-case blog post slug' },
          lang: { type: 'string', enum: [...LOCALES], default: 'zh-tw' },
        },
        required: ['slug'],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: async (input = {}, { signal } = {}) => {
        const parsed = parseInput(getPostInput, input);
        if (!parsed.ok) return parsed.result;
        const { slug, lang } = parsed.data;
        const response = await fetch(`/${lang}/blog/${slug}.md`, { signal });
        if (response.status === 404) {
          return errorResult(`Blog post "${slug}" was not found for language "${lang}". Call search_blog_posts to find valid slugs.`);
        }
        if (!response.ok) {
          return errorResult(`Failed to fetch blog post "${slug}" (HTTP ${response.status}).`);
        }
        return textResult(await response.text());
      },
    },

    {
      name: 'get_profile_markdown',
      description: "Fetch Josh Wang's machine-readable Markdown profile overview or full resume.",
      inputSchema: {
        type: 'object',
        properties: {
          resource: { type: 'string', enum: [...RESOURCES], default: 'overview' },
        },
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: async (input = {}, { signal } = {}) => {
        const parsed = parseInput(profileInput, input);
        if (!parsed.ok) return parsed.result;
        const { resource } = parsed.data;
        const path = resource === 'resume-en' ? '/resume.en.md' : resource === 'resume-zh' ? '/resume.zh.md' : '/llms.txt';
        const response = await fetch(path, { signal });
        if (!response.ok) {
          return errorResult(`Profile resource "${resource}" request failed (HTTP ${response.status}).`);
        }
        return textResult(await response.text());
      },
    },

    {
      name: 'get_token_usage',
      description: "Fetch a summary of Josh Wang's AI coding token usage, including totals, active days, and top models.",
      inputSchema: {
        type: 'object',
        properties: {
          days: { type: 'integer', minimum: 1, maximum: 365, description: 'Optional trailing calendar day window ending at dataThrough' },
          topModels: { type: 'integer', minimum: 1, maximum: 20, default: 6 },
        },
        additionalProperties: false,
      },
      outputSchema: {
        type: 'object',
        properties: {
          dataThrough: { type: 'string' },
          rangeStart: { type: ['string', 'null'] },
          activeDays: { type: 'integer' },
          totalTokens: { type: 'integer' },
          totalsByCategory: { type: 'object' },
          topModels: { type: 'array', items: { type: 'object' } },
        },
      },
      annotations: { readOnlyHint: true },
      execute: async (input = {}, { signal } = {}) => {
        const parsed = parseInput(tokenUsageInput, input);
        if (!parsed.ok) return parsed.result;
        const { days, topModels } = parsed.data;
        const response = await fetch('/api/token-usage.json', { signal });
        if (!response.ok) {
          return errorResult(`Token usage data is temporarily unavailable (HTTP ${response.status}).`);
        }
        const data: unknown = await response.json();
        if (!isTokenUsageData(data)) {
          return errorResult('Token usage data has an invalid format.');
        }

        const cutoff = days ? addUtcDays(data.dataThrough, -(days - 1)) : null;
        const filteredDays = cutoff
          ? data.days.filter((day) => day.date >= cutoff && day.date <= data.dataThrough)
          : data.days;
        const byModel: Record<string, { input: number; output: number; cacheRead: number; cacheWrite: number; total: number }> = {};
        const totalsByCategory = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
        let totalTokens = 0;

        for (const day of filteredDays) {
          for (const [model, counts] of Object.entries(day.models)) {
            const inputCount = counts.input || 0;
            const outputCount = counts.output || 0;
            const cacheReadCount = counts.cacheRead || 0;
            const cacheWriteCount = counts.cacheWrite || 0;
            const billable = inputCount + outputCount + cacheWriteCount;

            const bucket = (byModel[model] ??= { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 });
            bucket.input += inputCount;
            bucket.output += outputCount;
            bucket.cacheRead += cacheReadCount;
            bucket.cacheWrite += cacheWriteCount;
            bucket.total += billable;

            totalsByCategory.input += inputCount;
            totalsByCategory.output += outputCount;
            totalsByCategory.cacheRead += cacheReadCount;
            totalsByCategory.cacheWrite += cacheWriteCount;
            totalTokens += billable;
          }
        }

        const rankedModels = Object.entries(byModel)
          .map(([model, stats]) => ({ model, ...stats }))
          .sort((a, b) => b.total - a.total)
          .slice(0, topModels);

        return jsonResult({
          dataThrough: data.dataThrough,
          rangeStart: filteredDays[0]?.date ?? null,
          activeDays: filteredDays.length,
          totalTokens,
          totalsByCategory,
          topModels: rankedModels,
        });
      },
    },

    {
      name: 'navigate_site',
      description: "Navigate to a page on Josh Wang's site, switch language, or scroll to a homepage section.",
      inputSchema: {
        type: 'object',
        properties: {
          page: { type: 'string', enum: [...PAGES] },
          lang: { type: 'string', enum: [...LOCALES] },
          section: { type: 'string', enum: [...SECTIONS] },
          slug: { type: 'string', pattern: SLUG_PATTERN.source },
        },
        additionalProperties: false,
      },
      outputSchema: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['scrolled', 'navigated'] },
          url: { type: 'string' },
        },
      },
      annotations: { readOnlyHint: false },
      execute: async (input = {}) => {
        const parsed = parseInput(navigateInput, input);
        if (!parsed.ok) return parsed.result;
        const { page, lang, section, slug } = parsed.data;
        if (!page && !lang && !section && !slug) {
          return errorResult('Provide at least one of: page, lang, section, or slug.');
        }

        const effectivePage = page ?? (slug ? 'post' : section ? 'home' : undefined);
        if (effectivePage === 'post' && !slug) {
          return errorResult('Parameter "slug" is required when page is "post".');
        }

        const currentLang = getCurrentLocale();
        const targetLang = lang ?? currentLang;
        const pathname = typeof location !== 'undefined' ? location.pathname : '';
        const isCurrentHome = pathname === `/${targetLang}` || pathname === `/${targetLang}/`;

        if (effectivePage === 'home' && section && isCurrentHome && typeof document !== 'undefined' && typeof document.getElementById === 'function') {
          const element = document.getElementById(section);
          if (element) {
            element.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
            const nextUrl = `/${targetLang}#${section}`;
            if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
              history.replaceState(null, '', nextUrl);
            }
            return jsonResult({ action: 'scrolled', url: nextUrl });
          }
        }

        let targetUrl: string;
        if (!effectivePage && lang) {
          targetUrl = /^\/(?:zh-tw|en)(?:\/|$)/.test(pathname)
            ? pathname.replace(/^\/(?:zh-tw|en)/, `/${targetLang}`)
            : `/${targetLang}`;
        } else if (effectivePage === 'blog') {
          targetUrl = `/${targetLang}/blog`;
        } else if (effectivePage === 'usage') {
          targetUrl = `/${targetLang}/usage`;
        } else if (effectivePage === 'post') {
          targetUrl = `/${targetLang}/blog/${slug}`;
        } else {
          targetUrl = section ? `/${targetLang}#${section}` : `/${targetLang}`;
        }

        if (typeof location !== 'undefined') {
          if (typeof location.assign === 'function') {
            location.assign(targetUrl);
          } else {
            location.href = targetUrl;
          }
        }
        return jsonResult({ action: 'navigated', url: targetUrl });
      },
    },

    {
      name: 'set_theme',
      description: 'Switch the site color theme between light and dark mode.',
      inputSchema: {
        type: 'object',
        properties: {
          theme: { type: 'string', enum: [...THEMES] },
        },
        required: ['theme'],
        additionalProperties: false,
      },
      outputSchema: {
        type: 'object',
        properties: {
          theme: { type: 'string', enum: [...THEMES] },
        },
      },
      annotations: { readOnlyHint: false },
      execute: async (input = {}) => {
        const parsed = parseInput(themeInput, input);
        if (!parsed.ok) return parsed.result;
        const { theme } = parsed.data;
        if (typeof document !== 'undefined' && document.documentElement?.dataset) {
          document.documentElement.dataset.theme = theme;
        }
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('theme', theme);
          }
        } catch {
          // Ignore storage restrictions in private browsing contexts.
        }
        return jsonResult({ theme });
      },
    },
  ];

  const topicButtons = typeof document !== 'undefined' && typeof document.querySelectorAll === 'function'
    ? Array.from(document.querySelectorAll<HTMLElement>('[data-topic]'))
    : [];
  const availablePageTopics = topicButtons
    .map((button) => button.dataset?.topic)
    .filter((topic): topic is string => Boolean(topic));

  if (availablePageTopics.length > 0) {
    const filterInput = z.object({
      topic: z.string().min(1),
    }).strict();

    tools.push({
      name: 'filter_blog_topics',
      description: "Filter the visible blog posts on the current blog index page by topic tag, or reset with 'all'.",
      inputSchema: {
        type: 'object',
        properties: {
          topic: { type: 'string', enum: availablePageTopics },
        },
        required: ['topic'],
        additionalProperties: false,
      },
      outputSchema: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          visibleCount: { type: 'integer' },
          visibleTitles: { type: 'array', items: { type: 'string' } },
        },
      },
      annotations: { readOnlyHint: false },
      execute: async (input = {}) => {
        const parsed = parseInput(filterInput, input);
        if (!parsed.ok) return parsed.result;
        const { topic } = parsed.data;
        const button = topicButtons.find((item) => item.dataset?.topic === topic);
        if (!button) {
          return errorResult(`Unknown topic "${topic}". Available topics on this page: ${availablePageTopics.join(', ')}`);
        }
        button.click();
        const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-post-card]'));
        const visibleCards = cards.filter((card) => !card.hidden);
        const visibleTitles = visibleCards
          .map((card) => card.querySelector?.('h2')?.textContent?.trim())
          .filter((title): title is string => Boolean(title));
        return jsonResult({
          topic,
          visibleCount: visibleCards.length,
          visibleTitles,
        });
      },
    });
  }

  try {
    for (const tool of tools) {
      await mc.registerTool(tool, { signal: controller.signal });
    }
  } catch (error) {
    controller.abort();
    throw error;
  }
})().catch((error) => console.error('[webmcp] Tool registration failed', error));
