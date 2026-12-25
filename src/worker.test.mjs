import { describe, expect, test } from 'bun:test';
import worker from './worker.js';

const LLMS_BODY = '# Josh Wang — Resume\n';
const SITE_URL = 'https://joshwang.dev';
const LEGACY_SITE_URL = 'https://profile.joshwang.dev';

function makeAssets(routes) {
  const calls = [];
  return {
    calls,
    fetch: async (request) => {
      calls.push(request.url);
      const url = new URL(request.url);
      const handler = routes[url.pathname];
      if (handler) return handler();
      return new Response('not found', { status: 404 });
    },
  };
}

function makeEnv(routes = {}) {
  return { SITE_URL, ASSETS: makeAssets(routes) };
}

const req = (path, headers = {}) => new Request(`${SITE_URL}${path}`, { headers });

describe('worker routing', () => {
  test('redirects the legacy hostname to the canonical domain', async () => {
    const env = makeEnv();
    const response = await worker.fetch(new Request(`${LEGACY_SITE_URL}/blog/x?y=1`), env);
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe(`${SITE_URL}/blog/x?y=1`);
  });

  test('collapses legacy hostname + legacy path/query into a single 301 hop', async () => {
    const env = makeEnv();
    for (const [from, to] of [
      ['/', '/zh-tw'],
      ['/?lang=zh', '/zh-tw'],
      ['/?lang=en', '/en'],
      ['/?lang=fr', '/?lang=fr'],
      ['/?foo=bar', '/?foo=bar'],
      ['/?lang=en&foo=bar', '/en'],
      ['/deck', '/slides'],
      ['/deck/', '/slides'],
      ['/deck/index.html', '/slides'],
      ['/sitemap-index.xml', '/sitemap.xml'],
      ['/sitemap-0.xml', '/sitemap.xml'],
    ]) {
      const response = await worker.fetch(new Request(`${LEGACY_SITE_URL}${from}`), env);
      expect(response.status).toBe(301);
      expect(response.headers.get('Location')).toBe(`${SITE_URL}${to}`);
    }
  });

  test('serves llms.txt for Accept: text/markdown on / without redirecting first', async () => {
    const env = makeEnv({ '/llms.txt': () => new Response(LLMS_BODY, { status: 200 }) });
    for (const path of ['/', '/?lang=zh', '/?lang=en']) {
      const response = await worker.fetch(req(path, { Accept: 'text/markdown' }), env);
      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
      expect(await response.text()).toBe(LLMS_BODY);
    }
  });

  test('falls back to uncached 302 instead of 301 when /llms.txt fails for a Markdown request on /', async () => {
    for (const status of [404, 503]) {
      const env = makeEnv({ '/llms.txt': () => new Response('unavailable', { status }) });
      const response = await worker.fetch(req('/', { Accept: 'text/markdown' }), env);
      expect(response.status).toBe(302);
      expect(response.headers.get('Location')).toBe('https://joshwang.dev/zh-tw');
      expect(response.headers.get('Vary')).toBe('Accept');
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    }
  });

  test('serves llms.txt for Accept: text/markdown on the locale homepages too', async () => {
    const env = makeEnv({ '/llms.txt': () => new Response(LLMS_BODY, { status: 200 }) });
    for (const path of ['/zh-tw', '/en']) {
      const response = await worker.fetch(req(path, { Accept: 'text/markdown' }), env);
      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
    }
  });

  test('permanently redirects / to /zh-tw regardless of Accept-Language when markdown is not requested', async () => {
    const env = makeEnv();
    for (const headers of [
      { 'Accept-Language': 'en-US,en;q=0.9' },
      { 'Accept-Language': 'zh-TW,zh;q=0.9' },
      {},
    ]) {
      const res = await worker.fetch(req('/', headers), env);
      expect(res.status).toBe(301);
      expect(res.headers.get('Location')).toBe('https://joshwang.dev/zh-tw');
      expect(res.headers.get('Vary')).toBe('Accept');
      expect(res.headers.get('Cache-Control')).toBe('private, no-cache');
    }
  });

  test('301s legacy /?lang=zh|en to the locale homepage', async () => {
    for (const [q, to] of [['zh', '/zh-tw'], ['en', '/en']]) {
      const res = await worker.fetch(req(`/?lang=${q}`), makeEnv());
      expect(res.status).toBe(301);
      expect(res.headers.get('Location')).toBe(`https://joshwang.dev${to}`);
      expect(res.headers.get('Vary')).toBe('Accept');
      expect(res.headers.get('Cache-Control')).toBe('private, no-cache');
    }
  });

  test('unknown ?lang values (incl. __proto__) permanently redirect to /zh-tw', async () => {
    for (const q of ['__proto__', 'constructor', 'fr', '']) {
      const res = await worker.fetch(req(`/?lang=${q}`, { 'Accept-Language': 'en-US' }), makeEnv());
      expect(res.status).toBe(301);
      expect(res.headers.get('Location')).toBe('https://joshwang.dev/zh-tw');
      expect(res.headers.get('Vary')).toBe('Accept');
      expect(res.headers.get('Cache-Control')).toBe('private, no-cache');
    }
  });

  test('redirects old /blog paths into the preferred locale', async () => {
    const env = makeEnv();
    const response = await worker.fetch(req('/blog/hello-blog', { 'Accept-Language': 'en' }), env);
    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('https://joshwang.dev/en/blog/hello-blog');
  });

  test('redirects /deck to /slides', async () => {
    const env = makeEnv();
    const response = await worker.fetch(req('/deck'), env);
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('https://joshwang.dev/slides');
  });

  test('/slides is served directly without rewriting to /slides/index.html', async () => {
    // Regression: html_handling "drop-trailing-slash" 307-redirects /slides/index.html back to
    // /slides, so rewriting the request there caused an infinite redirect loop. The worker must
    // forward the original /slides request as-is.
    const assets = makeAssets({ '/slides': () => new Response('<html>deck</html>', { status: 200 }) });
    const env = { SITE_URL: 'https://joshwang.dev', ASSETS: assets };
    const response = await worker.fetch(req('/slides'), env);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('<html>deck</html>');
    expect(assets.calls).toEqual(['https://joshwang.dev/slides']);
  });

  test('adds sitemap/api-catalog/llms Link headers on locale homepages', async () => {
    const env = makeEnv({ '/zh-tw': () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) });
    const response = await worker.fetch(req('/zh-tw'), env);
    const links = response.headers.get('Link');
    expect(links).toContain('<https://joshwang.dev/sitemap.xml>; rel="sitemap"');
    expect(links).toContain('<https://joshwang.dev/.well-known/api-catalog>; rel="api-catalog"');
  });

  test('adds charset=utf-8 to text responses including HTML, /slides, and mixed-case media types', async () => {
    const env = makeEnv({
      '/robots.txt': () => new Response('User-agent: *', { status: 200, headers: { 'Content-Type': 'text/plain' } }),
      '/zh-tw': () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
      '/en': () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html; CHARSET=UTF-8' } }),
      '/slides': () => new Response('<html>deck</html>', { status: 200, headers: { 'Content-Type': 'Text/HTML' } }),
    });
    expect((await worker.fetch(req('/robots.txt'), env)).headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect((await worker.fetch(req('/zh-tw'), env)).headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect((await worker.fetch(req('/en'), env)).headers.get('Content-Type')).toBe('text/html; CHARSET=UTF-8');
    expect((await worker.fetch(req('/slides'), env)).headers.get('Content-Type')).toBe('Text/HTML; charset=utf-8');
  });

  test('honors Accept quality when choosing HTML or explicit Markdown', async () => {
    const path = '/en/blog/hello-blog';
    for (const [accept, markdown] of [
      ['text/html, text/markdown;q=0', false],
      ['text/html;q=1, text/markdown;q=.5', false],
      ['text/markdown;q=1, text/html;q=.5', true],
      ['text/markdown', true],
      ['', false],
      ['text/markdown;q=0', false],
      ['text/markdown;q=.5, text/*;q=1', false],
      ['text/markdown;q=.5, text/html;q=0, */*;q=1', true],
    ]) {
      const env = makeEnv({
        [path]: () => new Response('<html>post</html>', { headers: { 'Content-Type': 'text/html' } }),
        [`${path}.md`]: () => new Response('# Post', { headers: { 'Content-Type': 'text/markdown' } }),
      });
      const response = await worker.fetch(req(path, accept ? { Accept: accept } : {}), env);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(markdown ? '# Post' : '<html>post</html>');
      expect(response.headers.get('Content-Type')).toBe(markdown ? 'text/markdown; charset=utf-8' : 'text/html; charset=utf-8');
      expect(env.ASSETS.calls).toEqual([`https://joshwang.dev${path}${markdown ? '.md' : ''}`]);
    }
  });

  test('negotiates both locales, trailing slashes, and canonical post links', async () => {
    for (const locale of ['zh-tw', 'en']) {
      for (const slug of ['', 'hello-blog']) {
        const path = `/${locale}/blog${slug ? `/${slug}` : ''}`;
        const markdownPath = `/${locale}/blog/${slug || 'index'}.md`;
        for (const suffix of ['', '/']) {
          const env = makeEnv({ [markdownPath]: () => new Response('# Markdown', {
            headers: { Vary: 'Accept-Encoding', 'X-Asset': 'preserved' },
          }) });
          const response = await worker.fetch(req(`${path}${suffix}`, { Accept: 'text/html, text/markdown' }), env);
          expect(response.status).toBe(200);
          expect(await response.text()).toBe('# Markdown');
          expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
          expect(response.headers.get('Vary')).toBe('Accept-Encoding, Accept');
          expect(response.headers.get('Cache-Control')).toBe('private, no-cache');
          expect(response.headers.get('X-Asset')).toBe('preserved');
          expect(response.headers.get('Link')).toContain('rel="mcp-server-card"');
          expect(response.headers.get('Link')).toContain('rel="api-catalog"');
          if (slug) expect(response.headers.get('Link')).toContain(`<https://joshwang.dev${path}>; rel="canonical"`);
          expect(env.ASSETS.calls).toEqual([`https://joshwang.dev${markdownPath}`]);
        }
      }
    }
  });

  test('adds discovery and alternate Markdown links to successful blog HTML only', async () => {
    for (const locale of ['zh-tw', 'en']) {
      for (const slug of ['', 'hello-blog']) {
        for (const suffix of ['', '/']) {
          const path = `/${locale}/blog${slug ? `/${slug}` : ''}${suffix}`;
          const env = makeEnv({ [path]: () => new Response('<html>blog</html>', {
            headers: { 'Content-Type': 'text/html', Vary: 'Accept-Encoding' },
          }) });
          const response = await worker.fetch(req(path), env);
          expect(response.status).toBe(200);
          expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
          expect(response.headers.get('Vary')).toBe('Accept-Encoding, Accept');
          expect(response.headers.get('Cache-Control')).toBe('private, no-cache');
          const links = response.headers.get('Link');
          for (const relation of ['sitemap', 'api-catalog', 'describedby', 'mcp-server-card']) {
            expect(links).toContain(`rel="${relation}"`);
          }
          expect(links).toContain(`<https://joshwang.dev/${locale}/blog/${slug || 'index'}.md>; rel="alternate"; type="text/markdown"`);
          expect(env.ASSETS.calls).toEqual([`https://joshwang.dev${path}`]);
        }
      }
    }
  });

  test('adds discovery and cache protection to negotiated homepage Markdown', async () => {
    for (const path of ['/', '/zh-tw', '/en']) {
      const env = makeEnv({ '/llms.txt': () => new Response(LLMS_BODY) });
      const response = await worker.fetch(req(path, { Accept: 'text/markdown' }), env);
      expect(response.headers.get('Vary')).toBe('Accept');
      expect(response.headers.get('Cache-Control')).toBe('private, no-cache');
      for (const relation of ['sitemap', 'api-catalog', 'describedby', 'mcp-server-card']) {
        expect(response.headers.get('Link')).toContain(`rel="${relation}"`);
      }
    }
  });

  test('missing Markdown falls through to normal 404 or HTML without mislabelling it', async () => {
    const path = '/zh-tw/blog/nonexistent-post';
    const env = makeEnv();
    const missing = await worker.fetch(req(path, { Accept: 'text/markdown' }), env);
    expect(missing.status).toBe(404);
    expect(await missing.text()).toBe('not found');
    expect(missing.headers.get('Content-Type') || '').not.toContain('text/markdown');
    expect(missing.headers.get('Vary')).toBe('Accept');
    expect(missing.headers.get('Link')).toBeNull();
    expect(env.ASSETS.calls).toEqual([`https://joshwang.dev${path}.md`, `https://joshwang.dev${path}`]);
    const html = await worker.fetch(req(path, { Accept: 'text/markdown' }), makeEnv({
      [path]: () => new Response('<html>fallback</html>', { headers: { 'Content-Type': 'text/html' } }),
    }));
    expect(html.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(await html.text()).toBe('<html>fallback</html>');
  });

  test('never negotiates feeds, direct Markdown, assets, or invalid slugs', async () => {
    for (const path of [
      '/zh-tw/blog/__proto__', '/zh-tw/blog/rss.xml', '/en/blog/rss.xml',
      '/zh-tw/blog/index.md', '/en/blog/hello-blog.md',
      '/blog/assets/hello-blog/cat-mascot.webp', '/zh-tw/blog/assets/cat.webp',
      '/zh-tw/blog/Hello', '/zh-tw/blog/hello--blog', '/zh-tw/blog/hello/blog',
    ]) {
      for (const Accept of ['*/*', 'text/markdown']) {
        const env = makeEnv();
        const response = await worker.fetch(req(path, { Accept }), env);
        expect(response.status).toBe(404);
        expect(env.ASSETS.calls).toEqual([`https://joshwang.dev${path}`]);
      }
    }
  });

  test('keeps legacy blog redirects and direct slides under Markdown requests', async () => {
    for (const path of ['/blog', '/blog/hello-blog']) {
      const env = makeEnv();
      const response = await worker.fetch(req(`${path}?x=1`, { Accept: 'text/markdown', 'Accept-Language': 'en' }), env);
      expect(response.status).toBe(302);
      expect(response.headers.get('Location')).toBe(`https://joshwang.dev/en${path}?x=1`);
      expect(env.ASSETS.calls).toEqual([]);
    }
    for (const path of ['/deck', '/deck/', '/deck/index.html']) {
      const response = await worker.fetch(req(path, { Accept: 'text/markdown' }), makeEnv());
      expect(response.status).toBe(301);
      expect(response.headers.get('Location')).toBe('https://joshwang.dev/slides');
    }
    const request = req('/slides', { Accept: 'text/markdown' });
    const assetResponse = new Response('<html>slides</html>');
    const response = await worker.fetch(request, {
      ASSETS: { fetch: async (forwarded) => {
        expect(forwarded).toBe(request);
        return assetResponse;
      } },
    });
    expect(response).toBe(assetResponse);
  });

  test('enforces the API catalog media type without relying on asset headers', async () => {
    const env = makeEnv({
      '/.well-known/api-catalog': () => new Response('{"linkset":[]}', {
        headers: { 'Content-Type': 'application/json', 'X-Asset': 'preserved' },
      }),
    });
    const response = await worker.fetch(req('/.well-known/api-catalog'), env);
    expect(response.headers.get('Content-Type')).toBe('application/linkset+json; charset=utf-8');
    expect(response.headers.get('X-Asset')).toBe('preserved');
    expect(await response.text()).toBe('{"linkset":[]}');
  });

  test('301-redirects legacy Astro sitemap paths to /sitemap.xml', async () => {
    for (const path of ['/sitemap-index.xml', '/sitemap-0.xml']) {
      const response = await worker.fetch(req(path), makeEnv());
      expect(response.status).toBe(301);
      expect(response.headers.get('Location')).toBe('https://joshwang.dev/sitemap.xml');
    }
  });

  test('sets Vary: Accept on root 301 and Vary: Accept-Language on /blog 302', async () => {
    const rootRes = await worker.fetch(req('/', { 'Accept-Language': 'en-US' }), makeEnv());
    expect(rootRes.status).toBe(301);
    expect(rootRes.headers.get('Vary')).toBe('Accept');

    const blogRes = await worker.fetch(req('/blog', { 'Accept-Language': 'zh-TW' }), makeEnv());
    expect(blogRes.status).toBe(302);
    expect(blogRes.headers.get('Vary')).toBe('Accept-Language');
  });

  test('upgrades Cloudflare Assets 307 trailing-slash redirects to permanent 301', async () => {
    const env = makeEnv({
      '/zh-tw/blog/hello-blog/': () => new Response(null, {
        status: 307,
        headers: { Location: '/zh-tw/blog/hello-blog' },
      }),
    });
    const response = await worker.fetch(req('/zh-tw/blog/hello-blog/'), env);
    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('/zh-tw/blog/hello-blog');
    expect(response.headers.get('Vary')).toBe('Accept');
  });

  test('keeps non-trailing-slash 307s and non-GET 307s unchanged', async () => {
    const env = makeEnv({
      '/zh-tw/blog/hello-blog/': () => new Response(null, { status: 307, headers: { Location: 'https://evil.example/x' } }),
      '/other': () => new Response(null, { status: 307, headers: { Location: '/elsewhere' } }),
    });
    expect((await worker.fetch(req('/zh-tw/blog/hello-blog/'), env)).status).toBe(307);
    expect((await worker.fetch(req('/other'), env)).status).toBe(307);
    const env3 = makeEnv({
      '/other/': () => new Response(null, { status: 307, headers: { Location: '/other' } }),
      '/q': () => new Response(null, { status: 307, headers: { Location: '/q?a=2' } }),
    });
    expect((await worker.fetch(req('/other/?a=1'), env3)).status).toBe(307);
    expect((await worker.fetch(req('/q?a=1'), env3)).status).toBe(307);
    const post = new Request('https://joshwang.dev/zh-tw/blog/hello-blog/', { method: 'POST' });
    const env2 = makeEnv({ '/zh-tw/blog/hello-blog/': () => new Response(null, { status: 307, headers: { Location: '/zh-tw/blog/hello-blog' } }) });
    expect((await worker.fetch(post, env2)).status).toBe(307);
  });

  test('marks direct Markdown files and llms.txt noindex, never HTML or negotiated Markdown', async () => {
    const env = makeEnv({
      '/zh-tw/blog/hello-blog.md': () => new Response('# Hello', { headers: { 'Content-Type': 'text/markdown' } }),
      '/zh-tw/blog/index.md': () => new Response('# Index', { headers: { 'Content-Type': 'text/markdown' } }),
      '/llms.txt': () => new Response(LLMS_BODY, { headers: { 'Content-Type': 'text/markdown' } }),
    });

    const postMd = await worker.fetch(req('/zh-tw/blog/hello-blog.md'), env);
    expect(postMd.status).toBe(200);
    expect(postMd.headers.get('X-Robots-Tag')).toBe('noindex');

    const indexMd = await worker.fetch(req('/zh-tw/blog/index.md'), env);
    expect(indexMd.headers.get('X-Robots-Tag')).toBe('noindex');

    const llms = await worker.fetch(req('/llms.txt'), env);
    expect(llms.headers.get('X-Robots-Tag')).toBe('noindex');
  });

  test('does not leak noindex onto HTML or negotiated Markdown at the canonical URL', async () => {
    const env = makeEnv({
      '/zh-tw/blog/hello-blog': () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }),
      '/zh-tw/blog/hello-blog.md': () => new Response('# Hello', { headers: { 'Content-Type': 'text/markdown', 'X-Robots-Tag': 'noindex' } }),
    });
    const html = await worker.fetch(req('/zh-tw/blog/hello-blog'), env);
    expect(html.headers.get('X-Robots-Tag')).toBeNull();
    const md = await worker.fetch(req('/zh-tw/blog/hello-blog', { Accept: 'text/markdown' }), env);
    expect(md.headers.get('Content-Type')).toContain('text/markdown');
    expect(md.headers.get('X-Robots-Tag')).toBeNull();
  });
});

