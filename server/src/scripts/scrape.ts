// Lấy số liệu + sản phẩm trong giỏ của từng video TikTok (không cần đăng nhập).
// Dùng: npm run scrape [-- file-link]   (mặc định mọi file data/inbox/<hôm-nay>*.txt)
//       npm run scrape -- --thang       (chỉ quét lại video THẮNG/ĐANG NỔ chưa có lời thoại)
// Mỗi dòng: <link video>[TAB<nguồn>]. Video trong kho dưới 7 ngày tuổi được quét lại để cập nhật view.
// Dữ liệu từ extension Chrome đi thẳng vào kho qua máy chủ (/api/ingest), không cần chạy file này.
import fs from 'node:fs';
import path from 'node:path';
import { DATA, cfg, readJSON, tagVideos, today, writeJSON, type VideoRec } from '../lib.js';
import { UA, fetchTranscript, itemToVideo, mergeVideo, type ScannedVideo } from '../tiktok.js';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function scrapeOne(url: string): Promise<ScannedVideo> {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const html = await r.text();
  const m = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('không thấy dữ liệu trang');
  const it = JSON.parse(m[1]).__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct;
  if (!it) throw new Error('video bị ẩn/xoá hoặc bị chặn');
  const v = itemToVideo(it);
  v.transcript = await fetchTranscript(v.captionUrl);
  return v;
}

const config = cfg();
const fileArg = process.argv.slice(2).find(a => !a.startsWith('--'));
const DBF = path.join(DATA, 'videos.json');
let db = readJSON<Record<string, VideoRec>>(DBF, {});
const sources: Record<string, { url: string; src: string }> = {};
// Mã video TikTok chứa thời điểm đăng (32 bit đầu) → bỏ video cũ trước khi tải, trừ kênh tham khảo.
const maxAgeDays = config.nguon.bo_qua_cu_hon_ngay || 45;
const idTime = (id: string) => Number(BigInt(id) >> 32n);
let skippedOld = 0;
const inboxDir = path.join(DATA, 'inbox');
const inboxFiles = fileArg ? [fileArg]
  : fs.existsSync(inboxDir) ? fs.readdirSync(inboxDir).filter(f => f.startsWith(today())).map(f => path.join(inboxDir, f)) : [];
for (const file of inboxFiles) {
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    let [u, src] = line.trim().split(/\t|\|/);
    if (u && u.startsWith('@')) u = 'https://www.tiktok.com/' + u;   // dạng rút gọn @kênh/video/id
    const id = (u || '').match(/\/video\/(\d+)/)?.[1];
    if (!id) continue;
    const isRef = (src || '').startsWith('@');
    if (!isRef && !db[id] && Date.now() / 1000 - idTime(id) > maxAgeDays * 86400) { skippedOld++; continue; }
    if (sources[id]) { if (src && !sources[id].src.includes(src)) sources[id].src += ',' + src; }
    else sources[id] = { url: u.split('?')[0], src: src || '' };
  }
}
if (skippedOld) console.log(`Bỏ ${skippedOld} video cũ hơn ${maxAgeDays} ngày.`);
const weekAgo = Date.now() / 1000 - 7 * 86400;
for (const v of Object.values(db)) if (v.createTime > weekAgo && !sources[v.id]) sources[v.id] = { url: v.url, src: v.sources?.[0] || '' };
// Bỏ qua video vừa quét trong 3 giờ (kể cả do extension gửi về)
const fresh = Date.now() - 3 * 3600 * 1000;
let ids = Object.keys(sources).filter(id => !(((db[id]?.snapshots || []).slice(-1)[0]?.at ?? 0) > fresh));
if (process.argv.includes('--thang')) {
  const tagged = tagVideos(Object.values(db).map(v => ({ ...v })), config);
  ids = tagged.filter(v => (v.tag === 'THẮNG' || v.tag === 'ĐANG NỔ') && v.transcript === undefined).map(v => v.id);
  for (const id of ids) sources[id] = { url: db[id].url, src: '' };
}
console.log(`Quét ${ids.length} video (bỏ qua ${Object.keys(sources).length - ids.length} video vừa quét)...`);
let ok = 0, fail = 0;
const retryOne = async (url: string) => {
  let last: unknown;
  for (const wait of [0, 5000, 15000, 30000]) {
    if (wait) await sleep(wait);
    try { return await scrapeOne(url); } catch (e) { last = e; }
  }
  throw last;
};
// Đọc lại kho trước mỗi lần ghi để không đè dữ liệu extension vừa gửi
const touched = new Set<string>();
const save = () => { const cur = readJSON<Record<string, VideoRec>>(DBF, {}); for (const id of touched) cur[id] = db[id]; writeJSON(DBF, cur); db = { ...cur }; };
for (const id of ids) {
  const { url, src } = sources[id];
  try {
    const { transcript, ...rest } = await retryOne(url);
    await mergeVideo(db, rest as ScannedVideo, src, config, { transcript });
    touched.add(id);
    ok++;
    process.stdout.write('.');
    if (ok % 20 === 0) save();
  } catch (e) {
    fail++;
    console.log(`\n  lỗi ${url}: ${(e as Error).message}`);
  }
  await sleep(1200);
}
save();
console.log(`\nXong: ${ok} ok, ${fail} lỗi. Kho có ${Object.keys(db).length} video.`);
