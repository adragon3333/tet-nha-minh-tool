// Các thao tác ghi xuống máy chủ (serve.js). Xong thì tải lại /api/data để màn hình cập nhật, không cần F5.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { xgLoad } from './xuong';

export async function postJSON<T = Record<string, unknown>>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || `Máy chủ báo lỗi (HTTP ${r.status})`);
  return j as T;
}

/** Ghi video kênh mình đã đăng theo kịch bản (dán link TikTok) → máy chủ tự lấy số liệu */
export function useGhiDaDang() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { url: string; product_id: string; dang_id: string; ten?: string; ngay_kb?: string }) =>
      postJSON<{ id: string; scraped: boolean; warn?: string }>('/api/da-dang', b),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['data'] }),
  });
}

export function useXoaDaDang() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => postJSON('/api/da-dang/xoa', { id }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['data'] }),
  });
}

/** Gửi yêu cầu Claude viết prompt giống video mẫu cho sản phẩm (xử lý theo lượt) */
export function useYeuCau() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { product_id: string; video_id: string; ghi_chu?: string }) => postJSON<{ id: string }>('/api/yeu-cau', b),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['data'] }),
  });
}
export function useHuyYeuCau() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => postJSON('/api/yeu-cau/huy', { id }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['data'] }),
  });
}

/** Đưa sản phẩm win vào Xưởng video */
export function useXgThem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { product_id: string; day?: string }) => postJSON('/api/xuong/them', b),
    onSuccess: () => { void xgLoad(); return qc.invalidateQueries({ queryKey: ['data'] }); },
  });
}
