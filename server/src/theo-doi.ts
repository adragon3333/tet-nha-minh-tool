// Theo dõi video kênh Tết Nhà Mình đã đăng theo kịch bản → dạng video (D1–D6) nào win.
// Kho riêng: data/kenh-minh.json (không trộn với video thị trường trong videos.json).
// Dòng lệnh: npm run theo-doi [-- --bang]  (scripts/theo-doi.ts)
import path from 'node:path';
import { DATA, HttpError, cfg, median, readJSON, tagVideos, writeJSON, type Config, type VideoRec } from './lib.js';
import { UA, itemToVideo, mergeVideo, type ScannedVideo } from './tiktok.js';

export interface Kb { product_id: string; dang_id: string; ten: string; ngay_kb: string }
export interface OwnRec extends VideoRec { kb?: Kb; addedAt?: number }

const FILE = path.join(DATA, 'kenh-minh.json');
export const load = () => readJSON<Record<string, OwnRec>>(FILE, {});
const save = (db: Record<string, OwnRec>) => writeJSON(FILE, db);
const HOST = /^(www\.|vt\.|vm\.|m\.)?tiktok\.com$/;

// Link TikTok (đầy đủ hoặc rút gọn vt./vm.) → { id, url }
export async function resolve(link: unknown) {
  let u: URL;
  try { u = new URL(String(link || '').trim()); } catch { throw new HttpError('Link không hợp lệ'); }
  if (!HOST.test(u.hostname)) throw new HttpError('Chỉ nhận link tiktok.com');
  let id = u.pathname.match(/\/video\/(\d{10,25})/)?.[1];
  if (!id) {
    const r = await fetch(u.href, { redirect: 'follow', headers: { 'User-Agent': UA } });
    const fin = new URL(r.url);
    if (!HOST.test(fin.hostname)) throw new HttpError('Link rút gọn không dẫn về tiktok.com');
    id = fin.pathname.match(/\/video\/(\d{10,25})/)?.[1];
    u = fin;
  }
  if (!id) throw new HttpError('Không thấy mã video trong link');
  return { id, url: `https://www.tiktok.com${u.pathname.split('?')[0]}` };
}

export async function fetchItem(url: string): Promise<ScannedVideo> {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const m = (await r.text()).match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  const it = m && JSON.parse(m[1]).__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct;
  if (!it) throw new Error('TikTok chưa cho đọc trực tiếp — đã lưu link, extension Chrome sẽ cập nhật view khi quét kênh của bạn');
  return itemToVideo(it);
}

export interface PostedBody { url?: string; product_id?: string; dang_id?: string; ten?: string; ngay_kb?: string }

