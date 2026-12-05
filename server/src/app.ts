// Máy chủ chính (Fastify): API cho app React + extension Chrome, phục vụ app React đã build (web/dist) và ảnh/video.
//   GET  /api/data          toàn bộ dữ liệu dashboard (payload.ts)
//   GET  /api/status        trạng thái nhận dữ liệu từ extension
//   GET  /api/config        từ khoá / hashtag / kênh để extension quét ngầm
//   GET  /api/need-frames   video THẮNG / ĐANG NỔ chưa có khung hình
//   POST /api/ingest        { page, source, items:[itemStruct] }
//   POST /api/frames        { id, times:[s], frames:[dataURL jpeg] }
//   POST /api/log           { level, msg }  (vd: gặp CAPTCHA → extension tự dừng)
//   GET  /api/da-dang       video kênh mình đã đăng + bảng dạng nào win
//   POST /api/da-dang       { url, product_id, dang_id, ten, ngay_kb }
//   POST /api/da-dang/xoa   { id }
//   GET  /api/xuong         Xưởng video: sản phẩm + trạng thái 6 video × 2 shot
//   POST /api/xuong/them    { product_id, day }  ·  POST /api/xuong/bo { product_id }
//   POST /api/xuong/shot    { product_id, dang_id, shot, patch }
//   POST /api/xuong/clip?pid=&d=&s=   body = file video của shot → đủ 2 shot thì tự ghép (ffmpeg)
import fs from 'node:fs';
import path from 'node:path';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyError } from 'fastify';
import { DATA, IMG, ROOT, VID, cfg, norm, readJSON, tagVideos, today, writeJSON, type VideoRec } from './lib.js';
import { buildDashboard } from './dashboard-cu.js';
import { buildPayload } from './payload.js';
import * as theoDoi from './theo-doi.js';
import { fetchTranscript, itemToVideo, mergeVideo } from './tiktok.js';
import * as xuong from './xuong.js';
import * as yeuCau from './yeu-cau.js';

const DBF = path.join(DATA, 'videos.json');
const STF = path.join(DATA, 'extension-status.json');
const LOGF = path.join(DATA, 'extension-log.txt');
const WEB = path.join(ROOT, 'web', 'dist');

const status = readJSON(STF, { lastIngest: 0, day: today(), today: 0, total: 0, lastSource: '', captchaAt: 0 });
const log = (level: string, msg: string) => fs.appendFileSync(LOGF, `${new Date().toISOString()} [${level}] ${msg}\n`);

// Hàng đợi tuần tự để không ghi đè kho khi nhiều yêu cầu tới cùng lúc
let chain: Promise<unknown> = Promise.resolve();
const serial = <T>(fn: () => T | Promise<T>): Promise<T> => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };

// Dựng lại dashboard cũ (dashboard/index.html) sau khi ghi video đã đăng — giữ bản cũ còn dùng được
const rebuild = async () => { try { buildDashboard(); } catch (e) { log('error', 'build: ' + (e as Error).message); } };

const TET = ['tết', 'tet', 'lì xì', 'li xi', 'lixi', 'xuân', 'đinh mùi', 'năm mới', '2027', 'giỏ quà', 'hộp quà', 'quà biếu', 'mứt', 'câu đối', 'đào', 'mai', 'áo dài', 'đèn lồng', 'sắm'];
const isTet = (t: string) => { const s = norm(t); return TET.some(k => s.includes(k)); };

function sourceOf(page: string) {
  try {
    const u = new URL(page);
    if (u.pathname.startsWith('/search')) return u.searchParams.get('q') || 'search';
    const tag = u.pathname.match(/^\/tag\/([^/]+)/); if (tag) return '#' + decodeURIComponent(tag[1]);
    const prof = u.pathname.match(/^\/@([^/]+)\/?$/); if (prof) return '@' + prof[1];
    if (/\/video\//.test(u.pathname)) return 'xem-video';
    return 'foryou';
  } catch { return 'extension'; }
}

interface IngestBody { page?: string; source?: string; items?: { id?: string; author?: unknown }[] }

async function ingest(body: IngestBody) {
  const config = cfg();
  const db = readJSON<Record<string, VideoRec>>(DBF, {});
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
    if (old && ((old.snapshots || []).slice(-1)[0]?.at ?? 0) > Date.now() - 20 * 60000) { skipped++; continue; }   // vừa cập nhật
    // Lời thoại: lấy cho video có khả năng thắng (≥ 10K view) nếu chưa có
    let transcript: string | undefined;
    if ((!old || old.transcript === undefined || old.transcript === '') && v.views >= (config.luat_thang_thua.view_thang_toi_thieu || 10000) && v.captionUrl)
      transcript = await fetchTranscript(v.captionUrl);
    await mergeVideo(db, v, isRef ? '@' + v.author : src, config, { transcript });
    if (old) updated++; else added++;
  }
  writeJSON(DBF, db);
  if (status.day !== today()) { status.day = today(); status.today = 0; }
  status.lastIngest = Date.now(); status.today += added; status.total += added; status.lastSource = src;
  writeJSON(STF, status);
  log('ingest', `${src}: +${added} mới, ${updated} cập nhật, ${skipped} bỏ qua`);
  return { added, updated, skipped, source: src };
}

