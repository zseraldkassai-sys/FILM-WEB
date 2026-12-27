const app = document.getElementById('app'), q = document.getElementById('q');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const api = async (url, o) => { const r = await fetch('/api/' + url, o), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
const poster = f => `<div class="poster">${f.poster ? `<img loading="lazy" src="${esc(f.poster)}" alt="">` : `<b>${esc(f.title)}</b>`}</div>`;
const card = f => `<a class="card" href="#/film/${f.id}">${poster(f)}<div>${esc(f.title)}</div><small>${esc(f.year)}</small></a>`;

async function home() {
  const rows = [['Népszerű filmek', ''], ['Legújabb filmek', 'sort=new'], ...[['Akciófilmek','Akció'],['Vígjátékok','Vígjáték'],['Horrorfilmek','Horror'],['Sci-fi filmek','Sci-fi'],['Drámák','Dráma']].map(([t, g]) => [t, 'genre=' + encodeURIComponent(g)])];
  const data = await Promise.all(rows.map(r => api('films?' + r[1])));
  const h = data[0].items.find(f => f.backdrop) || data[0].items[0];
  if (!h) return app.innerHTML = `<h2>Még nincs film</h2><p>${esc(data[0].error || 'Tölts fel videót a FILMEK mappába.')}</p>`;
  app.innerHTML = `<header class="hero" style="${h.backdrop ? `background-image:linear-gradient(transparent 30%,#09090b),url('${esc(h.backdrop)}')` : ''}"><h1>${esc(h.title)}</h1><a href="#/film/${h.id}"><button class="main">Megnézem</button></a></header>` +
    rows.map(([t], i) => data[i].items.length ? `<h2>${t}</h2><div class="row">${data[i].items.map(card).join('')}</div>` : '').join('');
}
async function list(page = 1) {
  const term = q.value, d = await api(`films?q=${encodeURIComponent(term)}&page=${page}`);
  if (term !== q.value) return;
  app.innerHTML = `<h2>${d.total} film</h2><div class="grid">${d.items.map(card).join('')}</div><p><button id="prev" ${page < 2 ? 'disabled' : ''}>Előző</button> ${page}. oldal <button id="next" ${page * 24 >= d.total ? 'disabled' : ''}>Következő</button></p>`;
  prev.onclick = () => list(page - 1); next.onclick = () => list(page + 1);
}
async function film(id) {
  const f = await api('film/' + id);
  app.innerHTML = `<div class="detail">${poster(f)}<div><h1>${esc(f.title)}</h1><p>${esc(f.year)} ${esc(f.genres.join(', '))}</p><p>${esc(f.text || 'Ehhez a filmhez még nincs leírás.')}</p><button class="main" id="start">Lejátszás</button></div></div><div id="box"></div><h2>Ajánlott filmek</h2><div class="row">${f.rec.map(card).join('')}</div>`;
  start.onclick = () => play(f);
}
function play(f) {
  box.innerHTML = `<div class="player"><video playsinline src="/api/video/${f.id}"></video><div class="spin"></div><div class="bar"><button id="pp">Lejátszás</button><input id="seek" type="range" value="0" max="1" step="any" aria-label="Idővonal"><small id="time">0:00</small><input id="vol" type="range" max="1" step=".05" value="1" aria-label="Hangerő"><button id="fs">Teljes képernyő</button></div></div><p id="err" role="alert"></p>`;
  const v = box.querySelector('video'), spin = box.querySelector('.spin'), key = 'pos:' + f.id;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const toggle = () => v.paused ? v.play().catch(() => {}) : v.pause();
  pp.onclick = v.onclick = toggle;
  v.onplay = () => pp.textContent = 'Szünet'; v.onpause = () => pp.textContent = 'Lejátszás';
  v.onloadedmetadata = () => { seek.max = v.duration; try { v.currentTime = +localStorage[key] || 0; } catch {} };
  v.ontimeupdate = () => { seek.value = v.currentTime; time.textContent = `${clock(v.currentTime)} / ${clock(v.duration || 0)}`; try { localStorage[key] = v.ended ? 0 : v.currentTime; } catch {} };
  seek.oninput = () => v.currentTime = seek.value; vol.oninput = () => v.volume = vol.value;
  fs.onclick = () => v.parentElement.requestFullscreen ? v.parentElement.requestFullscreen() : v.webkitEnterFullscreen?.();
  v.onwaiting = () => spin.hidden = false; v.onplaying = v.oncanplay = () => spin.hidden = true;
  v.onerror = () => { spin.hidden = true; err.textContent = `Ez a videó nem játszható le (.${f.ext}). Lehet, hogy a böngésző nem ismeri a formátumot, vagy a Drive korlátozta a letöltést. A hibát rögzítettük.`; api('report/' + f.id, { method: 'POST' }); };
  toggle();
}
async function admin(body) {
  let pass = sessionStorage.pass || '';
  const form = msg => { app.innerHTML = `<h2>Admin belépés</h2><p>${esc(msg)}</p><input id="pw" type="password" aria-label="Jelszó"> <button id="go">Belépés</button>`; go.onclick = () => { sessionStorage.pass = pw.value; admin(); }; };
  if (!pass) return form('');
  let s;
  try { s = await api('admin', { method: body ? 'POST' : 'GET', headers: { 'x-pass': encodeURIComponent(pass) }, body: body && JSON.stringify(body) }); }
  catch (e) { return form(e.message); }
  const all = await api('films?sort=new&q=' + encodeURIComponent(q.value));
  app.innerHTML = `<h2>Kapcsolat: ${s.error ? 'hiba' : 'rendben'}</h2><p>${esc(s.error)} ${s.count} beolvasott film</p><p><input id="fid" value="${esc(s.folder)}" aria-label="Mappaazonosító"> <button id="sf">Mappa mentése</button> <button id="ref">Könyvtár frissítése</button></p><h2>Hibás videók</h2><p>${s.broken.map(esc).join('<br>') || 'Nincs bejelentett hiba.'}</p><h2>Kategóriák</h2><p><small>Vesszővel elválasztva. A keresővel szűkíthetsz, majd frissítsd a könyvtárat.</small></p>` +
    all.items.map(f => `<p>${esc(f.title)} <small>.${f.ext}</small> <input data-id="${f.id}" value="${esc(f.genres.join(', '))}" aria-label="Kategóriák"></p>`).join('');
  sf.onclick = () => admin({ folder: fid.value.trim() }); ref.onclick = () => admin({});
  app.querySelectorAll('[data-id]').forEach(i => i.onchange = () => admin({ id: i.dataset.id, genres: i.value }));
}
async function route() {
  const [, page, id] = location.hash.split('/');
  try { await (page === 'film' ? film(id) : page === 'admin' ? admin() : page === 'all' ? list() : home()); }
  catch (e) { app.innerHTML = `<h2>Nem sikerült betölteni</h2><p>${esc(e.message)}</p>`; }
  scrollTo(0, 0);
}
let t; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { if (location.hash === '#/all') list(); else if (location.hash !== '#/admin') location.hash = '#/all'; }, 300); };
onhashchange = route; route();
