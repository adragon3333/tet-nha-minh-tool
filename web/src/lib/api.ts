import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { Analysis, ExtStatus, Payload, Product, Video } from './types';

async function getJSON<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
  return r.json() as Promise<T>;
}

/** Toàn bộ dữ liệu dashboard. Tự tải lại mỗi 2 phút để thấy video extension vừa gửi về. */
export function useData() {
  const q = useQuery({ queryKey: ['data'], queryFn: () => getJSON<Payload>('/api/data'), refetchInterval: 120_000, staleTime: 60_000 });
  const idx = useMemo(() => {
    const d = q.data;
    if (!d) return null;
    return {
      vById: Object.fromEntries(d.videos.map(v => [v.id, v])) as Record<string, Video>,
      pById: Object.fromEntries(d.products.map(p => [p.id, p])) as Record<string, Product>,
      lineById: Object.fromEntries(d.lines.map(l => [l.id, l])),
      days: Object.keys(d.analyses).sort().reverse(),
    };
  }, [q.data]);
  return { ...q, idx };
}

export function useStatus() {
  return useQuery({ queryKey: ['status'], queryFn: () => getJSON<ExtStatus>('/api/status'), refetchInterval: 60_000 });
}

/** Ngày phân tích đang xem: ?ngay=YYYY-MM-DD trên đường dẫn, bỏ trống = ngày mới nhất. */
export function useDay(): { day: string | undefined; analysis: Analysis | null; setDay: (d: string) => void } {
  const { data, idx } = useData();
  const [sp, setSp] = useSearchParams();
  const want = sp.get('ngay');
  const day = want && data?.analyses[want] ? want : idx?.days[0];
  const setDay = (d: string) => setSp(p => { if (d === idx?.days[0]) p.delete('ngay'); else p.set('ngay', d); return p; });
  return { day, analysis: (day && data?.analyses[day]) || null, setDay };
}
