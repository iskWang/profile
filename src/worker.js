function prefersEnglish(header) {
  const choices = header.split(',').map((part) => {
    const [locale, ...params] = part.trim().split(';');
    const quality = params.find((param) => param.trim().startsWith('q='));
    const q = quality ? Number(quality.trim().slice(2)) : 1;
    return { locale: locale.toLowerCase(), q: Number.isFinite(q) ? q : 0 };
  }).filter(({ locale, q }) => locale && q > 0);
  const english = choices.find(({ locale }) => locale === 'en' || locale.startsWith('en-'));
  if (!english) return false;
  const bestOther = Math.max(0, ...choices.filter(({ locale }) => locale !== 'en' && !locale.startsWith('en-')).map(({ q }) => q));
  return english.q > bestOther;
}

function prefersMarkdown(header) {
  let markdown = 0;
  let html = 0;
  let htmlSpecificity = -1;
  for (const part of header.split(',')) {
    const [mediaType, ...params] = part.trim().toLowerCase().split(';');
    const type = mediaType.trim();
    const quality = params.find((param) => param.trim().startsWith('q='));
    const value = quality ? Number(quality.trim().slice(2)) : 1;
    const q = Number.isFinite(value) && value >= 0 && value <= 1 ? value : 0;
    // Markdown remains opt-in; wildcards only determine the HTML preference.
    if (type === 'text/markdown') markdown = q;
    const specificity = type === 'text/html' ? 2 : type === 'text/*' ? 1 : type === '*/*' ? 0 : -1;
    if (specificity > htmlSpecificity) {
      html = q;
      htmlSpecificity = specificity;
    }
  }
  return markdown > 0 && markdown >= html;
}

function parseMediaKey(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname.slice('/media/'.length));
  } catch {
    return null;
  }
  if (!decoded || decoded.startsWith('/') || decoded.includes('\\') || decoded.split('/').some((part) => !part || part === '.' || part === '..')) {
    return null;
  }
  return decoded;
}

function parseByteRange(header) {
  const match = header.trim().match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return null;
  const [, startText, endText] = match;
  if (!startText && !endText) return null;
  if (!startText) {
    const suffix = Number(endText);
    return Number.isSafeInteger(suffix) && suffix > 0 ? { suffix } : null;
  }
  const start = Number(startText);
  if (!Number.isSafeInteger(start) || start < 0) return null;
  if (!endText) return { offset: start };
  const end = Number(endText);
  if (!Number.isSafeInteger(end) || end < start) return null;
  return { offset: start, length: end - start + 1 };
}

