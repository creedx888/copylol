const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

const ICONS = {
  twitch: '<path d="M5 4h14v10l-4 4h-3l-3 2v-2H5z"/><path d="M11 8v4M15 8v4"/>',
  instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".6"/>',
  discord: '<path d="M7 7c3-1.5 7-1.5 10 0 2 3 3 6 3 9-1.5 1.3-3 2-4.5 2.2l-1-1.6c-2 .4-3 .4-5 0l-1 1.6C5 18 3.5 17.3 3 16c0-3 1-6 4-9z"/><circle cx="9.2" cy="12.5" r=".8"/><circle cx="14.8" cy="12.5" r=".8"/>',
  tiktok: '<path d="M13 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M13 4c.4 2.2 1.9 3.6 4.2 3.8"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  youtube: '<rect x="3.5" y="6" width="17" height="12" rx="4"/><path d="M10.5 9.5v5l4-2.5z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M4.5 8l7.5 5 7.5-5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.500"/><path d="M5 15V6.500A1.500 1.500 0 0 1 6.500 5H15"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  volOff: '<path d="M4 9.500h3.500L12 6v12l-4.500-3.500H4z"/><path d="M16 9.500l4 5M20 9.500l-4 5"/>',
  volOn: '<path d="M4 9.500h3.500L12 6v12l-4.500-3.500H4z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  moon: '<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
};
const TINT = { twitch: '#b69cf5', instagram: '#f7a1bf', discord: '#a6a8f6', tiktok: '#e9e4ef', x: '#b4abbb', youtube: '#f68f8f', mail: '#ffd0a6' };
const tile = (k) => `<span class="tile" style="background:${TINT[k] || '#ff9a3d'}">${svg(ICONS[k] || '')}</span>`;

// ---------- window management (taskbar buttons restore/minimize windows) ----------
const wins = [...document.querySelectorAll('.win[data-title]')];
$('tasks').innerHTML = wins.map((w) => `<button class="tbtn" data-win="${w.id}" aria-pressed="true">${esc(w.dataset.title)}</button>`).join('')
  + '<button class="tbtn" id="tw-task" data-win="w-twitch" data-state="loading" aria-pressed="true" data-keep><i></i><span>twitch: …</span></button>';
const setVisible = (id, show) => {
  $(id).classList.toggle('gone', !show);
  document.querySelectorAll(`[data-win="${id}"]`).forEach((b) => b.setAttribute('aria-pressed', show));
};
$('tasks').addEventListener('click', (e) => {
  const b = e.target.closest('[data-win]'); if (!b) return;
  const w = $(b.dataset.win);
  if (w.classList.contains('gone')) { setVisible(w.id, true); w.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  else if (b.id !== 'tw-task') setVisible(w.id, false);
  else w.scrollIntoView({ behavior: 'smooth', block: 'center' });
});
document.querySelectorAll('[data-min]').forEach((b) => b.addEventListener('click', () => setVisible(b.closest('.win').id, false)));
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { $('modal').hidden = false; $('ok').focus(); }));
$('ok').addEventListener('click', () => ($('modal').hidden = true));
addEventListener('keydown', (e) => e.key === 'Escape' && ($('modal').hidden = true));

// ---------- tray: theme, clock ----------
const root = document.documentElement;
const paintTheme = () => ($('theme').innerHTML = svg(root.dataset.theme === 'light' ? ICONS.sun : ICONS.moon));
$('theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  paintTheme();
});
paintTheme();
function tick() {
  const d = new Date();
  $('time').textContent = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  $('date').textContent = d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' }); // 12/18/2026
}
tick(); setInterval(tick, 1000);
$('yr').textContent = new Date().getFullYear();
$('copy').innerHTML = svg(ICONS.copy);

// ---------- stream player (Twitch embed API, falls back to a plain iframe) ----------
let player = null, muted = true;
const paintVol = () => ($('vol').innerHTML = svg(muted ? ICONS.volOff : ICONS.volOn));
paintVol();
function mountPlayer(channel) {
  const host = location.hostname; // parent = whatever domain/IP serves this page
  if (window.Twitch?.Player) {
    player = new Twitch.Player('player', { channel, parent: [host], muted: true, autoplay: false, width: '100%', height: '100%' });
  } else {
    $('player').innerHTML = `<iframe src="https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${host}&muted=true&autoplay=false" allowfullscreen title="twitch player"></iframe>`;
  }
}
$('vol').addEventListener('click', () => { muted = !muted; try { player?.setMuted(muted); if (!muted) player?.setVolume(0.5); } catch {} paintVol(); });

// ---------- config ----------
async function loadConfig() {
  const c = await (await fetch('/api/config')).json();
  document.title = c.name; $('name').textContent = c.name; $('name2').textContent = c.name; $('start-name').textContent = c.name;
  for (const id of ['avatar', 'avatar2']) $(id).src = c.avatar || 'avatar.svg';
  $('stats').innerHTML = c.stats.map((s) => `<li><b>${esc(s.value)}</b><span>${esc(s.label)}</span></li>`).join('');
  const row = (l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${tile(l.icon)}<span class="t"><strong>${esc(l.name)}</strong><small>${esc(l.handle)}</small></span><em>${esc(l.count)}</em></a></li>`;
  $('main').innerHTML = c.main.map(row).join('');
  $('elsewhere').innerHTML = c.elsewhere.map(row).join('');
  $('mail').textContent = c.email; $('mail').href = `mailto:${c.email}`;
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(c.email); $('copy').innerHTML = svg(ICONS.check); } catch {}
    setTimeout(() => ($('copy').innerHTML = svg(ICONS.copy)), 1500);
  };
  $('icons').innerHTML = [...c.main.slice(0, 3).map((l) => ({ ...l, label: l.name })), { icon: 'mail', url: `mailto:${c.email}`, label: 'business email' }]
    .map((l) => `<a class="icon" href="${esc(l.url)}" target="_blank" rel="noopener">${tile(l.icon)}<span>${esc(l.label)}</span></a>`).join('');
  $('tw-handle').textContent = `twitch.tv/${c.channel}`;
  $('watch').href = `https://twitch.tv/${c.channel}`;
  window.__name = c.name;
  mountPlayer(c.channel);
}

// ---------- live status ----------
function setStatus(state, big, small, task) {
  $('pill').dataset.state = state; $('tw-pill').dataset.state = state; $('tw-task').dataset.state = state;
  $('pill-text').textContent = big; $('tw-text').textContent = small; $('tw-task').querySelector('span').textContent = task;
  document.title = state === 'live' ? `● LIVE · ${window.__name || 'CREED'}` : (window.__name || 'CREED');
}
async function loadStatus() {
  try {
    const s = await (await fetch('/api/status', { cache: 'no-store' })).json();
    if (s.error) throw new Error(s.error);
    if (s.live) setStatus('live', `live now${s.game ? ' · ' + s.game : ''} · ${s.viewers.toLocaleString()} watching`, 'live', 'twitch: live');
    else setStatus('off', 'offline right now', 'offline', 'twitch: offline');
  } catch { setStatus('off', 'status unavailable', 'unavailable', 'twitch: unavailable'); }
}
loadConfig().catch(() => {});
loadStatus(); setInterval(loadStatus, 30000);
