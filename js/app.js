(function () {
'use strict';
const AV = { m: 'images/male.jpg', f: 'images/female.jpg' };
Object.values(AV).forEach(s => { new Image().src = s; });

const $ = id => document.getElementById(id);
const chat = $('chat'), inp = $('inp'), box = $('box'), clip = $('clip'), snd = $('snd'), fileEl = $('file');
let stage = 'code', teacher = null, busy = false, picked = null;

const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
function now() {
  const d = new Date(); let h = d.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  return bn(h) + ':' + bn(String(d.getMinutes()).padStart(2, '0')) + ' ' + ap;
}
const tick = (dbl, rd) => '<svg viewBox="0 0 18 18" class="' + (rd ? 'rd' : '') + '">' +
  (dbl ? '<path d="M1.5 9.5 5 13l6.5-7.5M7.5 13l1 .9L16 5.5"/>' : '<path d="M4 9.5 7.5 13 14 5.5"/>') + '</svg>';
const goDown = () => chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
const wait = ms => new Promise(r => setTimeout(r, ms));
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

function bubble(cls, text, sent) {
  const d = document.createElement('div'); d.className = 'm ' + cls;
  const t = document.createElement('span'); t.textContent = text;
  const m = document.createElement('span'); m.className = 'meta';
  m.innerHTML = now() + (sent ? tick(false) : '');
  d.append(t, m); chat.appendChild(d); goDown(); return d;
}
const bubbleIn = t => bubble('in', t, false);
const bubbleOut = t => bubble('out', t, true);
function markRead(d) { const m = d.querySelector('.meta'); m.innerHTML = m.firstChild.textContent + tick(true, true); }
function typing() {
  const ty = document.createElement('div'); ty.className = 'typ'; ty.innerHTML = '<i></i><i></i><i></i>';
  chat.appendChild(ty); goDown(); return ty;
}
async function say(text, ms) {
  const ty = typing(); await wait(ms == null ? 650 : ms); ty.remove(); return bubbleIn(text);
}
function setAvatar(g) { $('hav').innerHTML = '<img alt="" src="' + AV[g] + '">'; }
function lockInput(lock) {
  box.classList.toggle('lock', lock);
  inp.disabled = lock; inp.value = '';
  inp.placeholder = lock ? 'মেসেজ' : 'কোড নম্বর';
  clip.disabled = !lock; snd.disabled = lock;
}

/* ---- গাইডলাইন ---- */
const guide = $('guide');
$('guideBtn').onclick = () => { guide.classList.add('show'); guide.setAttribute('aria-hidden', 'false'); };
const closeGuide = () => { guide.classList.remove('show'); guide.setAttribute('aria-hidden', 'true'); };
$('guideX').onclick = closeGuide;
guide.onclick = e => { if (e.target === guide) closeGuide(); };

/* ---- শুরু ---- */
(async function () {
  await wait(80);
  await say('আপনার কোড নম্বর লিখুন', 330);
  inp.focus();
})();

/* ---- কোড সেন্ড ---- */
async function sendCode() {
  if (busy || stage !== 'code') return;
  const code = inp.value.trim();
  if (!code) { shake(box); return; }
  if (SCRIPT_URL.indexOf('http') !== 0) { bubbleIn('SCRIPT_URL সেট করা হয়নি'); return; }
  busy = true; inp.value = ''; inp.blur();
  const mine = bubbleOut(code);
  const ty = typing();
  let j = null, failed = false;
  try {
    const r = await Promise.all([
      fetch(SCRIPT_URL + '?action=lookup&code=' + encodeURIComponent(code)).then(x => x.json()),
      wait(700)
    ]);
    j = r[0];
  } catch (e) { failed = true; }
  ty.remove(); markRead(mine);
  if (failed) { bubbleIn('ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'); busy = false; inp.focus(); return; }
  if (!j || !j.ok) { bubbleIn('দুঃখিত, এই কোড নম্বরটি পাওয়া যায়নি। সঠিক কোড নম্বর লিখুন।'); busy = false; inp.focus(); return; }

  teacher = { code, name: j.name, g: j.gender === 'f' ? 'f' : 'm' };
  setAvatar(teacher.g);
  bubbleIn('আসসালামু আলাইকুম, ' + teacher.name + '। স্বাগতম!');
  await say('প্রিয় ' + (teacher.g === 'f' ? 'বোন' : 'ভাই') + ', আপনার পিকচারটি আপলোড করুন।', 700);
  stage = 'ready'; lockInput(true); busy = false;
}
snd.onclick = sendCode;
inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sendCode(); } });

/* ---- ছবি বাছাই ও প্রিভিউ ---- */
clip.onclick = () => { if (stage === 'ready' && !busy) fileEl.click(); };
fileEl.onchange = e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (f.type && f.type.indexOf('image/') !== 0) return;
  picked = { f, url: URL.createObjectURL(f) };
  $('pvi').src = picked.url; $('pv').classList.add('show');
};
const closePv = () => $('pv').classList.remove('show');
$('pvx').onclick = () => { closePv(); if (picked) { URL.revokeObjectURL(picked.url); picked = null; } };

