// Máy chủ dashboard + cổng nhận dữ liệu từ extension Chrome.
// Chạy: node serve.js  →  http://localhost:4527   (chỉ nghe trên máy này)
//   GET  /api/status        trạng thái nhận dữ liệu (dashboard hiển thị)
//   GET  /api/config        từ khoá / hashtag / kênh để extension quét ngầm
//   GET  /api/need-frames   video THẮNG / ĐANG NỔ chưa có khung hình
//   POST /api/ingest        { page, source, items:[itemStruct] }
//   POST /api/frames        { id, times:[s], frames:[dataURL jpeg] }
//   POST /api/log           { level, msg }  (vd: gặp CAPTCHA → extension tự dừng)
//   GET  /api/da-dang       video kênh mình đã đăng theo kịch bản + bảng dạng nào win
//   POST /api/da-dang       { url, product_id, dang_id, ten, ngay_kb } → ghi video đã đăng, dựng lại dashboard
//   POST /api/da-dang/xoa   { id } → bỏ video ghi nhầm
//   GET  /api/xuong         Xưởng video: sản phẩm đang làm + trạng thái 6 video × 2 shot
//   POST /api/xuong/them    { product_id, day }   ·  POST /api/xuong/bo { product_id }
//   POST /api/xuong/shot    { product_id, dang_id, shot, patch:{status,task,progress,error,prompt} }
//   POST /api/xuong/clip?pid=&d=&s=   body = file video của shot → đủ 2 shot thì tự ghép (ffmpeg)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { DATA, cfg, readJSON, writeJSON, today, tagVideos, norm } = require('./lib');
const { IMG, itemToVideo, fetchTranscript, mergeVideo } = require('./tiktok');
const theoDoi = require('./theo-doi');
const xuong = require('./xuong');
const { buildPayload } = require('./payload');
const { execFile } = require('child_process');
// Dựng lại dashboard/index.html sau khi ghi video đã đăng
const rebuild = () => new Promise(r => execFile(process.execPath, [path.join(__dirname, 'build.js')], { cwd: __dirname }, e => { if (e) log('error', 'build: ' + e.message); r(); }));

const root = path.join(__dirname, 'dashboard');
const port = cfg().dashboard.cong || 4527;
const DBF = path.join(DATA, 'videos.json');
const STF = path.join(DATA, 'extension-status.json');
const LOGF = path.join(DATA, 'extension-log.txt');
const types = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.mp4': 'video/mp4' };

const status = readJSON(STF, { lastIngest: 0, day: today(), today: 0, total: 0, lastSource: '', captchaAt: 0 });
const log = (level, msg) => fs.appendFileSync(LOGF, `${new Date().toISOString()} [${level}] ${msg}\n`);

// Hàng đợi tuần tự để không ghi đè kho khi nhiều yêu cầu tới cùng lúc
let chain = Promise.resolve();
const serial = fn => (chain = chain.then(fn, fn));

const TET = ['tết', 'tet', 'lì xì', 'li xi', 'lixi', 'xuân', 'đinh mùi', 'năm mới', '2027', 'giỏ quà', 'hộp quà', 'quà biếu', 'mứt', 'câu đối', 'đào', 'mai', 'áo dài', 'đèn lồng', 'sắm'];
const isTet = t => { const s = norm(t); return TET.some(k => s.includes(k)); };

