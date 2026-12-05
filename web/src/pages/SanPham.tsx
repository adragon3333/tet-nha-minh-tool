import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Icon } from '../components/Icon';
import { useData, useDay } from '../lib/api';
import { fmt, hideOnError, imgP, ngaySearch } from '../lib/format';
import { useXgThem } from '../lib/mutate';
import { useToast } from '../lib/toast';

/** /san-pham?tuyen=li-xi   (tuyen=ai: chỉ sản phẩm đã có kịch bản) */
export function SanPham() {
  const { data, idx } = useData();
  const { analysis: a, day } = useDay();
  const [sp, setSp] = useSearchParams();
  const { toast } = useToast();
  const nav = useNavigate();
  const xg = useXgThem();
  const loc = sp.get('tuyen') || 'all';
  const q = ngaySearch('?' + sp.toString());

  const analysed = useMemo(() => Object.fromEntries((a?.san_pham || []).map(p => [p.product_id, p])), [a]);
  const list = useMemo(() => {
    if (!data) return [];
    let l = data.products;
    if (loc === 'ai') l = l.filter(p => analysed[p.id]);
    else if (loc !== 'all') l = l.filter(p => p.line === loc);
    // sản phẩm đã phân tích lên đầu (theo hạng), còn lại theo điểm
    const k = (p: typeof l[number]) => (analysed[p.id] ? 1000 - analysed[p.id].hang : p.score);
    return [...l].sort((x, y) => k(y) - k(x));
  }, [data, loc, analysed]);
  if (!data || !idx) return null;

  const set = (v: string) => setSp(p => { if (v === 'all') p.delete('tuyen'); else p.set('tuyen', v); return p; });
  const filters: [string, string][] = [['all', 'Tất cả'], ['ai', 'Đã có kịch bản'], ...data.lines.filter(l => l.khoi !== 'keo-view').map(l => [l.id, l.ten] as [string, string])];
  const dua = async (pid: string) => {
    try { await xg.mutateAsync({ product_id: pid, day }); toast('Đã đưa sản phẩm vào Xưởng'); nav('/xuong' + q); }
    catch (e) { toast((e as Error).message); }
  };

  return (
    <section>
      <div className="tieu-trang"><div className="tren">Hậu cần · sản phẩm đã phân tích</div><h1>Sản phẩm nên làm video hôm nay</h1></div>
      <div className="loc-hang">
        {filters.map(([k, t]) => <button key={k} className={`nut ${loc === k ? 'on' : ''}`} onClick={() => set(k)}>{t}</button>)}
        <span className="mo nho" style={{ marginLeft: 'auto' }}>{list.length} sản phẩm</span>
      </div>
      <div className="sp-luoi">
        {list.length ? list.map(p => {
          const an = analysed[p.id];
          const l = idx.lineById[an?.tuyen || p.line || ''];
          const diem = an?.diem ?? p.score;
          return (
            <div key={p.id} className={`panel sp-the ${an ? 'goc' : ''}`}>
              <div className="sp-dau">
                <Link to={`/san-pham/${p.id}${q}`} title="Xem chi tiết · chọn video mẫu để tạo prompt"><img src={imgP(p.id)} onError={hideOnError} alt="" /></Link>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                    {an && <span className="chip vang">#{an.hang} hôm nay</span>}
                    {l && <span className="chip" style={{ color: l.mau }}>#{l.ten}</span>}
                    <span style={{ marginLeft: 'auto' }} className="diem">{diem}<small> ĐIỂM</small></span>
                  </div>
                  <Link className="sp-ten" to={`/san-pham/${p.id}${q}`} style={{ display: 'block', color: 'inherit' }}>{an?.ten || p.title}</Link>
                  <div className="thanh-tien"><b style={{ width: `${diem}%` }} /></div>
                  <div className="sp-so">
                    <span><Icon name="eye" /> <b>{fmt(p.views)}</b></span>
                    <span><Icon name="film" /> <b>{p.videos.length}</b> video</span>
                    <span><b>{p.creatorCount}</b> kênh</span>
                    <span style={{ color: 'var(--tot)' }}><Icon name="trophy" /> <b style={{ color: 'var(--tot)' }}>{p.wins + p.booming}</b> thắng</span>
                  </div>
                </div>
              </div>
              {an && <div className="ly-do"><Icon name="brain" /><span>{an.ly_do}</span></div>}
              <div className="hang-nut">
                {an && <>
                  <Link className="nut on" to={`/kich-ban/${p.id}${q}`}><Icon name="scroll" /> {an.kich_ban.length} kịch bản</Link>
                  <button className="nut" disabled={xg.isPending} onClick={() => dua(p.id)}><Icon name="film" /> Đưa vào Xưởng</button>
                </>}
                <Link className="nut" to={`/san-pham/${p.id}${q}`}><Icon name="spark" /> Chi tiết · tạo prompt</Link>
                <Link className="nut" to={`/chien-tich?sp=${p.id}${q ? '&' + q.slice(1) : ''}`}><Icon name="film" /> Video mẫu</Link>
                <a className="nut" href={`https://shop.tiktok.com/vn/pdp/${p.id}`} target="_blank" rel="noreferrer"><Icon name="cart" /> Mở sản phẩm</a>
              </div>
            </div>
          );
        }) : <div className="trong">Không có sản phẩm trong nhóm này.</div>}
      </div>
    </section>
  );
}
