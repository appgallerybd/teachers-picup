(function () {
'use strict';
const $ = id => document.getElementById(id);
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const nd = s => String(s == null ? '' : s).replace(/[০-৯]/g, c => '০১২৩৪৫৬৭৮৯'.indexOf(c)).toLowerCase().replace(/\s+/g, '');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHK = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7"/></svg>';
const CRS = '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>';

let token = null, data = null, st = { q: '', s: 'all', c: 'all' };

async function api(payload) {
  const r = await fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify(payload) });
  return r.json();
}
const show = (id, on) => { const e = $(id); e.classList.toggle('show', on); e.setAttribute('aria-hidden', on ? 'false' : 'true'); };

/* ---- লগইন ---- */
$('adminBtn').onclick = () => {
  if (token) { show('dash', true); load(); return; }
  $('lerr').textContent = ''; show('login', true); setTimeout(() => $('lu').focus(), 150);
};
$('loginX').onclick = () => show('login', false);
$('login').onclick = e => { if (e.target.id === 'login') show('login', false); };
$('eye').onclick = () => { const p = $('lp'); const on = p.type === 'password'; p.type = on ? 'text' : 'password'; $('eye').classList.toggle('on', on); };
$('lp').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
$('lu').addEventListener('keydown', e => { if (e.key === 'Enter') $('lp').focus(); });
$('lgo').onclick = doLogin;

