import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
try { process.loadEnvFile(); } catch {}
const E = process.env, DATA = new URL('./data.json', import.meta.url);
let db = { folder: '', genres: {} };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DATA)) }; } catch {}
const save = () => fs.writeFileSync(DATA, JSON.stringify(db));
const folder = () => db.folder || E.DRIVE_FOLDER_ID;
const GENRES = {28:'Akció',12:'Kaland',16:'Animáció',35:'Vígjáték',80:'Krimi',18:'Dráma',10751:'Családi',14:'Fantasy',27:'Horror',10749:'Romantikus',878:'Sci-fi',53:'Thriller'};

let tok = { exp: 0 };
async function token() {
  if (Date.now() < tok.exp) return tok.v;
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b({ alg: 'RS256', typ: 'JWT' }) + '.' + b({ iss: E.GOOGLE_CLIENT_EMAIL, scope: 'https://www.googleapis.com/auth/drive.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = crypto.sign('RSA-SHA256', Buffer.from(head), (E.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n')).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${sig}` }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || 'Google hitelesítési hiba');
  tok = { v: j.access_token, exp: Date.now() + 3500e3 };
  return tok.v;
}
const drive = async (path, headers = {}, signal) => fetch('https://www.googleapis.com/drive/v3/' + path, { headers: { ...headers, authorization: 'Bearer ' + await token() }, signal });

let lib = [], at = 0, loading, lastError = '';
const meta = new Map(), broken = new Map();
async function load() {
  const out = []; let page = '';
  do {
    const q = new URLSearchParams({ q: `'${folder()}' in parents and trashed=false`, pageSize: '1000', fields: 'nextPageToken,files(id,name,mimeType,size,createdTime)', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true', pageToken: page });
    const r = await drive('files?' + q); const j = await r.json();
    if (!r.ok) throw new Error(j.error?.message);
    out.push(...j.files); page = j.nextPageToken || '';
  } while (page);
  lib = out.filter(f => /\.(mp4|webm|mov|avi|mkv)$/i.test(f.name)).map(f => {
    const base = f.name.replace(/\.[^.]+$/, ''), m = base.match(/^(.*?)\s*\(((?:19|20)\d\d)\)/);
    return { id: f.id, title: (m ? m[1] : base).normalize('NFC'), year: m?.[2] || '', ext: f.name.split('.').pop().toLowerCase(), mime: f.mimeType, size: +f.size, added: f.createdTime };
  });
  at = Date.now(); lastError = ''; enrich();
}
// 60 mp-es gyorsítótár: az új és törölt filmek ezután frissülnek
async function library(force) {
  if (force || Date.now() - at > 60e3) {
    loading ||= load().catch(e => { lastError = e.message; at = Date.now(); }).finally(() => loading = null);
    if (force || !lib.length) await loading;
  }
  return lib;
}
let busy = false;
async function enrich() {
  if (busy || !E.TMDB_API_KEY) return; busy = true;
  for (const f of lib) {
    if (meta.has(f.id)) continue;
    try {
      const q = new URLSearchParams({ api_key: E.TMDB_API_KEY, language: 'hu-HU', query: f.title, ...(f.year && { year: f.year }) });
      const r = await fetch('https://api.themoviedb.org/3/search/movie?' + q);
      if (!r.ok) break;
      const x = (await r.json()).results?.[0];
      meta.set(f.id, x ? { poster: x.poster_path && 'https://image.tmdb.org/t/p/w500' + x.poster_path, backdrop: x.backdrop_path && 'https://image.tmdb.org/t/p/w1280' + x.backdrop_path, text: x.overview, genres: x.genre_ids.map(i => GENRES[i]).filter(Boolean) } : {});
    } catch { break; }
  }
  busy = false;
}
const view = f => ({ ...f, ...meta.get(f.id), genres: db.genres[f.id] || meta.get(f.id)?.genres || [] });

const send = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body)); };
const readBody = async req => { let s = ''; for await (const c of req) { s += c; if (s.length > 1e4) throw new Error('Túl nagy kérés'); } return JSON.parse(s || '{}'); };
const hash = s => crypto.createHash('sha256').update(String(s)).digest();
let fails = 0; setInterval(() => fails = 0, 600e3).unref();
const isAdmin = req => {
  if (fails > 20 || !E.ADMIN_PASSWORD) return false;
  const ok = crypto.timingSafeEqual(hash(decodeURIComponent(req.headers['x-pass'] || '')), hash(E.ADMIN_PASSWORD));
  if (!ok) fails++;
  return ok;
};

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), p = u.pathname, s = u.searchParams;
    const files = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'] };
    if (files[p]) { res.writeHead(200, { 'content-type': files[p][1] + '; charset=utf-8' }); return fs.createReadStream(new URL('../public/' + files[p][0], import.meta.url)).pipe(res); }
    if (p === '/api/films') {
      let l = (await library()).map(view);
      const q = (s.get('q') || '').toLocaleLowerCase('hu'), g = s.get('genre'), page = Math.max(1, +s.get('page') || 1);
      if (q) l = l.filter(f => f.title.toLocaleLowerCase('hu').includes(q));
      if (g) l = l.filter(f => f.genres.includes(g));
      l.sort(s.get('sort') === 'new' ? (a, b) => b.added.localeCompare(a.added) : (a, b) => b.year - a.year || a.title.localeCompare(b.title, 'hu'));
      // "popular": TMDB nélkül nincs nézettségi adat, ezért a legújabb évjárat az alap
      return send(res, 200, { total: l.length, items: l.slice((page - 1) * 24, page * 24), error: lastError });
    }
    let m = p.match(/^\/api\/(film|video|report)\/([\w-]+)$/);
    if (m) {
      const f = (await library()).find(x => x.id === m[2]);
      if (!f) return send(res, 404, { error: 'A film nem található' });
      if (m[1] === 'film') {
        const v = view(f);
        const rec = lib.filter(x => x.id !== f.id).map(view).sort((a, b) => b.genres.filter(g => v.genres.includes(g)).length - a.genres.filter(g => v.genres.includes(g)).length).slice(0, 8);
        return send(res, 200, { ...v, rec });
      }
      if (m[1] === 'report') { broken.set(f.id, f.title); return send(res, 200, {}); }
      const ac = new AbortController(); res.on('close', () => ac.abort());
      const r = await drive(`files/${f.id}?alt=media&supportsAllDrives=true`, req.headers.range ? { range: req.headers.range } : {}, ac.signal);
      if (!r.ok) { broken.set(f.id, `${f.title} (Drive hiba ${r.status})`); return send(res, r.status, { error: 'A Drive nem adta át a videót' }); }
      const h = { 'content-type': f.mime, 'accept-ranges': 'bytes' };
      for (const k of ['content-length', 'content-range']) if (r.headers.get(k)) h[k] = r.headers.get(k);
      res.writeHead(r.status, h);
      return Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res);
    }
    if (p === '/api/admin') {
      if (!isAdmin(req)) return send(res, 401, { error: 'Hibás jelszó, vagy túl sok próbálkozás' });
      if (req.method === 'POST') {
        const b = await readBody(req);
        if (b.folder !== undefined) { if (!/^[\w-]*$/.test(b.folder)) return send(res, 400, { error: 'Hibás mappaazonosító' }); db.folder = b.folder; lib = []; save(); }
        if (b.id) { const g = String(b.genres).split(',').map(x => x.trim()).filter(Boolean); if (g.length) db.genres[b.id] = g; else delete db.genres[b.id]; save(); }
      }
      await library(true);
      return send(res, 200, { folder: folder(), count: lib.length, error: lastError, broken: [...broken.values()] });
    }
    send(res, 404, { error: 'Nincs ilyen oldal' });
  } catch (e) {
    if (e.name === 'AbortError') return;
    console.error(e); if (!res.headersSent) send(res, 500, { error: 'Szerverhiba' });
  }
}).listen(E.PORT || 3000, () => console.log('FILM-WEB: http://localhost:' + (E.PORT || 3000)));