function legacyRedirectPath(url) {
  if (url.pathname === '/') {
    const lang = url.searchParams.get('lang');
    if (lang === 'zh') return '/zh-tw';
    if (lang === 'en') return '/en';
    if (!url.search) return '/zh-tw';
  }
  if (url.pathname === '/sitemap-index.xml' || url.pathname === '/sitemap-0.xml') {
    return '/sitemap.xml';
  }
  if (url.pathname === '/deck' || url.pathname === '/deck/' || url.pathname === '/deck/index.html') {
    return '/slides';
  }
  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'profile.joshwang.dev') {
      const target = legacyRedirectPath(url) ?? `${url.pathname}${url.search}`;
      return Response.redirect(`${env.SITE_URL}${target}`, 301);
    }

    if (url.pathname.startsWith('/media/')) {
      const head = request.method === 'HEAD';
      if (!head && request.method !== 'GET') {
        return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
      }
      const key = parseMediaKey(url.pathname);
      if (!key) {
        return new Response('Bad Request', { status: 400 });
      }
      const bucket = env.BLOG_MEDIA;
      if (!bucket) {
        return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
      }
      const makeMediaHeaders = (obj) => {
        const h = new Headers();
        h.set('Content-Type', obj.httpMetadata?.contentType || 'application/octet-stream');
        h.set('Accept-Ranges', 'bytes');
        h.set('Cache-Control', 'public, max-age=3600');
        if (obj.httpEtag) h.set('ETag', obj.httpEtag);
        return h;
      };
      if (head) {
        const meta = await bucket.head(key);
        if (!meta) return new Response('Not Found', { status: 404 });
        const headers = makeMediaHeaders(meta);
        if (typeof meta.size === 'number') headers.set('Content-Length', String(meta.size));
        return new Response(null, { status: 200, headers });
      }
      const rangeHeader = request.headers.get('Range');
      if (rangeHeader) {
        const meta = await bucket.head(key);
        if (!meta) return new Response('Not Found', { status: 404 });
        const ifRange = request.headers.get('If-Range')?.trim();
        const ifRangeMismatch = Boolean(
          ifRange && (ifRange.startsWith('W/') || !meta.httpEtag || ifRange !== meta.httpEtag),
        );
        if (!ifRangeMismatch) {
          const parsedRange = parseByteRange(rangeHeader);
          const size = meta.size;
          if (!parsedRange || size === 0) {
            return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
          }
          let start;
          let end;
          if ('suffix' in parsedRange) {
            start = Math.max(0, size - parsedRange.suffix);
            end = size - 1;
          } else {
            start = parsedRange.offset;
            if (start >= size) {
              return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
            }
            end = parsedRange.length !== undefined ? Math.min(start + parsedRange.length - 1, size - 1) : size - 1;
          }
          const length = end - start + 1;
          const getOptions = meta.etag
            ? { range: { offset: start, length }, onlyIf: { etagMatches: meta.etag } }
            : { range: { offset: start, length } };
          const object = await bucket.get(key, getOptions);
          if (!object) return new Response('Not Found', { status: 404 });
          const sameVersion = Boolean(
            object.body
            && object.size === size
            && (!meta.httpEtag || object.httpEtag === meta.httpEtag),
          );
          if (sameVersion) {
            const headers = makeMediaHeaders(object);
            headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
            headers.set('Content-Length', String(length));
            return new Response(object.body, { status: 206, headers });
          }
          await object.body?.cancel?.();
        }
      }
      const object = await bucket.get(key);
      if (!object) {
        return new Response('Not Found', { status: 404 });
      }
      const headers = makeMediaHeaders(object);
      if (typeof object.size === 'number') headers.set('Content-Length', String(object.size));
      return new Response(object.body, { status: 200, headers });
    }

    if (url.pathname === '/api/token-usage.json') {
      const head = request.method === 'HEAD';
      if (!head && request.method !== 'GET') {
        return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
      }
      const bucket = env.TOKEN_USAGE;
      const object = head ? await bucket?.head('usage.json') : await bucket?.get('usage.json');
      if (!object) {
        return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
      }
      return new Response(head ? null : object.body, { headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      } });
    }

    const accept = request.headers.get('Accept') || '';
    const isHomepage = url.pathname === '/' || url.pathname === '/zh-tw' || url.pathname === '/en';
    const blog = url.pathname.match(/^\/(zh-tw|en)\/blog(?:\/([a-z0-9]+(?:-[a-z0-9]+)*))?\/?$/);
    const markdownPath = isHomepage ? '/llms.txt' : blog ? `/${blog[1]}/blog/${blog[2] || 'index'}.md` : null;
    let response;

    // Negotiate before redirects so '/' can serve Markdown without a locale redirect.
    const wantsMarkdown = Boolean(markdownPath && prefersMarkdown(accept));
    if (wantsMarkdown) {
      const mdRequest = new Request(new URL(markdownPath, url), {
        method: request.method,
        headers: request.headers,
      });
      const mdResponse = await env.ASSETS.fetch(mdRequest);
      if (mdResponse.ok) {
        response = mdResponse;
      }
    }

    if (!response && url.pathname === '/') {
      // Permanent redirect to default locale so crawlers consolidate root authority into /zh-tw
      // instead of re-crawling a locale-negotiated 302. Preserve legacy ?lang=en consolidation.
      // Keep out of shared caches because '/' negotiates Markdown on Accept, and avoid permanent
      // caching if a Markdown request fell back due to a temporary /llms.txt failure.
      const target = legacyRedirectPath(url) ?? '/zh-tw';
      return new Response(null, {
        status: wantsMarkdown ? 302 : 301,
        headers: {
          Location: `${url.origin}${target}`,
          Vary: 'Accept',
          'Cache-Control': wantsMarkdown ? 'no-store' : 'private, no-cache',
        },
      });
    }

    const acceptLanguage = request.headers.get('Accept-Language') || '';

    if (url.pathname === '/blog' || (url.pathname.startsWith('/blog/') && !url.pathname.startsWith('/blog/assets/'))) {
      const locale = prefersEnglish(acceptLanguage) ? 'en' : 'zh-tw';
      const target = url.pathname.replace(/^\/blog/, `/${locale}/blog`);
      return new Response(null, {
        status: 302,
        headers: { Location: `${url.origin}${target}${url.search}`, Vary: 'Accept-Language' },
      });
    }

    const legacy = !response ? legacyRedirectPath(url) : null;
    if (legacy) {
      return Response.redirect(`${url.origin}${legacy}`, 301);
    }

    if (url.pathname === '/sitemap.xml' && request.method === 'GET') {
      // Usage pages change when R2 usage.json is uploaded, not at build time: stamp that date here.
      // Fetch without conditional headers: a 304 against the static ETag would hide a newer upload.
      const [asset, usage] = await Promise.all([
        env.ASSETS.fetch(new Request(url)),
        Promise.resolve(env.TOKEN_USAGE?.head('usage.json')).catch(() => null),
      ]);
      if (!asset.ok || !usage?.uploaded) return asset;
      const lastmod = `<lastmod>${usage.uploaded.toISOString()}</lastmod>`;
      const xml = (await asset.text()).replace(/(<loc>[^<]*\/(?:zh-tw|en)\/usage<\/loc>)/g, `$1${lastmod}`);
      const headers = new Headers(asset.headers);
      headers.delete('Content-Length');
      headers.delete('ETag');
      return new Response(xml, { status: asset.status, headers });
    }

    const negotiatedMarkdown = Boolean(response);
    // Forward /slides and other static requests as-is: with html_handling "drop-trailing-slash",
    // rewriting /slides to /slides/index.html would 307-redirect back to /slides in a loop.
    response ??= await env.ASSETS.fetch(request);
    // Upgrade Cloudflare Assets' 307 trailing-slash redirects to permanent 301 for SEO consolidation.
    if (response.status === 307 && (request.method === 'GET' || request.method === 'HEAD')) {
      const location = response.headers.get('Location');
      const stripped = new URL(url);
      stripped.pathname = url.pathname.replace(/\/+$/, '');
      // Only the trailing-slash strip (query kept) is a permanent move; leave any other 307 alone.
      if (location && url.pathname !== stripped.pathname && stripped.pathname && new URL(location, url).href === stripped.href) {
        const redirectHeaders = new Headers(response.headers);
        // The same slash URL can serve Markdown (200) via negotiation: keep caches from mixing them.
        if (markdownPath) redirectHeaders.append('Vary', 'Accept');
        return new Response(null, { status: 301, headers: redirectHeaders });
      }
    }
    const headers = new Headers(response.headers);
    // Ensure charset=utf-8 on text responses (.html, .md, .txt, .xml, etc.).
    const ct = headers.get('Content-Type') || '';
    const ctLower = ct.toLowerCase();
    if (ctLower.startsWith('text/') && !ctLower.includes('charset')) {
      headers.set('Content-Type', `${ct}; charset=utf-8`);
    }
    if (negotiatedMarkdown) {
      headers.set('Content-Type', 'text/markdown; charset=utf-8');
      // The same URL serves HTML: never let the .md/llms.txt asset noindex leak onto it.
      headers.delete('X-Robots-Tag');
    }

    // Keep direct Markdown twins and llms.txt out of search indexes so they don't compete with HTML pages.
    if (!negotiatedMarkdown && response.ok && (url.pathname.endsWith('.md') || url.pathname === '/llms.txt')) {
      headers.set('X-Robots-Tag', 'noindex');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    // Keep negotiated representations out of shared caches; preserve other Vary tokens.
    if (
      isHomepage || blog ||
      url.pathname === '/zh-tw/index.html' ||
      url.pathname === '/en/index.html'
    ) {
      if (response.ok && (negotiatedMarkdown || headers.get('Content-Type')?.includes('text/html'))) {
        headers.append('Link', `<${url.origin}/sitemap.xml>; rel="sitemap"`);
        headers.append('Link', `<${url.origin}/.well-known/api-catalog>; rel="api-catalog"`);
        headers.append('Link', `<${url.origin}/llms.txt>; rel="describedby"`);
        headers.append('Link', `<${url.origin}/.well-known/mcp/server-card.json>; rel="mcp-server-card"`);
        if (blog) {
          if (negotiatedMarkdown && blog[2]) {
            headers.append('Link', `<${url.origin}/${blog[1]}/blog/${blog[2]}>; rel="canonical"`);
          } else if (!negotiatedMarkdown) {
            headers.append('Link', `<${url.origin}${markdownPath}>; rel="alternate"; type="text/markdown"`);
          }
        }
      }
      if (!headers.get('Vary')?.split(',').some((value) => value.trim().toLowerCase() === 'accept')) {
        headers.append('Vary', 'Accept');
      }
      headers.set('Cache-Control', 'private, no-cache');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    // Guarantee the discovery media type even when asset headers are not applied.
    if (url.pathname === '/.well-known/api-catalog') {
      headers.set('Content-Type', 'application/linkset+json; charset=utf-8');
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }

    if (headers.get('Content-Type') !== response.headers.get('Content-Type')) {
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }

    return response;
  },
};