async function doLogin() {
  const u = $('lu').value.trim(), p = $('lp').value;
  const err = $('lerr');
  if (!u || !p) { err.textContent = 'ইউজারনেম ও পাসওয়ার্ড দিন'; return; }
  if (SCRIPT_URL.indexOf('http') !== 0) { err.textContent = 'SCRIPT_URL সেট করা হয়নি'; return; }
  const b = $('lgo'); b.disabled = true; b.classList.add('ld'); err.textContent = '';
  try {
    const r = await api({ action: 'login', user: u, pass: p });
    if (r.ok) {
      token = r.token; $('lp').value = ''; show('login', false); show('dash', true); load();
    } else {
      err.textContent = r.error === 'locked' ? 'কয়েক মিনিট পরে আবার চেষ্টা করুন' :
        r.error === 'not_set' ? 'অ্যাডমিন ইউজারনেম সেট করা হয়নি' : 'ইউজারনেম বা পাসওয়ার্ড ভুল';
      const c = document.querySelector('.lcard'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
    }
  } catch (e) { err.textContent = 'ইন্টারনেট সংযোগ পরীক্ষা করুন'; }
  b.disabled = false; b.classList.remove('ld');
}

/* ---- ড্যাশবোর্ড ---- */
$('dClose').onclick = () => show('dash', false);
$('dOut').onclick = () => { token = null; data = null; show('dash', false); };
$('dRef').onclick = () => load(true);

async function load(manual) {
  const body = $('dbody'), ref = $('dRef');
  if (!data) body.innerHTML = '<div class="ldg"><i></i></div>';
  ref.classList.add('spin');
  try {
    const r = await api({ action: 'summary', token });
    if (!r.ok) {
      token = null; data = null; show('dash', false);
      $('lerr').textContent = 'সেশন শেষ হয়েছে, আবার লগইন করুন'; show('login', true); return;
    }
    data = r.data; render();
  } catch (e) {
    if (!data) body.innerHTML = '<div class="emp">ডেটা আনা যায়নি। ইন্টারনেট দেখে রিফ্রেশ চাপুন।</div>';
  }
  ref.classList.remove('spin');
}

function stats() {
  const T = data.teachers;
  const types = data.cats.slice();
  T.forEach(t => { if (types.indexOf(t.type) < 0) types.push(t.type); });
  const cats = types.map(c => {
    const list = T.filter(t => t.type === c), done = list.filter(t => t.n > 0).length;
    return { name: c, total: list.length, done, left: list.length - done, pct: list.length ? Math.round(done / list.length * 100) : 0 };
  }).filter(c => c.total > 0);
  const total = T.length, done = T.filter(t => t.n > 0).length;
  return { cats, total, done, left: total - done, pct: total ? Math.round(done / total * 100) : 0 };
}

function render() {
  const S = stats();
  $('dUpd').textContent = 'হালনাগাদ: ' + data.updated;
  let h = '<div class="hero"><div class="donut"><svg viewBox="0 0 100 100"><defs><linearGradient id="gdn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0284c7"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs><circle class="tk" cx="50" cy="50" r="42"/><circle class="pg" id="dpg" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="0 100"/></svg><div class="dpc">' + bn(S.pct) + '%</div></div>' +
    '<div class="hs"><div>মোট <b>' + bn(S.total) + '</b></div><div class="g">জমা দিয়েছেন <b>' + bn(S.done) + '</b></div><div class="r">বাকি <b>' + bn(S.left) + '</b></div></div></div>';
  h += '<div class="cgrid">';
  S.cats.forEach(c => {
    h += '<div class="cc' + (st.c === c.name ? ' on' : '') + '" data-c="' + esc(c.name) + '"><div class="ct">' + esc(c.name) + '</div>' +
      '<div class="cn"><span><b>' + bn(c.done) + '</b> / ' + bn(c.total) + ' জন জমা দিয়েছেন</span></div>' +
      '<div class="pb"><i data-w="' + c.pct + '"></i></div>' +
      '<div class="cm"><span class="rd">বাকি: ' + bn(c.left) + ' জন</span><span>' + bn(c.pct) + '%</span></div></div>';
  });
  h += '</div>';
  h += '<div class="flt"><div class="sr"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input id="dq" type="text" placeholder="নাম বা কোড খুঁজুন" autocomplete="off" value="' + esc(st.q) + '"></div>' +
    '<div class="chips" id="chS">' + chip('s', 'all', 'সব') + chip('s', 'done', 'জমা দিয়েছেন') + chip('s', 'left', 'বাকি') + '</div>' +
    '<div class="chips" id="chC">' + chip('c', 'all', 'সব কেন্দ্র') + S.cats.map(c => chip('c', c.name, c.name)).join('') + '</div></div>';
  h += '<div class="cnt" id="dcnt"></div><div id="dlist"></div>';
  $('dbody').innerHTML = h;

  requestAnimationFrame(() => requestAnimationFrame(() => {
    const pg = $('dpg'); if (pg) pg.setAttribute('stroke-dasharray', S.pct + ' 100');
    document.querySelectorAll('.pb i').forEach(i => { i.style.width = i.dataset.w + '%'; });
  }));

  $('dq').oninput = e => { st.q = e.target.value; list(); };
  document.querySelectorAll('.chip').forEach(c => c.onclick = () => { st[c.dataset.k] = c.dataset.v; syncChips(); list(); });
  document.querySelectorAll('.cc').forEach(c => c.onclick = () => {
    st.c = (st.c === c.dataset.c) ? 'all' : c.dataset.c; syncChips(); list();
  });
  list();
}
const chip = (k, v, label) => '<button class="chip' + (st[k] === v ? ' on' : '') + '" data-k="' + k + '" data-v="' + esc(v) + '">' + esc(label) + '</button>';
function syncChips() {
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', st[c.dataset.k] === c.dataset.v));
  document.querySelectorAll('.cc').forEach(c => c.classList.toggle('on', st.c === c.dataset.c));
}

function list() {
  const q = nd(st.q);
  const rows = data.teachers.filter(t =>
    (st.s === 'all' || (st.s === 'done') === (t.n > 0)) &&
    (st.c === 'all' || t.type === st.c) &&
    (!q || nd(t.name).indexOf(q) >= 0 || nd(t.code).indexOf(q) >= 0));
  $('dcnt').textContent = 'দেখানো হচ্ছে: ' + bn(rows.length) + ' জন';
  $('dlist').innerHTML = rows.length ? rows.map((t, i) =>
    '<div class="tr ' + (t.n > 0 ? 'ok' : 'no') + '" style="animation-delay:' + Math.min(i, 10) * 0.03 + 's">' +
    '<div class="ci">' + esc(Array.from(t.name)[0] || '•') + '</div>' +
    '<div class="tm"><b>' + esc(t.name) + '</b><small>কোড: ' + esc(t.code) + ' · ' + esc(t.type) + '</small></div>' +
    '<div class="bd">' + (t.n > 0 ? CHK : CRS) + '</div></div>').join('') : '<div class="emp">কাউকে পাওয়া যায়নি</div>';
}
})();
