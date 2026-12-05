// Yêu cầu tạo prompt "giống video mẫu" cho 1 sản phẩm (người dùng bấm ở trang chi tiết sản phẩm).
// Claude xử lý theo lượt (tác vụ 6h sáng hoặc khi người dùng nhắn): đọc `npm run yeu-cau`, ghi kết quả vào
//   data/prompt-sp/<product_id>__<video_id>.json   (ghi kèm yeu_cau_id để đánh dấu đã xong)
// Hàng chờ: data/yeu-cau-prompt.json (giữ cả lịch sử, trạng thái suy ra từ file kết quả).
import fs from 'node:fs';
import path from 'node:path';
import { DATA, HttpError, readJSON, writeJSON, type VideoRec } from './lib.js';

export interface YeuCau { id: string; product_id: string; video_id: string; ghi_chu?: string; at: number; huy?: boolean }

/** Kết quả Claude viết — mỗi shot: ảnh khung đầu (bố cục theo video mẫu + sản phẩm thật) rồi prompt chuyển động */
export interface PromptShot {
  giay: string; ten: string;
  /** số thứ tự khung hình của video mẫu (dashboard/img/f/<video_id>/<n>.jpg) mà shot này bám theo */
  mau?: number[];
  /** prompt tạo ẢNH khung đầu (tiếng Anh) — đính kèm ảnh sản phẩm thật khi ref = true */
  khung_dau: string;
  /** prompt CHUYỂN ĐỘNG cho image-to-video (tiếng Anh): 1 động tác, có mốc giây */
  chuyen_dong: string;
  /** tư thế cuối (nếu công cụ có khung cuối) */
  khung_cuoi?: string;
  ref: boolean; loi?: string; chu?: string; ghi_chu?: string;
}
export interface PromptSp {
  product_id: string; video_id: string; yeu_cau_id?: string; ngay: string;
  tom_tat: string; boi_canh: string; luu_y?: string[];
  san_pham: { ten: string; hinh_dang_en: string; anh?: string[] };
  shots: PromptShot[];
  voice: { giong: string; settings?: string; kich_ban: string };
  capcut?: string[];
}

const FILE = path.join(DATA, 'yeu-cau-prompt.json');
export const KQ_DIR = path.join(DATA, 'prompt-sp');
export const load = () => readJSON<YeuCau[]>(FILE, []);
const ID = /^\d{10,25}$/;

export function ketQua(): Record<string, PromptSp> {
  const out: Record<string, PromptSp> = {};
  if (!fs.existsSync(KQ_DIR)) return out;
  for (const f of fs.readdirSync(KQ_DIR).filter(f => f.endsWith('.json'))) {
    const x = readJSON<PromptSp | null>(path.join(KQ_DIR, f), null);
    if (x?.product_id && x.video_id && Array.isArray(x.shots)) out[f.replace('.json', '')] = x;
  }
  return out;
}
export const kqKey = (pid: string, vid: string) => `${pid}__${vid}`;

/** Yêu cầu còn chờ: chưa huỷ và chưa có kết quả mang đúng mã yêu cầu */
export function dangCho(list = load(), kq = ketQua()) {
  const xong = new Set(Object.values(kq).map(k => k.yeu_cau_id).filter(Boolean));
  return list.filter(y => !y.huy && !xong.has(y.id));
}

export function them(b: { product_id?: string; video_id?: string; ghi_chu?: string }) {
  const pid = String(b.product_id || ''), vid = String(b.video_id || '');
  if (!ID.test(pid)) throw new HttpError('Thiếu sản phẩm');
  if (!ID.test(vid)) throw new HttpError('Chưa chọn video mẫu');
  const videos = readJSON<Record<string, VideoRec>>(path.join(DATA, 'videos.json'), {});
  if (!videos[vid]) throw new HttpError('Video mẫu không có trong kho', 404);
  if (!readJSON<{ id: string }[]>(path.join(DATA, 'products.json'), []).some(p => p.id === pid)) throw new HttpError('Sản phẩm không có trong kho', 404);
  const list = load();
  const cu = dangCho(list).find(y => y.product_id === pid && y.video_id === vid);
  if (cu) { cu.ghi_chu = String(b.ghi_chu || '').slice(0, 1000) || cu.ghi_chu; writeJSON(FILE, list); return cu; }
  const y: YeuCau = { id: 'yc' + Date.now().toString(36), product_id: pid, video_id: vid, ghi_chu: String(b.ghi_chu || '').slice(0, 1000) || undefined, at: Date.now() };
  list.push(y);
  writeJSON(FILE, list);
  return y;
}

export function huy(b: { id?: string }) {
  const list = load();
  const y = list.find(x => x.id === b.id);
  if (!y) throw new HttpError('Không có yêu cầu này', 404);
  y.huy = true;
  writeJSON(FILE, list);
  return y;
}
