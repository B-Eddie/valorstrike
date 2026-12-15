// Cloudflare Worker for valorstrike-assets.
// Static asset requests are served by Cloudflare without running this script.
// Only the media paths listed in run_worker_first reach this script, where it
// answers byte-range requests (206) and OPTIONS preflight. Other files return
// 200 with the full body, as Cloudflare static assets do.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Range, Content-Type',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, ETag, Content-Type',
};

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const u = new URL(request.url);
    const range = request.headers.get('range');
    if (request.method === 'GET' && range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (m && (m[1] !== '' || m[2] !== '')) {
        const full = await env.ASSETS.fetch(new Request(u.origin + u.pathname, { method: 'GET' }));
        if (full.status === 200) {
          const buf = await full.arrayBuffer();
          const len = buf.byteLength;
          let start, end;
          if (m[1] === '') { start = Math.max(0, len - Number(m[2] || 0)); end = len - 1; }
          else { start = Number(m[1]); end = m[2] === '' ? len - 1 : Math.min(Number(m[2]), len - 1); }
          if (start > end || start >= len) {
            return new Response(null, { status: 416, headers: { ...CORS, 'Content-Range': `bytes */${len}`, 'Accept-Ranges': 'bytes' } });
          }
          const h = new Headers(full.headers);
          for (const [k, v] of Object.entries(CORS)) h.set(k, v);
          h.set('Accept-Ranges', 'bytes');
          h.set('Content-Range', `bytes ${start}-${end}/${len}`);
          h.set('Content-Length', String(end - start + 1));
          h.delete('Content-Encoding');
          return new Response(buf.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: h });
        }
        return full;
      }
    }
    const res = await env.ASSETS.fetch(request);
    const h = new Headers(res.headers);
    let changed = false;
    for (const [k, v] of Object.entries(CORS)) if (!h.has(k)) { h.set(k, v); changed = true; }
    if (!changed) return res;
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  },
};
