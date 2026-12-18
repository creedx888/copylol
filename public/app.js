const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- window chrome: minimize collapses, close shows the "staying open" dialog ----
document.querySelectorAll('[data-min]').forEach((b) => b.addEventListener('click', () => b.closest('.win').classList.toggle('min')));
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { $('modal').hidden = false; $('ok').focus(); }));
$('ok').addEventListener('click', () => ($('modal').hidden = true));
addEventListener('keydown', (e) => e.key === 'Escape' && ($('modal').hidden = true));

// ---- taskbar clock: "8:32 PM" + "Thu, Dec 17, 2026" ----
function tick() {
  const d = new Date();
  $('time').textContent = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  $('date').textContent = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}
tick(); setInterval(tick, 1000);
$('yr').textContent = new Date().getFullYear();

// ---- icons (simple stroke glyphs) + brand tints sampled from the screenshot ----
const ICONS = {
  twitch: '<path d="M5 4h14v10l-4 4h-3l-3 2v-2H5z"/><path d="M11 8v4M15 8v4"/>',
  instagram: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".6"/>',
  discord: '<path d="M7 7c3-1.5 7-1.5 10 0 2 3 3 6 3 9-1.5 1.3-3 2-4.5 2.2l-1-1.6c-2 .4-3 .4-5 0l-1 1.6C5 18 3.500 17.300 3 16c0-3 1-6 4-9z"/><circle cx="9.200" cy="12.500" r=".8"/><circle cx="14.800" cy="12.500" r=".8"/>',
  tiktok: '<path d="M13 4v10.500a3.500 3.500 0 1 1-3.500-3.500"/><path d="M13 4c.4 2.200 1.900 3.600 4.200 3.800"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  youtube: '<rect x="3.500" y="6" width="17" height="12" rx="4"/><path d="M10.500 9.500v5l4-2.500z"/>',
};
const TINT = { twitch: '#ffad63', instagram: '#f28a49', discord: '#ffc27f', tiktok: '#e9823e', x: '#d99b70', youtube: '#ff762e' };

const links = (list) => list.map((l) => `
  <li><a href="${esc(l.url)}" target="_blank" rel="noopener">
    <span class="ico" style="background:${TINT[l.icon] || '#ffad63'}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[l.icon] || ''}</svg></span>
    <span class="t"><strong>${esc(l.name)}</strong><small>${esc(l.handle)}</small></span>
    <em>${esc(l.count)}</em></a></li>`).join('');

async function loadConfig() {
  const c = await (await fetch('/api/config')).json();
  $('stats').innerHTML = c.stats.map((s) => `<li><b>${esc(s.value)}</b><span>${esc(s.label)}</span></li>`).join('');
  $('main').innerHTML = links(c.main);
  $('elsewhere').innerHTML = links(c.elsewhere);
  $('mail').textContent = c.email; $('mail').href = `mailto:${c.email}`;
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(c.email); $('copy').querySelector('span').textContent = 'copied'; } catch {}
    setTimeout(() => ($('copy').querySelector('span').textContent = 'copy'), 1500);
  };
  $('watch').href = `https://twitch.tv/${c.channel}`;
  // parent = whatever host the page is served from, so the embed works on any domain/IP
  $('player').src = `https://player.twitch.tv/?channel=${encodeURIComponent(c.channel)}&parent=${location.hostname}&muted=true&autoplay=false`;
}
$('copy').innerHTML = '<span>copy</span>';

// ---- live status (server-side Twitch check) ----
function setPills(state, big, small) {
  $('pill').dataset.state = state; $('tw-pill').dataset.state = state;
  $('pill-text').textContent = big; $('tw-text').textContent = small;
}
async function loadStatus() {
  try {
    const s = await (await fetch('/api/status', { cache: 'no-store' })).json();
    if (s.error === 'not_configured') { setPills('setup', 'add Twitch API keys to enable live status', 'setup needed'); return; }
    if (s.error) throw new Error(s.error);
    if (s.live) setPills('live', `live now${s.game ? ' · ' + s.game : ''} · ${s.viewers.toLocaleString()} watching`, 'live');
    else setPills('off', 'offline right now', 'offline');
  } catch { setPills('off', 'status unavailable', 'unavailable'); }
}
loadConfig().catch(() => {});
loadStatus(); setInterval(loadStatus, 30000);
