// idea_slop API: thumbs up/down and comments for the games on huazheyiny.github.io/games/.
// Runs on Cloudflare Workers with a D1 database bound as DB.
//
//   GET    /v1/summary?games=a,b&voter=<uuid>   counts for the cards
//   POST   /v1/vote      {game, voter, value: "up" | "down" | "none"}
//   GET    /v1/comments?game=a&before=<id>&limit=20
//   POST   /v1/comments  {game, voter, name, text}
//   DELETE /v1/comments/<id>    needs "Authorization: Bearer <ADMIN_TOKEN>"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NAME_MAX = 24, TEXT_MAX = 500;

class HttpError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
const bad = (code, message) => new HttpError(400, code, message);

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
function list(v) { return String(v || '').split(',').map(s => s.trim()).filter(Boolean); }

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const h = { 'Vary': 'Origin' };
  if (origin && list(env.ALLOWED_ORIGINS).includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'GET, POST, DELETE, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Visitors are told apart for rate limits by a salted hash of their IP. The IP itself is never stored.
async function ipHash(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  return (await sha256Hex(ip + '|' + (env.IP_SALT || 'idea_slop'))).slice(0, 20);
}

// Fixed-window counter in D1. Throws 429 once a key goes over its limit.
async function hit(env, ctx, key, windowSec, limit) {
  const now = Math.floor(Date.now() / 1000), bucket = Math.floor(now / windowSec);
  const row = await env.DB.prepare(
    'INSERT INTO rate (k, n, exp) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n'
  ).bind(key + ':' + bucket, (bucket + 1) * windowSec).first();
  if (Math.random() < 0.02) ctx.waitUntil(env.DB.prepare('DELETE FROM rate WHERE exp < ?1').bind(now).run());
  if (row.n > limit) throw new HttpError(429, 'slow_down', 'Too many requests. Try again later.');
}

function knownGame(env, game) {
  if (typeof game !== 'string' || !list(env.GAMES).includes(game)) throw bad('unknown_game', 'Unknown game.');
  return game;
}
function voterId(v) {
  if (typeof v !== 'string' || !UUID.test(v)) throw bad('bad_voter', 'Missing or malformed voter id.');
  return v.toLowerCase();
}
async function body(request) {
  if (Number(request.headers.get('content-length') || 0) > 4096) throw bad('too_large', 'Request body is too large.');
  try { const b = await request.json(); if (b && typeof b === 'object') return b; } catch (e) { /* fall through */ }
  throw bad('bad_json', 'Body must be a JSON object.');
}

async function tally(env, game, voter) {
  const [count, mine] = await env.DB.batch([
    env.DB.prepare('SELECT COALESCE(SUM(value = 1), 0) AS up, COALESCE(SUM(value = -1), 0) AS down FROM votes WHERE game = ?1').bind(game),
    env.DB.prepare('SELECT value FROM votes WHERE game = ?1 AND voter = ?2').bind(game, voter)
  ]);
  const v = mine.results[0] ? mine.results[0].value : 0;
  return { up: count.results[0].up, down: count.results[0].down, mine: v === 1 ? 'up' : v === -1 ? 'down' : null };
}

async function summary(url, env) {
  const games = list(url.searchParams.get('games')).filter(g => list(env.GAMES).includes(g)).slice(0, 50);
  const voter = UUID.test(url.searchParams.get('voter') || '') ? url.searchParams.get('voter').toLowerCase() : '';
  const out = {};
  for (const g of games) out[g] = { up: 0, down: 0, mine: null, comments: 0 };
  if (!games.length) return json({ games: out });
  const marks = games.map((_, i) => '?' + (i + 1)).join(',');
  const [votes, mine, comments] = await env.DB.batch([
    env.DB.prepare(`SELECT game, SUM(value = 1) AS up, SUM(value = -1) AS down FROM votes WHERE game IN (${marks}) GROUP BY game`).bind(...games),
    env.DB.prepare(`SELECT game, value FROM votes WHERE game IN (${marks}) AND voter = ?${games.length + 1}`).bind(...games, voter),
    env.DB.prepare(`SELECT game, COUNT(*) AS n FROM comments WHERE game IN (${marks}) GROUP BY game`).bind(...games)
  ]);
  for (const r of votes.results) { out[r.game].up = r.up; out[r.game].down = r.down; }
  for (const r of mine.results) out[r.game].mine = r.value === 1 ? 'up' : 'down';
  for (const r of comments.results) out[r.game].comments = r.n;
  return json({ games: out });
}

async function vote(request, env, ctx) {
  const b = await body(request), game = knownGame(env, b.game), voter = voterId(b.voter);
  const value = b.value === 'up' ? 1 : b.value === 'down' ? -1 : b.value === 'none' ? 0 : null;
  if (value === null) throw bad('bad_value', 'value must be "up", "down" or "none".');
  const iph = await ipHash(request, env);
  await hit(env, ctx, 'vote:' + iph, 60, 30);
  const now = Math.floor(Date.now() / 1000);
  const existing = await env.DB.prepare('SELECT value FROM votes WHERE game = ?1 AND voter = ?2').bind(game, voter).first();
  if (value === 0) {
    if (existing) await env.DB.prepare('DELETE FROM votes WHERE game = ?1 AND voter = ?2').bind(game, voter).run();
  } else if (existing) {
    await env.DB.prepare('UPDATE votes SET value = ?3, ts = ?4 WHERE game = ?1 AND voter = ?2').bind(game, voter, value, now).run();
  } else {
    // One browser is one voter. Cap how many fresh voters a single address can add per day, so the count is hard to stuff.
    await hit(env, ctx, 'newvote:' + game + ':' + iph, 86400, 20);
    await env.DB.prepare('INSERT INTO votes (game, voter, value, iph, ts) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(game, voter) DO UPDATE SET value = ?3, ts = ?5')
      .bind(game, voter, value, iph, now).run();
  }
  return json(await tally(env, game, voter));
}

async function listComments(url, env) {
  const game = knownGame(env, url.searchParams.get('game'));
  const before = Math.max(0, parseInt(url.searchParams.get('before') || '0', 10) || 0);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '20', 10) || 20));
  const rows = await env.DB.prepare(
    'SELECT id, name, text, ts FROM comments WHERE game = ?1 AND (?2 = 0 OR id < ?2) ORDER BY id DESC LIMIT ?3'
  ).bind(game, before, limit + 1).all();
  const comments = rows.results.slice(0, limit);
  return json({ comments, more: rows.results.length > limit });
}

