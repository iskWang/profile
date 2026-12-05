import { test, expect } from 'bun:test';

const repoRoot = new URL('../../', import.meta.url).pathname;

function runIsolated(script) {
  const result = Bun.spawnSync([process.execPath, '-e', script], { cwd: repoRoot });
  if (result.exitCode !== 0) {
    throw new Error(result.stderr.toString() || result.stdout.toString());
  }
  return result;
}

test('WebMCP registers global tools, validates inputs with actionable errors, and cleans up on pagehide', () => {
  const result = runIsolated(`
    import assert from 'node:assert/strict';

    const tools = new Map();
    const signals = [];
    const listeners = new Map();
    let scrolledTo = null;
    let replacedUrl = null;
    let assignedUrl = null;
    const storage = new Map();

    globalThis.window = {
      addEventListener: (event, fn) => { listeners.set(event, fn); },
    };
    globalThis.location = {
      pathname: '/zh-tw',
      assign: (url) => { assignedUrl = url; },
    };
    globalThis.history = {
      replaceState: (_s, _t, url) => { replacedUrl = url; },
    };
    globalThis.localStorage = {
      setItem: (k, v) => { storage.set(k, v); },
    };
    globalThis.document = {
      documentElement: { dataset: { theme: 'light' } },
      getElementById: (id) => id === 'projects' ? { scrollIntoView: () => { scrolledTo = id; } } : null,
      querySelectorAll: () => [],
      modelContext: {
        registerTool: async (tool, options) => {
          tools.set(tool.name, tool);
          signals.push(options.signal);
        },
      },
    };
    globalThis.fetch = async (url) => {
      if (url === '/blog-index.json') {
        return Response.json([
          { slug: 'hello-world', title: 'Hello', summary: 'Test post', topics: ['writing', 'ai'], lang: 'en' },
          { slug: 'taipei-note', title: '台北筆記', summary: '測試', topics: ['travel'], lang: 'zh-tw' },
        ]);
      }
      if (url === '/en/blog/hello-world.md') return new Response('# Hello\\nBody text');
      if (url === '/en/blog/missing.md') return new Response('Not found', { status: 404 });
      if (url === '/resume.en.md') return new Response('# Josh Wang');
      if (url === '/api/token-usage.json') {
        return Response.json({
          dataThrough: '2026-04-10',
          days: [
            { date: '2026-04-01', models: { 'claude-sonnet': { input: 100, output: 50, cacheRead: 500, cacheWrite: 20 } } },
            { date: '2026-04-10', models: { 'claude-sonnet': { input: 200, output: 100, cacheRead: 1000, cacheWrite: 40 }, 'gpt-5': { input: 50, output: 25, cacheRead: 0, cacheWrite: 0 } } },
          ],
        });
      }
      return new Response('Not found', { status: 404 });
    };

    await import('./src/scripts/webmcp.ts?global');
    await new Promise((resolve) => setImmediate(resolve));

    assert.deepEqual([...tools.keys()], [
      'search_blog_posts',
      'get_blog_post',
      'get_profile_markdown',
      'get_token_usage',
      'navigate_site',
      'set_theme',
    ]);
    assert.equal(tools.get('get_blog_post').outputSchema, undefined);
    assert.equal(tools.get('get_profile_markdown').outputSchema, undefined);
    for (const tool of tools.values()) {
      if (tool.outputSchema) assert.equal(tool.outputSchema.type, 'object');
    }

    // 1. search_blog_posts success + unknown topic guidance + validation error
    const searchRes = await tools.get('search_blog_posts').execute({ lang: 'en', topic: 'writing' });
    assert.equal(searchRes.isError, undefined);
    const searchData = JSON.parse(searchRes.content[0].text);
    assert.equal(searchData.total, 1);
    assert.equal(searchData.posts[0].slug, 'hello-world');
    assert.deepEqual(searchData.availableTopics, ['ai', 'travel', 'writing']);

    const unknownTopicRes = await tools.get('search_blog_posts').execute({ topic: 'nonexistent' });
    assert.equal(unknownTopicRes.isError, true);
    assert.match(unknownTopicRes.content[0].text, /Available topics: ai, travel, writing/);

    const badSearchRes = await tools.get('search_blog_posts').execute({ limit: 0 });
    assert.equal(badSearchRes.isError, true);
    assert.match(badSearchRes.content[0].text, /Invalid input/);

    // 2. get_blog_post success + 404 actionable error + invalid slugs
    const postRes = await tools.get('get_blog_post').execute({ slug: 'hello-world', lang: 'en' });
    assert.equal(postRes.isError, undefined);
    assert.equal(postRes.content[0].text, '# Hello\\nBody text');

    const missingPostRes = await tools.get('get_blog_post').execute({ slug: 'missing', lang: 'en' });
    assert.equal(missingPostRes.isError, true);
    assert.match(missingPostRes.content[0].text, /search_blog_posts/);

    for (const badSlug of ['../secret', 'UPPERCASE', 'bad/slug', '']) {
      const badSlugRes = await tools.get('get_blog_post').execute({ slug: badSlug, lang: 'en' });
      assert.equal(badSlugRes.isError, true);
      assert.match(badSlugRes.content[0].text, /Invalid input/);
    }

    // 3. get_profile_markdown
    const profileRes = await tools.get('get_profile_markdown').execute({ resource: 'resume-en' });
    assert.equal(profileRes.content[0].text, '# Josh Wang');
    const badProfileRes = await tools.get('get_profile_markdown').execute({ resource: 'invalid' });
    assert.equal(badProfileRes.isError, true);

    // 4. get_token_usage (full + trailing window)
    const usageAll = JSON.parse((await tools.get('get_token_usage').execute({})).content[0].text);
    assert.equal(usageAll.activeDays, 2);
    assert.equal(usageAll.totalTokens, 585);
    assert.equal(usageAll.topModels[0].model, 'claude-sonnet');

    const usageRecent = JSON.parse((await tools.get('get_token_usage').execute({ days: 3 })).content[0].text);
    assert.equal(usageRecent.activeDays, 1);
    assert.equal(usageRecent.rangeStart, '2026-04-10');
    assert.equal(usageRecent.totalTokens, 415);

    // 5. navigate_site (in-page scroll + language switch + validation)
    const scrollRes = JSON.parse((await tools.get('navigate_site').execute({ section: 'projects' })).content[0].text);
    assert.equal(scrollRes.action, 'scrolled');
    assert.equal(scrolledTo, 'projects');
    assert.equal(replacedUrl, '/zh-tw#projects');

    const switchRes = JSON.parse((await tools.get('navigate_site').execute({ lang: 'en' })).content[0].text);
    assert.equal(switchRes.action, 'navigated');
    assert.equal(assignedUrl, '/en');

    const navErr = await tools.get('navigate_site').execute({ page: 'post' });
    assert.equal(navErr.isError, true);

    // 6. set_theme
    const themeRes = JSON.parse((await tools.get('set_theme').execute({ theme: 'dark' })).content[0].text);
    assert.equal(themeRes.theme, 'dark');
    assert.equal(document.documentElement.dataset.theme, 'dark');
    assert.equal(storage.get('theme'), 'dark');

    // 7. pagehide aborts controller signal
    assert.equal(signals[0].aborted, false);
    listeners.get('pagehide')();
    assert.equal(signals[0].aborted, true);
  `);
  expect(result.exitCode).toBe(0);
});

