// Hàm dùng chung: đọc/ghi dữ liệu, phân loại tuyến nội dung, gắn tag THẮNG/THUA.
// (bản TypeScript của lib.js — giữ nguyên logic để số liệu khớp dashboard cũ)
import fs from 'node:fs';
import path from 'node:path';

/** Thư mục gốc của tool (chứa config.json, data/, dashboard/, web/). TNM_ROOT: chạy trên bản sao (thử nghiệm / VPS) */
export const ROOT = process.env.TNM_ROOT ? path.resolve(process.env.TNM_ROOT) : path.resolve(import.meta.dirname, '..', '..');
export const DATA = path.join(ROOT, 'data');
export const DASH = path.join(ROOT, 'dashboard');
export const IMG = path.join(DASH, 'img');
export const VID = path.join(DASH, 'vid');

export interface Line { id: string; ten: string; mau: string; khoi?: string; tu_khoa: string[] }
export interface Rule { view_thang_toi_thieu: number; boi_so_trung_vi_kenh: number; gio_cho: number }
export interface Config {
  kenh: { ten?: string; ngay_tet: string };
  dashboard: { cong?: number };
  nguon: { tu_khoa_tim_kiem: string[]; hashtag: string[]; kenh_doi_thu: string[]; bo_qua_cu_hon_ngay?: number };
  luat_thang_thua: Rule;
  tuyen_noi_dung: Line[];
  prompt_video?: Record<string, string>;
  dang_kich_ban?: { ds?: { id: string; ten: string }[] };
  extension?: Record<string, unknown>;
}
export const cfg = (): Config => JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));

export function readJSON<T>(file: string, fallback: T): T {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) as T; } catch { return fallback; }
}
export function writeJSON(file: string, obj: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 2), 'utf8');
}
export function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export const norm = (s?: string) => (s || '').toLowerCase().normalize('NFC');

// Tuyến nội dung: khớp từ khoá trên tên sản phẩm + caption.
export function classifyLine(text: string, config: Config) {
  const t = norm(text);
  let best: string | null = null, bestHits = 0;
  for (const line of config.tuyen_noi_dung) {
    const hits = line.tu_khoa.filter(k => t.includes(norm(k))).length;
    if (hits > bestHits) { best = line.id; bestHits = hits; }
  }
  return best || 'cam-xuc';
}

export function median(arr: number[]) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// ---------- video ----------
export interface CartProduct { id: string; title: string; shortTitle?: string; image?: string; category?: string; categoryPath?: string; sellerId?: string; price?: number; source?: string }
export interface Snapshot { at: number; views: number; likes: number; saves: number; shares: number; comments: number }
export type Tag = 'THẮNG' | 'THUA' | 'CHỜ 48H' | 'ĐANG NỔ' | 'CHƯA QUÉT';
export interface VideoRec {
  id: string; url: string; author: string; authorName?: string; authorFollowers?: number; desc?: string; hashtags?: string[];
  createTime: number; duration?: number; music?: string; originalSound?: boolean; isPhoto?: boolean;
  views: number; likes: number; comments: number; shares: number; saves: number;
  products?: CartProduct[]; sources?: string[]; firstSeen?: string; snapshots?: Snapshot[]; line?: string;
  transcript?: string; frames?: number; frameTimes?: number[]; slideTitles?: string[];
  // tính khi gắn tag
  ageH?: number; authorMedian?: number; winBar?: number; er?: number; viewsPerHour?: number; tag?: Tag;
  [k: string]: unknown;
}

// Tag góc thẻ: THẮNG / THUA / CHỜ 48H / ĐANG NỔ
export function tagVideos<T extends VideoRec>(videos: T[], config: Config): T[] {
  const rule = config.luat_thang_thua;
  const byAuthor: Record<string, number[]> = {};
  for (const v of videos) (byAuthor[v.author] ||= []).push(v.views);
  const now = Date.now() / 1000;
  for (const v of videos) {
    const ageH = (now - v.createTime) / 3600;
    v.ageH = Math.round(ageH);
    // Kênh có >= 3 video trong kho: so với trung vị view của kênh. Ít hơn: so với số follower (video vượt tệp follower = lan ra ngoài).
    const own = byAuthor[v.author];
    const med = own.length >= 3 ? median(own) : 0;
    v.authorMedian = med;
    const rel = med ? rule.boi_so_trung_vi_kenh * med : (v.authorFollowers || 0);
    const bar = Math.max(rule.view_thang_toi_thieu, rel);
    v.winBar = Math.round(bar);
    v.er = v.views ? +(((v.likes + v.comments + v.shares + v.saves) / v.views) * 100).toFixed(2) : 0;
    // tốc độ: view/giờ giữa 2 lần quét gần nhất
    const snaps = v.snapshots || [];
    if (snaps.length >= 2) {
      const a = snaps[snaps.length - 2], b = snaps[snaps.length - 1];
      const h = Math.max((b.at - a.at) / 3600000, 0.5);
      v.viewsPerHour = Math.round((b.views - a.views) / h);
    } else {
      v.viewsPerHour = Math.round(v.views / Math.max(ageH, 1));
    }
    if (ageH < rule.gio_cho) v.tag = v.views >= bar ? 'ĐANG NỔ' : 'CHỜ 48H';
    else v.tag = v.views >= bar ? 'THẮNG' : 'THUA';
  }
  return videos;
}

/** Lỗi trả về cho người dùng với mã HTTP (mặc định 400) */
export class HttpError extends Error {
  constructor(msg: string, public statusCode = 400) { super(msg); }
}