function clean(value, max, field) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw bad('bad_' + field, field + ' must be text.');
  const t = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if ([...t].length > max) throw bad(field + '_too_long', field + ' is longer than ' + max + ' characters.');
  return t;
}

async function addComment(request, env, ctx) {
  const b = await body(request), game = knownGame(env, b.game);
  voterId(b.voter);
  if (b.website) return json({ comment: null });           // honeypot field: bots fill it, people never see it
  const name = clean(b.name, NAME_MAX, 'name').replace(/\n/g, ' ');
  const text = clean(b.text, TEXT_MAX, 'text');
  if (!text) throw bad('empty', 'Write something first.');
  if ((text.match(/https?:\/\//gi) || []).length > 2) throw bad('too_many_links', 'Too many links.');
  const iph = await ipHash(request, env);
  await hit(env, ctx, 'comment:' + iph, 60, 3);
  await hit(env, ctx, 'commentday:' + iph, 86400, 30);
  const row = await env.DB.prepare(
    'INSERT INTO comments (game, name, text, iph, ts) VALUES (?1, ?2, ?3, ?4, ?5) RETURNING id, name, text, ts'
  ).bind(game, name, text, iph, Math.floor(Date.now() / 1000)).first();
  return json({ comment: row }, 201);
}

async function deleteComment(request, env, id) {
  const given = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  // Compare hashes so the check takes the same time whatever was sent. With no ADMIN_TOKEN set, nobody can delete.
  if (!env.ADMIN_TOKEN || !given || (await sha256Hex(given)) !== (await sha256Hex(env.ADMIN_TOKEN))) {
    throw new HttpError(401, 'unauthorized', 'Admin token required.');
  }
  const res = await env.DB.prepare('DELETE FROM comments WHERE id = ?1').bind(id).run();
  return json({ deleted: res.meta.changes });
}

async function route(request, url, env, ctx) {
  const path = url.pathname.replace(/\/+$/, ''), m = request.method;
  if (m === 'GET' && path === '/v1/summary') return summary(url, env);
  if (m === 'POST' && path === '/v1/vote') return vote(request, env, ctx);
  if (m === 'GET' && path === '/v1/comments') return listComments(url, env);
  if (m === 'POST' && path === '/v1/comments') return addComment(request, env, ctx);
  const del = /^\/v1\/comments\/(\d{1,12})$/.exec(path);
  if (m === 'DELETE' && del) return deleteComment(request, env, Number(del[1]));
  if (m === 'GET' && (path === '' || path === '/v1')) return json({ service: 'idea_slop api', ok: true });
  throw new HttpError(404, 'not_found', 'No such endpoint.');
}

export default {
  async fetch(request, env, ctx) {
    const cors = corsHeaders(request, env);
    let res;
    if (request.method === 'OPTIONS') res = new Response(null, { status: 204 });
    else {
      try { res = await route(request, new URL(request.url), env, ctx); }
      catch (err) {
        if (err instanceof HttpError) res = json({ error: err.code, message: err.message }, err.status);
        else { console.error(err && err.stack || err); res = json({ error: 'server_error', message: 'Something went wrong.' }, 500); }
      }
    }
    for (const k in cors) res.headers.set(k, cors[k]);
    return res;
  }
};
