// Nền của extension: gửi dữ liệu về dashboard trên máy (127.0.0.1:4527) và quét ngầm nhẹ nhàng theo lịch.
// Quét ngầm = mở 1 tab nền, xem 1 trang tìm kiếm / hashtag / kênh đối thủ + vài video thắng cần khung hình, rồi đóng.
// Gặp CAPTCHA → tạm dừng 6 giờ và báo về dashboard. Không đăng bài, không bấm theo dõi / thích / bình luận.
const SERVER = 'http://127.0.0.1:4527';
const DEF = { auto: true, everyMin: 20, maxPerDay: 80, fromHour: 7, toHour: 23, scrolls: 3, framesPerRun: 4 };
const get = k => chrome.storage.local.get(k);
const set = o => chrome.storage.local.set(o);
const today = () => new Date().toLocaleDateString('sv');

async function api(path, body) {
  const r = await fetch(SERVER + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
async function settings() { return { ...DEF, ...(await get('settings')).settings }; }
async function bump(key, n = 1) {
  const s = await get(['stat']); const st = s.stat?.day === today() ? s.stat : { day: today(), sent: 0, pages: 0, frames: 0 };
  st[key] = (st[key] || 0) + n; await set({ stat: st }); return st;
}

// ---- danh sách video cần khung hình (cache 10 phút) ----
let needCache = { at: 0, list: [] };
async function needList() {
  if (Date.now() - needCache.at < 600000) return needCache.list;
  try { needCache = { at: Date.now(), list: await api('/api/need-frames') }; } catch {}
  return needCache.list;
}

// ---- gom dữ liệu theo lô để không gửi dồn dập ----
const recent = new Map();   // id → thời điểm gửi gần nhất
let batch = [], batchPage = '', timer = null;
async function flush() {
  timer = null;
  if (!batch.length) return;
  const items = batch, page = batchPage; batch = [];
  try {
    const r = await api('/api/ingest', { page, items });
    await bump('sent', r.added || 0);
    await set({ last: { at: Date.now(), ...r, ok: true } });
  } catch (e) { await set({ last: { at: Date.now(), ok: false, error: 'Không kết nối được dashboard (đã chạy npm start chưa?)' } }); }
}

let autoTab = null, autoResolve = null;

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    if (msg.type === 'hello') {
      const s = await settings();
      const isAuto = sender.tab && sender.tab.id === autoTab;
      return reply({ auto: isAuto, scrolls: isAuto && !/\/video\//.test(sender.tab.url || '') ? s.scrolls : 0, need: (await needList()).map(x => ({ id: x.id, duration: x.duration })) });
    }
    if (msg.type === 'items') {
      const fresh = msg.items.filter(it => !(recent.get(it.id) > Date.now() - 15 * 60000));
      fresh.forEach(it => recent.set(it.id, Date.now()));
      if (recent.size > 5000) for (const [k, t] of recent) if (t < Date.now() - 3600000) recent.delete(k);
      if (fresh.length) {
        if (batchPage && batchPage !== msg.page) await flush();
        batch.push(...fresh); batchPage = msg.page;
        if (!timer) timer = setTimeout(flush, 3000);
      }
      return reply({ ok: true });
    }
    if (msg.type === 'frames') {
      try { await api('/api/frames', { id: msg.id, frames: msg.frames, times: msg.times }); await bump('frames'); needCache.list = needCache.list.filter(x => x.id !== msg.id); } catch {}
      return reply({ ok: true });
    }
    if (msg.type === 'captcha') {
      await set({ pausedUntil: Date.now() + 6 * 3600000 });
      try { await api('/api/log', { level: 'captcha', msg: 'TikTok hiện CAPTCHA tại ' + msg.page + ' → tạm dừng quét ngầm 6 giờ (bạn tự xử lý nếu muốn).' }); } catch {}
      if (sender.tab?.id === autoTab) finishAuto();
      return reply({ ok: true });
    }
    if (msg.type === 'log') { try { await api('/api/log', { level: msg.level, msg: msg.msg }); } catch {} return reply({ ok: true }); }
    if (msg.type === 'done') { if (sender.tab?.id === autoTab && autoResolve) autoResolve(); return reply({ ok: true }); }
    if (msg.type === 'runNow') { runScan(true); return reply({ ok: true }); }
    if (msg.type === 'settings') { await set({ settings: { ...(await settings()), ...msg.settings } }); await schedule(); return reply({ ok: true }); }
    reply({});
  })();
  return true;
});

// ---- quét ngầm theo lịch ----
async function schedule() {
  const s = await settings();
  await chrome.alarms.clear('scan');
  if (s.auto) chrome.alarms.create('scan', { periodInMinutes: Math.max(10, s.everyMin), delayInMinutes: 1 });
}
chrome.runtime.onInstalled.addListener(schedule);
chrome.runtime.onStartup.addListener(schedule);
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'scan') runScan(false); });

function finishAuto() {
  if (autoResolve) autoResolve();
}
function visit(url, ms) {
  return new Promise(async resolve => {
    let to;
    autoResolve = () => { clearTimeout(to); autoResolve = null; resolve(); };
    to = setTimeout(() => autoResolve && autoResolve(), ms);
    try {
      if (autoTab !== null) await chrome.tabs.update(autoTab, { url });
      else autoTab = (await chrome.tabs.create({ url, active: false })).id;
    } catch { autoTab = (await chrome.tabs.create({ url, active: false })).id; }
  });
}
let running = false;
async function runScan(manual) {
  if (running) return;
  const s = await settings();
  const { pausedUntil = 0, rot = 0 } = await get(['pausedUntil', 'rot']);
  const h = new Date().getHours();
  if (!manual && (!s.auto || Date.now() < pausedUntil || h < s.fromHour || h >= s.toHour)) return;
  const st = (await get('stat')).stat;
  if (!manual && st?.day === today() && st.pages >= s.maxPerDay) return;
  let conf;
  try { conf = await api('/api/config'); } catch { await set({ last: { at: Date.now(), ok: false, error: 'Không kết nối được dashboard' } }); return; }
  const base = [
    ...conf.keywords.map(k => 'https://www.tiktok.com/search/video?q=' + encodeURIComponent(k)),
    ...conf.hashtags.map(t => 'https://www.tiktok.com/tag/' + encodeURIComponent(t)),
    ...conf.competitors.map(c => 'https://www.tiktok.com/@' + c)
  ];
  // Kênh của mình (video đã đăng theo kịch bản): xen vào sau mỗi 4 trang để cập nhật view thường xuyên → biết dạng nào win
  const own = (conf.own || []).map(c => 'https://www.tiktok.com/@' + encodeURIComponent(c));
  const targets = own.length ? base.flatMap((u, i) => i % 4 === 3 ? [u, own[(i >> 2) % own.length]] : [u]) : base;
  running = true;
  const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo(() => {}), 20000);   // giữ service worker sống trong lúc quét
  try {
    const url = targets[rot % targets.length];
    await set({ rot: rot + 1, lastTarget: url });
    await visit(url, 60000); await bump('pages');
    needCache.at = 0;
    for (const v of (await needList()).slice(0, s.framesPerRun)) {
      if (Date.now() < ((await get('pausedUntil')).pausedUntil || 0)) break;
      await visit(v.url, 75000); await bump('pages');
    }
  } finally {
    clearInterval(keepAlive);
    running = false;
    if (autoTab !== null) { try { await chrome.tabs.remove(autoTab); } catch {} autoTab = null; }
    await flush();
  }
}
chrome.tabs.onRemoved.addListener(id => { if (id === autoTab) { autoTab = null; if (autoResolve) autoResolve(); } });