function sourceOf(page) {
  try {
    const u = new URL(page);
    if (u.pathname.startsWith('/search')) return u.searchParams.get('q') || 'search';
    const tag = u.pathname.match(/^\/tag\/([^/]+)/); if (tag) return '#' + decodeURIComponent(tag[1]);
    const prof = u.pathname.match(/^\/@([^/]+)\/?$/); if (prof) return '@' + prof[1];
    if (/\/video\//.test(u.pathname)) return 'xem-video';
    return 'foryou';
  } catch { return 'extension'; }
}

async function ingest(body) {
  const config = cfg();
  const db = readJSON(DBF, {});
  const src = body.source || sourceOf(body.page || '');
  const broad = !/^(#|@)/.test(src) && (src === 'foryou' || src === 'xem-video');   // trang lướt chung: chỉ giữ video chủ đề Tết
  const maxAge = (config.nguon.bo_qua_cu_hon_ngay || 45) * 86400;
  const competitors = new Set((config.nguon.kenh_doi_thu || []).map(x => x.toLowerCase()));
  let added = 0, updated = 0, skipped = 0;
  const ownSet = new Set(theoDoi.ownHandles());
  for (const it of body.items || []) {
    if (!it?.id || !it.author) { skipped++; continue; }
    const v = itemToVideo(it);
    if (await theoDoi.absorb(v, config)) { updated++; continue; }   // video kênh mình → kho riêng
    if (ownSet.has(String(v.author).toLowerCase())) { skipped++; continue; }   // video khác của kênh mình: không trộn vào thị trường
    const isRef = competitors.has(String(v.author).toLowerCase());
    if (!db[v.id] && !isRef && Date.now() / 1000 - v.createTime > maxAge) { skipped++; continue; }
    if (!db[v.id] && broad && !isTet(v.desc + ' ' + v.products.map(p => p.title).join(' '))) { skipped++; continue; }
    const old = db[v.id];
    if (old && (old.snapshots || []).slice(-1)[0]?.at > Date.now() - 20 * 60000) { skipped++; continue; }   // vừa cập nhật
    // Lời thoại: lấy cho video có khả năng thắng (≥ 10K view) nếu chưa có
    let transcript;
    if ((!old || old.transcript === undefined || old.transcript === '') && v.views >= (config.luat_thang_thua.view_thang_toi_thieu || 10000) && v.captionUrl)
      transcript = await fetchTranscript(v.captionUrl);
    await mergeVideo(db, v, isRef ? '@' + v.author : src, config, { transcript });
    old ? updated++ : added++;
  }
  writeJSON(DBF, db);
  if (status.day !== today()) { status.day = today(); status.today = 0; }
  status.lastIngest = Date.now(); status.today += added; status.total += added; status.lastSource = src;
  writeJSON(STF, status);
  log('ingest', `${src}: +${added} mới, ${updated} cập nhật, ${skipped} bỏ qua`);
  return { added, updated, skipped, source: src };
}

function needFrames() {
  const config = cfg();
  const vs = tagVideos(Object.values(readJSON(DBF, {})), config);
  return vs.filter(v => (v.tag === 'THẮNG' || v.tag === 'ĐANG NỔ') && !v.frames && !v.isPhoto)
    .sort((a, b) => b.views - a.views).slice(0, 40).map(v => ({ id: v.id, url: v.url, duration: v.duration }));
}

function saveFrames(body) {
  const id = String(body.id || '');
  if (!/^\d{10,25}$/.test(id) || !Array.isArray(body.frames) || !body.frames.length) throw new Error('dữ liệu khung hình không hợp lệ');
  const dir = path.join(IMG, 'f', id);
  fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  for (const f of body.frames.slice(0, 16)) {
    const m = String(f).match(/^data:image\/jpeg;base64,(.+)$/);
    if (!m) continue;
    fs.writeFileSync(path.join(dir, n + '.jpg'), Buffer.from(m[1], 'base64'));
    n++;
  }
  const db = readJSON(DBF, {});
  if (db[id]) { db[id].frames = n; db[id].frameTimes = (body.times || []).slice(0, n); writeJSON(DBF, db); }
  log('frames', `${id}: ${n} khung hình`);
  return { id, frames: n };
}

function readBody(req, limit = 25e6) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('quá lớn')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

// Chỉ nhận yêu cầu ghi từ extension (chrome-extension://) hoặc chính dashboard
const allowed = origin => !origin || origin.startsWith('chrome-extension://') || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  const json = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
      ...(origin && allowed(origin) ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'GET,POST' } : {}) });
    res.end(JSON.stringify(obj));
  };
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.startsWith('/api/')) {
    if (!allowed(origin)) return json(403, { error: 'origin' });
    if (req.method === 'OPTIONS') return json(204, {});
    try {
      if (p === '/api/status' && req.method === 'GET') return json(200, status);
      if (p === '/api/data' && req.method === 'GET') return json(200, buildPayload());   // app React (web/)
      if (p === '/api/config' && req.method === 'GET') {
        const c = cfg();
        return json(200, { keywords: c.nguon.tu_khoa_tim_kiem, hashtags: c.nguon.hashtag, competitors: c.nguon.kenh_doi_thu, own: theoDoi.ownHandles(), extension: c.extension || {} });
      }
      if (p === '/api/need-frames' && req.method === 'GET') return json(200, needFrames());
      if (p === '/api/ingest' && req.method === 'POST') { const b = await readBody(req); return json(200, await serial(() => ingest(b))); }
      if (p === '/api/frames' && req.method === 'POST') { const b = await readBody(req); return json(200, await serial(() => saveFrames(b))); }
      if (p === '/api/da-dang' && req.method === 'GET') return json(200, theoDoi.summary());
      if (p === '/api/da-dang' && req.method === 'POST') { const b = await readBody(req, 1e5); const r = await serial(() => theoDoi.addPosted(b)); await rebuild(); log('da-dang', `${r.id} ${b.product_id} ${b.dang_id}`); return json(200, r); }
      if (p === '/api/da-dang/xoa' && req.method === 'POST') { const b = await readBody(req, 1e4); const r = await serial(() => theoDoi.removePosted(String(b.id || ''))); await rebuild(); return json(200, r); }
      if (p === '/api/xuong' && req.method === 'GET') return json(200, xuong.load());
      if (p === '/api/xuong/them' && req.method === 'POST') return json(200, xuong.them(await readBody(req, 1e4)));
      if (p === '/api/xuong/bo' && req.method === 'POST') return json(200, xuong.bo(await readBody(req, 1e4)));
      if (p === '/api/xuong/shot' && req.method === 'POST') return json(200, xuong.shot(await readBody(req, 1e5)));
      if (p === '/api/xuong/clip' && req.method === 'POST') {
        const q = new URL(req.url, 'http://x').searchParams;
        await xuong.clip(req, q);
        log('xuong', `clip ${q.get('pid')} ${q.get('d')} shot ${q.get('s')}`);
        return json(200, await xuong.ghep(q.get('pid'), q.get('d')));
      }
      if (p === '/api/log' && req.method === 'POST') {
        const b = await readBody(req, 1e5);
        log(String(b.level || 'info').slice(0, 20), String(b.msg || '').slice(0, 500));
        if (b.level === 'captcha') { status.captchaAt = Date.now(); writeJSON(STF, status); }
        return json(200, { ok: true });
      }
      return json(404, { error: 'not found' });
    } catch (e) { log('error', e.message); return json(500, { error: e.message }); }
  }
  // Trang của dashboard (/chien-tich, /video/<id>/xao-lai, …) không có đuôi file → trả index.html, trình duyệt tự mở đúng trang
  if (p === '/' || !path.extname(p)) p = '/index.html';
  const file = path.normalize(path.join(root, p));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (path.extname(file) === '.mp4') {   // video Xưởng: hỗ trợ tua (Range)
    return fs.stat(file, (err, st) => {
      if (err) { res.writeHead(404); return res.end('not found'); }
      const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      const start = m && m[1] ? Number(m[1]) : 0, end = m && m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
      if (m && (start > end || start >= st.size)) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(m ? 206 : 200, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Cache-Control': 'no-store',
        ...(m ? { 'Content-Range': `bytes ${start}-${end}/${st.size}` } : {}) });
      fs.createReadStream(file, { start, end }).pipe(res);
    });
  }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  });
}).listen(port, '127.0.0.1', () => {
  console.log(`Dashboard: http://localhost:${port}`);
  require('./xuong-muse').start();
});