test('WebMCP registers filter_blog_topics on blog index pages and syncs UI state', () => {
  const result = runIsolated(`
    import assert from 'node:assert/strict';

    const tools = new Map();
    const cards = [
      { hidden: false, dataset: { topics: 'ai' }, querySelector: () => ({ textContent: 'AI Post' }) },
      { hidden: false, dataset: { topics: 'travel' }, querySelector: () => ({ textContent: 'Travel Post' }) },
    ];
    const buttons = ['all', 'ai', 'travel'].map((topic) => ({
      dataset: { topic },
      click: () => {
        for (const card of cards) {
          card.hidden = topic !== 'all' && !card.dataset.topics.split(' ').includes(topic);
        }
      },
    }));

    globalThis.document = {
      querySelectorAll: (selector) => {
        if (selector === '[data-topic]') return buttons;
        if (selector === '[data-post-card]') return cards;
        return [];
      },
      modelContext: {
        registerTool: async (tool) => { tools.set(tool.name, tool); },
      },
    };

    await import('./src/scripts/webmcp.ts?blog-index');
    await new Promise((resolve) => setImmediate(resolve));

    assert.equal(tools.has('filter_blog_topics'), true);
    const filterTool = tools.get('filter_blog_topics');
    assert.equal(filterTool.annotations.readOnlyHint, false);

    const filtered = JSON.parse((await filterTool.execute({ topic: 'ai' })).content[0].text);
    assert.equal(filtered.topic, 'ai');
    assert.equal(filtered.visibleCount, 1);
    assert.deepEqual(filtered.visibleTitles, ['AI Post']);
    assert.equal(cards[0].hidden, false);
    assert.equal(cards[1].hidden, true);

    const invalid = await filterTool.execute({ topic: 'unknown' });
    assert.equal(invalid.isError, true);
    assert.match(invalid.content[0].text, /Available topics on this page: all, ai, travel/);
  `);
  expect(result.exitCode).toBe(0);
});

