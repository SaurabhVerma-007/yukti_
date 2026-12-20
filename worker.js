// build.mjs embeds this handler with its page and birthday payload.
export function createWorker({ target, birthday, page }) {
  return {
    async fetch(request) {
      const { pathname } = new URL(request.url);
      const now = Date.now();
      const headers = {
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Robots-Tag': 'noindex, noarchive',
      };
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
      }
      const head = request.method === 'HEAD';
      if (pathname === '/midnight') {
        const data = now >= target ? { now, contents: birthday } : { now };
        headers['Content-Type'] = 'application/json; charset=utf-8';
        return new Response(head ? null : JSON.stringify(data), { headers });
      }
      if (pathname !== '/' && pathname !== '/index.html') {
        return new Response(null, { status: 404, headers });
      }
      headers['Content-Type'] = 'text/html; charset=utf-8';
      return new Response(head ? null : page.replace('SERVER_TIME', String(now)), { headers });
    },
  };
}