// Khung hình dày (2 ảnh/giây) để dựng lại phân cảnh. Bản cũ chỉ có 8 khung → chụp lại.
const DU_KHUNG = 16;
// Video đang "Làm lại y trang" (data/lam-lai/<id>.json) đứng đầu danh sách, rồi tới video THẮNG / ĐANG NỔ nhiều view
function needFrames() {
  const lDir = path.join(DATA, 'lam-lai');
  const lamLai = new Set(fs.existsSync(lDir) ? fs.readdirSync(lDir).filter(f => f.endsWith('.json')).map(f => f.replace('.json', '')) : []);
  for (const y of yeuCau.dangCho()) lamLai.add(y.video_id);   // video mẫu người dùng vừa chọn để tạo prompt
  const vs = tagVideos(Object.values(readJSON<Record<string, VideoRec>>(DBF, {})), cfg());
  return vs.filter(v => (lamLai.has(v.id) || v.tag === 'THẮNG' || v.tag === 'ĐANG NỔ') && (v.frames || 0) < DU_KHUNG && !v.isPhoto)
    .sort((a, b) => Number(lamLai.has(b.id)) - Number(lamLai.has(a.id)) || b.views - a.views)
    .slice(0, 40).map(v => ({ id: v.id, url: v.url, duration: v.duration }));
}

function saveFrames(body: { id?: string; times?: number[]; frames?: string[] }) {
  const id = String(body.id || '');
  if (!/^\d{10,25}$/.test(id) || !Array.isArray(body.frames) || !body.frames.length) throw new Error('dữ liệu khung hình không hợp lệ');
  const dir = path.join(IMG, 'f', id);
  fs.rmSync(dir, { recursive: true, force: true });   // bộ khung mới thay hẳn bộ cũ (không lẫn ảnh thừa)
  fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  for (const f of body.frames.slice(0, 80)) {
    const m = String(f).match(/^data:image\/jpeg;base64,(.+)$/);
    if (!m) continue;
    fs.writeFileSync(path.join(dir, n + '.jpg'), Buffer.from(m[1], 'base64'));
    n++;
  }
  const db = readJSON<Record<string, VideoRec>>(DBF, {});
  if (db[id]) { db[id].frames = n; db[id].frameTimes = (body.times || []).slice(0, n); writeJSON(DBF, db); }
  log('frames', `${id}: ${n} khung hình`);
  return { id, frames: n };
}

// Chỉ nhận yêu cầu từ extension (chrome-extension://) hoặc chính dashboard / app React trên máy
const allowed = (origin: string) => !origin || origin.startsWith('chrome-extension://') || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

