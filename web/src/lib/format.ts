import type { SyntheticEvent } from 'react';
import type { Tag } from './types';

export const fmt = (n?: number) => {
  n = n || 0;
  return n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + 'K' : String(n);
};
export const ddmm = (t: number) => {
  const d = new Date(t * 1000);
  return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
};
export const age = (h: number) => (h < 48 ? `${h}h` : `${Math.round(h / 24)}d`);
export const tagCls = (t?: Tag | string) => ({ 'THẮNG': 'thang', 'THUA': 'thua', 'ĐANG NỔ': 'no' } as Record<string, string>)[t || ''] || 'cho';
export const imgV = (id: string) => `/img/v/${id}.jpg`;
export const imgP = (id: string) => `/img/p/${id}.jpg`;
/** Ảnh lỗi thì ẩn đi (giữ chỗ), giống dashboard cũ */
export const hideOnError = (e: SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.visibility = 'hidden'; };

// Đường dẫn
/** Chỉ giữ ?ngay=… khi chuyển trang (bộ lọc của trang này không mang sang trang khác) */
export const ngaySearch = (search: string) => { const n = new URLSearchParams(search).get('ngay'); return n ? `?ngay=${n}` : ''; };
export const TAG_SLUG: Record<Tag, string> = { 'THẮNG': 'thang', 'ĐANG NỔ': 'dang-no', 'CHỜ 48H': 'cho-48h', 'THUA': 'thua' };
export const SLUG_TAG = Object.fromEntries(Object.entries(TAG_SLUG).map(([k, v]) => [v, k])) as Record<string, Tag>;