describe('public token usage', () => {
  const path = '/api/token-usage.json';
  for (const method of ['GET', 'HEAD']) {
    test(`${method} serves only usage.json and ignores query parameters`, async () => {
      const body = '{"schemaVersion":1}';
      const bucket = {
        [method === 'HEAD' ? 'head' : 'get']: async (key) =>
          key === 'usage.json' ? (method === 'HEAD' ? {} : { body }) : null,
      };
      const env = { ...makeEnv(), TOKEN_USAGE: bucket };
      for (const suffix of ['', '?key=private.json']) {
        const response = await worker.fetch(new Request(req(path + suffix), { method }), env);
        expect(response.status).toBe(200);
        expect(response.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
        expect(response.headers.get('Cache-Control')).toBe('public, max-age=300');
        expect(await response.text()).toBe(method === 'HEAD' ? '' : body);
      }
      expect(env.ASSETS.calls).toEqual([]);
    });
  }

  test('a missing bucket or object is temporarily unavailable and not cached', async () => {
    for (const bucket of [undefined, { get: async () => null, head: async () => null }]) {
      for (const method of ['GET', 'HEAD']) {
        const response = await worker.fetch(new Request(req(path), { method }), { TOKEN_USAGE: bucket });
        expect(response.status).toBe(503);
        expect(response.headers.get('Cache-Control')).toBe('no-store');
      }
    }
  });

  describe('sitemap usage lastmod', () => {
    const xml = '<urlset><url><loc>https://joshwang.dev/en/usage</loc><xhtml:link href="x"/></url>'
      + '<url><loc>https://joshwang.dev/zh-tw/usage</loc></url><url><loc>https://joshwang.dev/zh-tw/usage-old</loc></url></urlset>';
    const sitemapEnv = (bucket) => ({
      ...makeEnv(),
      // Static assets answer a matching conditional request with 304, like Cloudflare Assets.
      ASSETS: { fetch: async (request) => (request.headers.has('If-None-Match')
        ? new Response(null, { status: 304, headers: { ETag: '"a"' } })
        : new Response(xml, { headers: { 'Content-Type': 'application/xml', ETag: '"a"' } })) },
      TOKEN_USAGE: bucket,
    });

    test('stamps both usage pages with the R2 upload time, even for a stale conditional request', async () => {
      const uploaded = new Date('2026-12-03T01:02:03.000Z');
      const response = await worker.fetch(req('/sitemap.xml', { 'If-None-Match': '"a"' }), sitemapEnv({ head: async (key) => (key === 'usage.json' ? { uploaded } : null) }));
      expect(response.status).toBe(200);
      const body = await response.text();
      expect(response.headers.get('Content-Type')).toBe('application/xml');
      expect(response.headers.get('ETag')).toBeNull();
      expect(body).toContain('<loc>https://joshwang.dev/en/usage</loc><lastmod>2026-12-03T01:02:03.000Z</lastmod><xhtml:link');
      expect(body).toContain('<loc>https://joshwang.dev/zh-tw/usage</loc><lastmod>2026-12-03T01:02:03.000Z</lastmod></url>');
      expect(body.match(/<lastmod>/g)).toHaveLength(2);
    });

    test('serves the static sitemap unchanged when usage.json is missing or R2 fails', async () => {
      for (const bucket of [undefined, { head: async () => null }, { head: async () => { throw new Error('r2 down'); } }]) {
        const response = await worker.fetch(req('/sitemap.xml'), sitemapEnv(bucket));
        expect(response.status).toBe(200);
        expect(await response.text()).toBe(xml);
      }
    });
  });

  test('rejects writes and preserves the legacy hostname redirect', async () => {
    const write = await worker.fetch(new Request(req(path), { method: 'POST' }), makeEnv());
    expect(write.status).toBe(405);
    expect(write.headers.get('Allow')).toBe('GET, HEAD');
    const redirect = await worker.fetch(new Request(`https://profile.joshwang.dev${path}?x=1`), makeEnv());
    expect(redirect.status).toBe(301);
    expect(redirect.headers.get('Location')).toBe(`https://joshwang.dev${path}?x=1`);
  });
});

describe('blog media R2 proxy (/media/*)', () => {
  const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const makeMediaBucket = (store = { 'trip/teaser.mp4': { bytes, contentType: 'video/mp4', etag: '"v1"' } }) => {
    const getCalls = [];
    const headCalls = [];
    return {
      getCalls,
      headCalls,
      head: async (key) => {
        headCalls.push(key);
        const item = store[key];
        if (!item) return null;
        return { size: item.bytes.length, etag: item.rawEtag ?? 'v1', httpEtag: item.etag, httpMetadata: { contentType: item.contentType } };
      },
      get: async (key, options) => {
        getCalls.push({ key, options });
        const item = store[key];
        if (!item) return null;
        const rawEtag = item.rawEtag ?? 'v1';
        if (options?.onlyIf?.etagMatches && options.onlyIf.etagMatches !== rawEtag) {
          return { size: item.bytes.length, etag: rawEtag, httpEtag: item.etag, httpMetadata: { contentType: item.contentType } };
        }
        let slice = item.bytes;
        const r = options?.range;
        if (r && 'offset' in r) {
          if (r.offset >= item.bytes.length) throw new Error('real R2 range out of bounds');
          slice = r.length !== undefined
            ? item.bytes.slice(r.offset, r.offset + r.length)
            : item.bytes.slice(r.offset);
        }
        return {
          size: item.bytes.length,
          etag: rawEtag,
          httpEtag: item.etag,
          httpMetadata: { contentType: item.contentType },
          body: new Response(slice).body,
        };
      },
    };
  };

  test('serves full GET and HEAD responses with cache and range headers', async () => {
    const env = { ...makeEnv(), BLOG_MEDIA: makeMediaBucket() };
    const getRes = await worker.fetch(req('/media/trip/teaser.mp4'), env);
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('Content-Type')).toBe('video/mp4');
    expect(getRes.headers.get('Accept-Ranges')).toBe('bytes');
    expect(getRes.headers.get('Content-Length')).toBe('10');
    expect(getRes.headers.get('ETag')).toBe('"v1"');
    expect(getRes.headers.get('Cache-Control')).toBe('public, max-age=3600');
    expect(new Uint8Array(await getRes.arrayBuffer())).toEqual(bytes);

    const headRes = await worker.fetch(new Request(req('/media/trip/teaser.mp4'), { method: 'HEAD' }), env);
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get('Content-Length')).toBe('10');
    expect(await headRes.text()).toBe('');
  });

  test('serves 206 Partial Content for bounded, open-ended, suffix, and matching If-Range requests', async () => {
    const env = { ...makeEnv(), BLOG_MEDIA: makeMediaBucket() };

    const bounded = await worker.fetch(req('/media/trip/teaser.mp4', { Range: 'bytes=2-5', 'If-Range': '"v1"' }), env);
    expect(bounded.status).toBe(206);
    expect(bounded.headers.get('Content-Range')).toBe('bytes 2-5/10');
    expect(bounded.headers.get('Content-Length')).toBe('4');
    expect(new Uint8Array(await bounded.arrayBuffer())).toEqual(new Uint8Array([2, 3, 4, 5]));

    const open = await worker.fetch(req('/media/trip/teaser.mp4', { Range: 'bytes=7-' }), env);
    expect(open.status).toBe(206);
    expect(open.headers.get('Content-Range')).toBe('bytes 7-9/10');
    expect(open.headers.get('Content-Length')).toBe('3');
    expect(new Uint8Array(await open.arrayBuffer())).toEqual(new Uint8Array([7, 8, 9]));

    const suffix = await worker.fetch(req('/media/trip/teaser.mp4', { Range: 'bytes=-3' }), env);
    expect(suffix.status).toBe(206);
    expect(suffix.headers.get('Content-Range')).toBe('bytes 7-9/10');
    expect(new Uint8Array(await suffix.arrayBuffer())).toEqual(new Uint8Array([7, 8, 9]));
  });

  test('falls back to full 200 when If-Range mismatches or is a weak ETag', async () => {
    const env = { ...makeEnv(), BLOG_MEDIA: makeMediaBucket() };

    for (const ifRange of ['"stale"', 'W/"v1"']) {
      const res = await worker.fetch(req('/media/trip/teaser.mp4', { Range: 'bytes=2-5', 'If-Range': ifRange }), env);
      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Range')).toBeNull();
      expect(res.headers.get('Content-Length')).toBe('10');
      expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
    }
  });

  test('falls back to full 200 if object is replaced between head and ranged get', async () => {
    const v2Bytes = new Uint8Array([9, 8, 7, 6]);
    const store = { 'trip/teaser.mp4': { bytes, rawEtag: 'v1', contentType: 'video/mp4', etag: '"v1"' } };
    const baseBucket = makeMediaBucket(store);
    const racingBucket = {
      ...baseBucket,
      head: async (key) => {
        const meta = await baseBucket.head(key);
        store[key] = { bytes: v2Bytes, rawEtag: 'v2', contentType: 'video/mp4', etag: '"v2"' };
        return meta;
      },
    };
    const env = { ...makeEnv(), BLOG_MEDIA: racingBucket };
    const res = await worker.fetch(req('/media/trip/teaser.mp4', { Range: 'bytes=0-4', 'If-Range': '"v1"' }), env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Range')).toBeNull();
    expect(res.headers.get('ETag')).toBe('"v2"');
    expect(res.headers.get('Content-Length')).toBe('4');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(v2Bytes);
  });

  test('validates ranges via head before get (416), blocks traversal without touching R2, and rejects writes', async () => {
    const bucket = makeMediaBucket();
    const env = { ...makeEnv(), BLOG_MEDIA: bucket };

    const outOfRange = await worker.fetch(req('/media/trip/teaser.mp4', { Range: 'bytes=99-' }), env);
    expect(outOfRange.status).toBe(416);
    expect(outOfRange.headers.get('Content-Range')).toBe('bytes */10');
    expect(bucket.getCalls).toHaveLength(0);

    const badRange = await worker.fetch(req('/media/trip/teaser.mp4', { Range: 'bytes=5-2' }), env);
    expect(badRange.status).toBe(416);
    expect(bucket.getCalls).toHaveLength(0);

    const missing = await worker.fetch(req('/media/trip/missing.mp4'), env);
    expect(missing.status).toBe(404);

    for (const badPath of ['/media/', '/media/trip%2F..%2Fsecret', '/media/a%5Cb']) {
      const bad = await worker.fetch(req(badPath), env);
      expect(bad.status).toBe(400);
    }

    const normalizedEscape = await worker.fetch(req('/media/../secret'), env);
    expect(normalizedEscape.status).toBe(404);
    expect(bucket.headCalls).not.toContain('secret');
    expect(bucket.headCalls).not.toContain('../secret');

    const write = await worker.fetch(new Request(req('/media/trip/teaser.mp4'), { method: 'POST' }), env);
    expect(write.status).toBe(405);
    expect(write.headers.get('Allow')).toBe('GET, HEAD');

    const unavailable = await worker.fetch(req('/media/trip/teaser.mp4'), makeEnv());
    expect(unavailable.status).toBe(503);
  });
});