export async function buildApp() {
  const app = Fastify({ bodyLimit: 25e6 });
  // Lỗi luôn trả { error } như máy chủ cũ (khai báo trước các route để route nào cũng dùng)
  app.setErrorHandler((err: FastifyError, req, reply) => {
    const code = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
    if (code === 500) log('error', `${req.method} ${req.url}: ${err.message}`);
    return reply.code(code).send({ error: err.message });
  });

  app.addHook('onRequest', async (req, reply) => {
    if (!req.url.startsWith('/api/')) return;
    const origin = req.headers.origin || '';
    if (!allowed(origin)) return reply.code(403).send({ error: 'origin' });
    reply.header('Cache-Control', 'no-store');
    if (origin) reply.header('Access-Control-Allow-Origin', origin).header('Access-Control-Allow-Headers', 'content-type').header('Access-Control-Allow-Methods', 'GET,POST');
    if (req.method === 'OPTIONS') return reply.code(204).send();
  });

  // ---------- đọc ----------
  app.get('/api/status', async () => status);
  app.get('/api/data', async () => buildPayload());
  app.get('/api/config', async () => {
    const c = cfg();
    return { keywords: c.nguon.tu_khoa_tim_kiem, hashtags: c.nguon.hashtag, competitors: c.nguon.kenh_doi_thu, own: theoDoi.ownHandles(), extension: c.extension || {} };
  });
  app.get('/api/need-frames', async () => needFrames());
  app.get('/api/da-dang', async () => theoDoi.summary());
  app.get('/api/xuong', async () => xuong.load());

  // ---------- extension ----------
  app.post<{ Body: IngestBody }>('/api/ingest', async req => serial(() => ingest(req.body || {})));
  app.post<{ Body: Parameters<typeof saveFrames>[0] }>('/api/frames', async req => serial(() => saveFrames(req.body || {})));
  app.post<{ Body: { level?: string; msg?: string } }>('/api/log', { bodyLimit: 1e5 }, async req => {
    const b = req.body || {};
    log(String(b.level || 'info').slice(0, 20), String(b.msg || '').slice(0, 500));
    if (b.level === 'captcha') { status.captchaAt = Date.now(); writeJSON(STF, status); }
    return { ok: true };
  });

  // ---------- video kênh mình đã đăng ----------
  app.post<{ Body: theoDoi.PostedBody }>('/api/da-dang', { bodyLimit: 1e5 }, async req => {
    const b = req.body || {};
    const r = await serial(() => theoDoi.addPosted(b));
    await rebuild();
    log('da-dang', `${r.id} ${b.product_id} ${b.dang_id}`);
    return r;
  });
  app.post<{ Body: { id?: string } }>('/api/da-dang/xoa', { bodyLimit: 1e4 }, async req => {
    const r = await serial(() => theoDoi.removePosted(String(req.body?.id || '')));
    await rebuild();
    return r;
  });

  // ---------- yêu cầu tạo prompt giống video mẫu (Claude xử lý theo lượt) ----------
  app.post<{ Body: { product_id?: string; video_id?: string; ghi_chu?: string } }>('/api/yeu-cau', { bodyLimit: 1e4 }, async req => {
    const y = await serial(() => yeuCau.them(req.body || {}));
    log('yeu-cau', `${y.id} ${y.product_id} ← ${y.video_id}`);
    return y;
  });
  app.post<{ Body: { id?: string } }>('/api/yeu-cau/huy', { bodyLimit: 1e4 }, async req => serial(() => yeuCau.huy(req.body || {})));

  // ---------- Xưởng ----------
  app.post<{ Body: Parameters<typeof xuong.them>[0] }>('/api/xuong/them', { bodyLimit: 1e4 }, async req => xuong.them(req.body || {}));
  app.post<{ Body: { product_id?: string } }>('/api/xuong/bo', { bodyLimit: 1e4 }, async req => xuong.bo(req.body || {}));
  app.post<{ Body: xuong.ShotBody }>('/api/xuong/shot', { bodyLimit: 1e5 }, async req => xuong.shot(req.body || {}));
  // File shot gửi thẳng dạng bytes (mp4 / mov / webm, có thể không có content-type) → nhận nguyên Buffer
  await app.register(async clip => {
    clip.removeAllContentTypeParsers();
    clip.addContentTypeParser('*', { parseAs: 'buffer', bodyLimit: xuong.MAX_CLIP }, (_req, body, done) => done(null, body));
    type Q = { Querystring: { pid?: string; d?: string; s?: string }; Body: Buffer };
    clip.post<Q>('/api/xuong/clip', {
      bodyLimit: xuong.MAX_CLIP,
      preParsing: async req => { xuong.clipCheck(req.query.pid, req.query.d, Number(req.query.s)); },   // kiểm tra trước khi nhận file lớn
    }, async req => {
      const { pid, d } = req.query as { pid: string; d: string };
      const s = Number(req.query.s) as 1 | 2;
      if (!Buffer.isBuffer(req.body) || !req.body.length) throw Object.assign(new Error('Thiếu file video'), { statusCode: 400 });
      xuong.clipSave(pid, d, s, req.body);
      log('xuong', `clip ${pid} ${d} shot ${s}`);
      return xuong.ghep(pid, d);
    });
  });

  // ---------- app React + ảnh / video ----------
  if (fs.existsSync(WEB)) await app.register(fastifyStatic, { root: WEB, wildcard: false, index: false, setHeaders: (res, file) => {
    res.setHeader('Cache-Control', file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-store');   // assets có mã băm trong tên
  } });
  await app.register(fastifyStatic, { root: IMG, prefix: '/img/', decorateReply: false });
  await app.register(fastifyStatic, { root: VID, prefix: '/vid/', decorateReply: false, cacheControl: false, setHeaders: res => res.setHeader('Cache-Control', 'no-store') });   // video Xưởng: hỗ trợ tua (Range)

  // Trang của app (/chien-tich, /video/<id>/xao-lai, …) không có đuôi file → trả index.html, React Router tự mở đúng trang
  app.setNotFoundHandler((req, reply) => {
    const p = req.url.split('?')[0];
    if (p.startsWith('/api/')) return reply.code(404).send({ error: 'not found' });
    if (req.method !== 'GET' || path.extname(p)) return reply.code(404).type('text/plain; charset=utf-8').send('not found');
    if (!fs.existsSync(WEB)) return reply.code(503).type('text/plain; charset=utf-8').send('Chưa build app React: chạy `cd web; npm run build` (hoặc dùng `npm run dev` ở web/ khi đang sửa).');
    return reply.header('Cache-Control', 'no-store').sendFile('index.html', WEB);
  });

  return app;
}
