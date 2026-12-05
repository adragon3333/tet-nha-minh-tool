import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Icon } from '../components/Icon';
import { VideoCard } from '../components/VideoCard';
import { variants, vtAI } from '../lib/analysis';
import { useData, useDay } from '../lib/api';
import { SLUG_TAG, TAG_SLUG } from '../lib/format';
import type { Tag, Video } from '../lib/types';

const TAGS: [Tag | 'all', string][] = [['all', 'Tất cả'], ['THẮNG', 'Thắng'], ['ĐANG NỔ', 'Đang nổ'], ['CHỜ 48H', 'Chờ 48h'], ['THUA', 'Thua']];
const SORTS = { views: 'Nhiều view', speed: 'Tăng nhanh', new: 'Mới nhất', er: 'Tương tác' } as const;
type Sort = keyof typeof SORTS;
const SORT_KEY: Record<Sort, (v: Video) => number> = { views: v => v.views, speed: v => v.viewsPerHour, new: v => v.createTime, er: v => v.er };
const MAX = 300;

/** /chien-tich?loc=thang&tuyen=li-xi&sx=speed&sp=<product_id> */
export function ChienTich() {
  const { data, idx } = useData();
  const { day } = useDay();
  const [sp, setSp] = useSearchParams();
  const tag: Tag | 'all' = (SLUG_TAG[sp.get('loc') || ''] as Tag | undefined) ?? 'all';
  const tuyen = sp.get('tuyen') || 'all';
  const sort: Sort = (sp.get('sx') as Sort) in SORTS ? (sp.get('sx') as Sort) : 'views';
  const product = sp.get('sp') && idx?.pById[sp.get('sp')!] ? sp.get('sp')! : null;

  // đổi 1 tham số, giữ các tham số khác (ngày, …); giá trị mặc định thì bỏ khỏi đường dẫn cho gọn
  const set = (key: string, val: string | null, def: string) =>
    setSp(p => { if (!val || val === def) p.delete(key); else p.set(key, val); return p; });

  const list = useMemo(() => {
    if (!data) return [];
    let l = data.videos;
    if (tag !== 'all') l = l.filter(v => v.tag === tag);
    if (tuyen !== 'all') l = l.filter(v => v.line === tuyen);
    if (product) l = l.filter(v => v.products?.some(p => p.id === product));
    const k = SORT_KEY[sort];
    return [...l].sort((a, b) => k(b) - k(a));
  }, [data, tag, tuyen, product, sort]);

  if (!data || !idx) return null;
  const count = (t: Tag | 'all') => (t === 'all' ? data.videos.length : data.videos.filter(v => v.tag === t).length);

  return (
    <section>
      <div className="tieu-trang"><div className="tren">Chiến tích video mẫu toàn nền tảng</div><h1>Video đối thủ &amp; thị trường</h1></div>
      <div className="loc-hang">
        {TAGS.map(([k, t]) => (
          <button key={k} className={`nut ${tag === k ? 'on' : ''}`} onClick={() => set('loc', k === 'all' ? null : TAG_SLUG[k], '')}>{t} · {count(k)}</button>
        ))}
        <span style={{ width: 10 }} />
        <select className="nut" value={tuyen} onChange={e => set('tuyen', e.target.value, 'all')}>
          <option value="all">Mọi tuyến</option>
          {data.lines.map(l => <option key={l.id} value={l.id}>{l.ten}</option>)}
        </select>
        <select className="nut" value={sort} onChange={e => set('sx', e.target.value, 'views')}>
          {Object.entries(SORTS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </select>
        {product && (
          <button className="nut on" onClick={() => set('sp', null, '')}>
            <Icon name="cart" /> {(idx.pById[product]?.title || '').slice(0, 30)} <Icon name="x" />
          </button>
        )}
        <span className="mo nho" style={{ marginLeft: 'auto' }}>{list.length > MAX ? `hiện ${MAX} / ${list.length} video` : `${list.length} video`}</span>
      </div>
      <div className="tg-tran">
        {list.length
          ? list.slice(0, MAX).map(v => (
            <VideoCard key={v.id} v={v} line={v.line ? idx.lineById[v.line] : undefined}
              soBan={variants(vtAI(data, idx.days, day, v.id)).length} lamLai={!!data.lamLai[v.id]} />
          ))
          : <div className="trong">Không có video phù hợp.</div>}
      </div>
    </section>
  );
}