test('WebMCP rolls back partial registration on failure and degrades gracefully when unsupported', () => {
  const result = runIsolated(`
    import assert from 'node:assert/strict';

    let signal;
    let calls = 0;
    let reported = false;
    console.error = () => { reported = true; };

    globalThis.document = {
      querySelectorAll: () => [],
      modelContext: {
        registerTool: async (_tool, options) => {
          signal = options.signal;
          if (++calls === 2) throw new Error('rejected');
        },
      },
    };

    await import('./src/scripts/webmcp.ts?failure');
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(signal.aborted, true);
    assert.equal(reported, true);

    globalThis.document = {};
    globalThis.navigator = {};
    await import('./src/scripts/webmcp.ts?unsupported');
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(calls, 2);
  `);
  expect(result.exitCode).toBe(0);
});

test('WebMCP supports navigator.modelContext fallback without document and handles fetch/data edge cases', () => {
  const result = runIsolated(`
    import assert from 'node:assert/strict';

    const tools = new Map();
    delete globalThis.document;
    globalThis.navigator = {
      modelContext: {
        registerTool: async (tool) => { tools.set(tool.name, tool); },
      },
    };

    let blogMode = 'error-500';
    let usageMode = 'empty';
    globalThis.fetch = async (url) => {
      if (url === '/blog-index.json') {
        if (blogMode === 'error-500') return new Response('fail', { status: 500 });
        if (blogMode === 'invalid') return Response.json({ bad: true });
        return Response.json([{ slug: 'ok', title: 'OK', summary: 'Fine', topics: ['ai'], lang: 'en' }]);
      }
      if (url === '/api/token-usage.json') {
        if (usageMode === 'empty') return Response.json({ dataThrough: '2026-04-10', days: [] });
        if (usageMode === 'bad-date') return Response.json({ dataThrough: 'not-a-date', days: [] });
        if (usageMode === 'null-model') return Response.json({ dataThrough: '2026-04-10', days: [{ date: '2026-04-10', models: { m: null } }] });
        if (usageMode === '503') return new Response('unavailable', { status: 503 });
      }
      return new Response('Not found', { status: 404 });
    };

    await import('./src/scripts/webmcp.ts?navigator-fallback');
    await new Promise((resolve) => setImmediate(resolve));

    assert.equal(tools.size, 6);
    assert.equal(tools.has('filter_blog_topics'), false);

    // search_blog_posts HTTP 500 -> invalid format -> recovery
    const err500 = await tools.get('search_blog_posts').execute({});
    assert.equal(err500.isError, true);
    assert.match(err500.content[0].text, /500/);

    blogMode = 'invalid';
    const errFmt = await tools.get('search_blog_posts').execute({});
    assert.equal(errFmt.isError, true);
    assert.match(errFmt.content[0].text, /invalid format/i);

    blogMode = 'ok';
    const recovered = await tools.get('search_blog_posts').execute({});
    assert.equal(recovered.isError, undefined);
    assert.equal(JSON.parse(recovered.content[0].text).total, 1);

    // get_token_usage edge cases: empty days, invalid dataThrough, null model entry, HTTP 503
    const emptyUsage = JSON.parse((await tools.get('get_token_usage').execute({ days: 7 })).content[0].text);
    assert.equal(emptyUsage.activeDays, 0);
    assert.equal(emptyUsage.rangeStart, null);
    assert.equal(emptyUsage.totalTokens, 0);

    usageMode = 'bad-date';
    const badDateRes = await tools.get('get_token_usage').execute({ days: 7 });
    assert.equal(badDateRes.isError, true);
    assert.match(badDateRes.content[0].text, /invalid format/i);

    usageMode = 'null-model';
    const nullModelRes = await tools.get('get_token_usage').execute({});
    assert.equal(nullModelRes.isError, true);

    usageMode = '503';
    const err503 = await tools.get('get_token_usage').execute({});
    assert.equal(err503.isError, true);
    assert.match(err503.content[0].text, /503/);

    // set_theme works safely without document
    const themeRes = await tools.get('set_theme').execute({ theme: 'dark' });
    assert.equal(themeRes.isError, undefined);
  `);
  expect(result.exitCode).toBe(0);
});