// Ghi 1 video đã đăng theo kịch bản. Lấy số liệu ngay nếu được; không được thì vẫn lưu để quét lại sau.
export async function addPosted({ url, product_id, dang_id, ten, ngay_kb }: PostedBody) {
  if (!/^\d{10,25}$/.test(String(product_id || ''))) throw new HttpError('Thiếu sản phẩm');
  if (!/^D\d$/.test(String(dang_id || ''))) throw new HttpError('Thiếu dạng video (D1–D6)');
  const { id, url: clean } = await resolve(url);
  const handle = clean.match(/\/@([^/]+)\/video\//)?.[1] || '';
  const meta = { kb: { product_id: String(product_id), dang_id: String(dang_id), ten: String(ten || '').slice(0, 200), ngay_kb: String(ngay_kb || '').slice(0, 10) }, addedAt: Date.now() };
  let warn = '';
  let v: ScannedVideo | null = null;
  try { v = await fetchItem(clean); } catch (e) { warn = (e as Error).message; }
  const db = load();
  if (v) await mergeVideo(db, v, 'kenh-minh', cfg());
  db[id] = { id, url: clean, author: handle || (undefined as unknown as string), createTime: Number(BigInt(id) >> 32n), views: 0, likes: 0, comments: 0, shares: 0, saves: 0, ...(db[id] as OwnRec | undefined), ...meta };
  save(db);
  return { id, scraped: !!v, warn };
}

// Kênh TikTok của mình (lấy từ link video đã ghi) — extension quét các kênh này để cập nhật view
export const ownHandles = () => [...new Set(Object.values(load()).map(v => String(v.author || '').toLowerCase()).filter(a => a && a !== 'kenh-minh'))];

export function removePosted(id: string) {
  const db = load();
  if (!db[id]) throw new HttpError('Không có video này', 404);
  delete db[id]; save(db);
  return { id, removed: true };
}

// Extension gửi itemStruct về: nếu là video kênh mình thì cập nhật kho riêng. Trả true nếu đã nhận.
export async function absorb(v: ScannedVideo, config: Config) {
  const db = load();
  if (!db[v.id]) return false;
  const meta = { kb: db[v.id].kb, addedAt: db[v.id].addedAt, url: db[v.id].url };
  await mergeVideo(db, v, 'kenh-minh', config);
  Object.assign(db[v.id], meta);
  save(db);
  return true;
}

// Gắn tag THẮNG/THUA cho video kênh mình (cùng luật 48h + ngưỡng như video thị trường) và gom theo dạng.
export function summary(config = cfg()) {
  const vids = tagVideos(Object.values(load()).map(v => ({ ...v, author: v.author || 'kenh-minh' })), config);
  for (const v of vids) if (!(v.snapshots || []).length) v.tag = 'CHƯA QUÉT';   // chưa đọc được số liệu → không chấm thắng/thua
  const ds = config.dang_kich_ban?.ds || [];
  const bang = ds.map(d => {
    const vs = vids.filter(v => v.kb?.dang_id === d.id);
    const c = (t: string) => vs.filter(v => v.tag === t).length;
    const xong = c('THẮNG') + c('THUA');
    return { id: d.id, ten: d.ten, dang: vs.length, thang: c('THẮNG'), no: c('ĐANG NỔ'), cho: c('CHỜ 48H'), thua: c('THUA'),
      tile: xong ? Math.round((c('THẮNG') / xong) * 100) : null, viewTV: Math.round(median(vs.map(v => v.views))) };
  });
  const videos = vids.map(({ snapshots, ...v }) => ({ ...v, growth: (snapshots || []).map(s => [s.at, s.views]) }));
  return { bang, videos };
}

// Quét lại số liệu video đã đăng dưới 7 ngày (bỏ qua video vừa quét trong 3 giờ)
export async function refresh() {
  const db = load();
  const week = Date.now() / 1000 - 7 * 86400, fresh = Date.now() - 3 * 3600e3;
  const ids = Object.keys(db).filter(id => db[id].createTime > week && !(((db[id].snapshots || []).slice(-1)[0]?.at ?? 0) > fresh));
  console.log(`Quét lại ${ids.length}/${Object.keys(db).length} video kênh mình...`);
  let ok = 0;
  for (const id of ids) {
    try {
      const v = await fetchItem(db[id].url);
      const meta = { kb: db[id].kb, addedAt: db[id].addedAt, url: db[id].url };
      await mergeVideo(db, v, 'kenh-minh', cfg());
      Object.assign(db[id], meta); ok++;
    } catch (e) { console.log(`  ${id}: ${(e as Error).message}`); }
    await new Promise(r => setTimeout(r, 1200));
  }
  save(db);
  console.log(`Xong: ${ok} cập nhật.`);
}

export function printTable() {
  const { bang } = summary();
  console.log('Dạng                              Đăng Thắng Nổ Chờ Thua  Tỉ lệ  View TV');
  for (const r of bang) console.log(`${(r.id + ' ' + r.ten).padEnd(34)}${String(r.dang).padStart(4)}${String(r.thang).padStart(6)}${String(r.no).padStart(3)}${String(r.cho).padStart(4)}${String(r.thua).padStart(5)}  ${(r.tile == null ? '—' : r.tile + '%').padStart(5)}  ${r.viewTV}`);
}