/* ---- কম্প্রেস ও আপলোড ---- */
const readDataURL = f => new Promise((res, rej) => {
  const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('read')); r.readAsDataURL(f);
});
const imgFrom = src => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('decode')); im.src = src;
});
async function loadBitmap(file, url) {
  try { return await createImageBitmap(file); } catch (e) {}
  try { return await imgFrom(url); } catch (e) {}
  return await imgFrom(await readDataURL(file));
}
/* ছবি ছোট করে JPEG বানায়; না পারলে মূল ছবিই পাঠায় */
async function compress(it) {
  try {
    const bmp = await loadBitmap(it.f, it.url);
    const w = bmp.width || bmp.naturalWidth, h = bmp.height || bmp.naturalHeight, s = Math.min(1, 1600 / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    const u = c.toDataURL('image/jpeg', 0.82);
    if (u.length < 100) throw new Error('canvas');
    return { data: u.split(',')[1], mime: 'image/jpeg' };
  } catch (e) {
    const raw = await readDataURL(it.f);
    return { data: raw.split(',')[1], mime: (it.f.type && it.f.type.indexOf('image/') === 0) ? it.f.type : 'image/jpeg' };
  }
}
async function post(payload) {
  /* কোনো কাস্টম হেডার নেই, তাই ব্রাউজার preflight (OPTIONS) পাঠায় না — Apps Script এটি সাপোর্ট করে না */
  const r = await fetch(SCRIPT_URL, { method: 'POST', body: JSON.stringify(payload) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'সার্ভার ত্রুটি');
}

/* প্রোগ্রেস রিং: ছবির বাম-নিচ থেকে শুরু, ঘুরে একই জায়গায় এসে মিলবে */
function ringPath(w, h, r, i) {
  const a = i, b = i, c = w - i, d = h - i;
  return 'M' + a + ',' + (d - r) + ' L' + a + ',' + (b + r) + ' A' + r + ',' + r + ' 0 0 1 ' + (a + r) + ',' + b +
    ' L' + (c - r) + ',' + b + ' A' + r + ',' + r + ' 0 0 1 ' + c + ',' + (b + r) +
    ' L' + c + ',' + (d - r) + ' A' + r + ',' + r + ' 0 0 1 ' + (c - r) + ',' + d +
    ' L' + (a + r) + ',' + d + ' A' + r + ',' + r + ' 0 0 1 ' + a + ',' + (d - r);
}
function makeProg(pg, pct) {
  let d = 0, tg = 0, last = performance.now(), stop = false, fin;
  const p = new Promise(r => fin = r);
  (function f(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (d < tg) d = Math.min(tg, d + Math.max(38, (tg - d) * 3) * dt);
    pg.style.strokeDasharray = d + ' 100';
    pct.textContent = bn(Math.floor(d)) + '%';
    if (d >= 100) return fin();
    if (!stop) requestAnimationFrame(f);
  })(last);
  return { set: v => { tg = Math.max(tg, v); }, stop: () => { stop = true; }, done: p };
}

$('pvs').onclick = async () => {
  if (!picked || busy) return;
  busy = true; const it = picked; picked = null; closePv(); clip.disabled = true;

  const d = document.createElement('div'); d.className = 'm out img';
  d.innerHTML = '<div class="pic"><img alt=""><div class="shade"></div><svg class="ring"><path class="tk" pathLength="100"/><path class="pg" pathLength="100" stroke-dasharray="0 100"/></svg><div class="pct">০%</div></div><span class="meta">' + now() + tick(false) + '</span>';
  const pic = d.querySelector('.pic'), im = d.querySelector('img');
  im.src = it.url; chat.appendChild(d); goDown();
  await new Promise(r => { if (im.complete && im.naturalWidth) r(); else { im.onload = r; im.onerror = r; } });
  const w = pic.clientWidth, h = pic.clientHeight, ring = d.querySelector('.ring');
  ring.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  const pd = ringPath(w, h, 14, 3), paths = ring.querySelectorAll('path');
  paths[0].setAttribute('d', pd); paths[1].setAttribute('d', pd);
  goDown();
  const prog = makeProg(paths[1], d.querySelector('.pct'));

  let ok = false, why = '';
  try {
    const c = await compress(it); prog.set(10);
    const payload = { code: teacher.code, data: c.data, mime: c.mime };
    let cur = 10;
    const creep = setInterval(() => { cur += (88 - cur) * 0.05; prog.set(cur); }, 150);
    try {
      try { await post(payload); }
      catch (e) { await wait(900); await post(payload); }
      ok = true; prog.set(100);
    } finally { clearInterval(creep); }
  } catch (e) { ok = false; why = (e instanceof Error) ? e.message.slice(0, 90) : 'ছবি প্রসেস হয়নি'; console.error(e); }

  if (ok) {
    await prog.done; pic.classList.add('done');
    const m = d.querySelector('.meta'); m.innerHTML = m.firstChild.textContent + tick(true, true);
    await wait(450);
    await say('আলহামদুলিল্লাহ আপনার পিকচার আপলোড সম্পন্ন হয়েছে।', 600);
  } else {
    prog.stop(); pic.classList.add('bad');
    d.querySelector('.pct').textContent = '✕';
    await wait(300);
    bubbleIn('দুঃখিত, আপলোড হয়নি। আবার চেষ্টা করুন।' + (why ? ' (' + why + ')' : ''));
  }
  URL.revokeObjectURL(it.url);
  busy = false; clip.disabled = false;
};
})();
