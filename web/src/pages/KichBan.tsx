import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { Icon } from '../components/Icon';
import { ScriptView, VariantPicker } from '../components/ScriptView';
import { VideoCard } from '../components/VideoCard';
import { variants, vtAI } from '../lib/analysis';
import { useData, useDay } from '../lib/api';
import { age, ddmm, fmt, hideOnError, imgP, imgV, ngaySearch, tagCls } from '../lib/format';
import { useGhiDaDang, useXgThem, useXoaDaDang } from '../lib/mutate';
import { allVariantsText } from '../lib/prompt';
import { useToast } from '../lib/toast';
import type { OwnVideo, Payload, Script } from '../lib/types';

type Item = { key: string; nhom: string; ten: string; img: string; sub: string; kb: Script[]; productId?: string; videoMau: string[] };

/** Danh sách kịch bản của ngày phân tích: xào từ video thắng → theo sản phẩm → kéo view */
function useItems(): Item[] {
  const { data, idx } = useData();
  const { analysis: a } = useDay();
  return useMemo(() => {
    if (!data || !idx || !a) return [];
    const vt = (a.video_thang || []).filter(x => variants(x).length && idx.vById[x.video_id]).map(x => {
      const v = idx.vById[x.video_id];
      return { key: 'v' + x.video_id, nhom: 'Xào từ video thắng', ten: x.noi_dung_goc?.hook || v.desc || '', img: imgV(v.id),
        sub: `${variants(x).length} bản · ${fmt(v.views)} view · @${v.author}`, kb: variants(x), videoMau: [v.id] };
    });
    const sp = a.san_pham.map(p => ({ key: p.product_id, nhom: 'Theo sản phẩm', ten: p.ten, img: imgP(p.product_id),
      sub: `#${p.hang} · ${idx.lineById[p.tuyen]?.ten || ''} · ${(p.kich_ban || []).length} kịch bản`, kb: p.kich_ban || [], productId: p.product_id, videoMau: p.video_mau || [] }));
    const kv = (a.video_keo_view || []).map((k, i) => ({ key: 'kv' + i, nhom: 'Kéo view (không giỏ)', ten: k.ten, img: k.dua_tren?.[0] ? imgV(k.dua_tren[0]) : '',
      sub: idx.lineById[k.tuyen]?.ten || '', kb: [k.kich_ban], videoMau: k.dua_tren || [] }));
    return [...vt, ...sp, ...kv];
  }, [data, idx, a]);
}

/** /kich-ban/<mục>/ban-2  — mục = v<video_id> | <product_id> | kv<n> */
export function KichBan() {
  const { data, idx } = useData();
  const { day } = useDay();
  const { '*': rest = '' } = useParams();
  const { search } = useLocation();
  const { copy, toast } = useToast();
  const nav = useNavigate();
  const xg = useXgThem();
  const items = useItems();
  if (!data || !idx) return null;

  const [key, banSeg] = rest.split('/');
  const it = items.find(i => i.key === key) || items[0];
  const ban = it ? Math.min(Math.max(0, (parseInt((banSeg || '').replace('ban-', ''), 10) || 1) - 1), Math.max(0, it.kb.length - 1)) : 0;
  const q = ngaySearch(search);
  const hrefOf = (k: string, b = 0) => `/kich-ban/${k}${b ? `/ban-${b + 1}` : ''}${q}`;
  const kb = it?.kb[ban];
  const refs = (it?.videoMau || []).map(id => idx.vById[id]).filter(Boolean);
  const dua = async (pid: string) => {
    try { await xg.mutateAsync({ product_id: pid, day }); toast('Đã đưa sản phẩm vào Xưởng'); nav('/xuong' + q); }
    catch (e) { toast((e as Error).message); }
  };

  let last = '';
  return (
    <section>
      <div className="tieu-trang"><div className="tren">Kho content xào lại cho Tết Nhà Mình</div><h1>Chọn video thắng / sản phẩm → lấy kịch bản → quay</h1></div>
      <WinDang data={data} />
      {!it ? <div className="trong">Chưa có kịch bản.</div> : (
        <div className="kb-luoi">
          <div className="panel kb-ds"><div className="panel-than">
            {items.map(i => {
              const head = i.nhom !== last ? <div className="kb-nhom">{i.nhom} ({items.filter(x => x.nhom === i.nhom).length})</div> : null;
              last = i.nhom;
              return <div key={i.key}>{head}
                <Link className={`kb-muc ${i.key === it.key ? 'on' : ''}`} to={hrefOf(i.key)} replace>
                  <img src={i.img} onError={hideOnError} alt="" />
                  <div style={{ minWidth: 0 }}><div className="t">{i.ten}</div><div className="s">{i.sub}</div></div>
                </Link></div>;
            })}
          </div></div>
          <div className="panel goc"><div className="panel-than">
            <div className="hang-nut" style={{ marginTop: 0, alignItems: 'center' }}>
              <span className="chip ta"><Icon name="spark" /> {it.kb.length} bản</span><span className="mo nho">{it.sub}</span>
              <button className="nut" style={{ marginLeft: 'auto' }} onClick={() => copy(allVariantsText(data.promptCfg, it.kb))}><Icon name="copy" /> Copy tất cả {it.kb.length} bản</button>
            </div>
            {it.kb.length > 1 && <VariantPicker list={it.kb} idx={ban} hrefOf={j => hrefOf(it.key, j)} />}
            <ScriptView key={`${it.key}-${ban}`} kb={kb} />
            {it.productId && kb?.dang_id && <DaDang key={`${it.productId}-${kb.dang_id}`} pid={it.productId} kb={kb} day={day} list={data.kenhMinh.videos} />}
            {it.productId && (
              <div className="hang-nut">
                <button className="nut on" disabled={xg.isPending} onClick={() => dua(it.productId!)}><Icon name="film" /> Đưa vào Xưởng · tạo {it.kb.length} video</button>
                <a className="nut" target="_blank" rel="noreferrer" href={`https://shop.tiktok.com/vn/pdp/${it.productId}`}><Icon name="cart" /> Mở sản phẩm</a>
              </div>
            )}
            {refs.length > 0 && <>
              <div className="panel-dau" style={{ padding: '18px 0 10px' }}><h2><Icon name="trophy" /> Video mẫu đã thắng dùng để xào lại</h2></div>
              <div className="tg-tran">{refs.map(v => <VideoCard key={v.id} v={v} line={v.line ? idx.lineById[v.line] : undefined}
                soBan={variants(vtAI(data, idx.days, day, v.id)).length} lamLai={!!data.lamLai[v.id]} />)}</div>
            </>}
          </div></div>
        </div>
      )}
    </section>
  );
}

// ---------- Dạng video nào đang win (kênh mình) ----------
const BEST: string[] = ['THẮNG', 'ĐANG NỔ', 'CHỜ 48H', 'CHƯA QUÉT', 'THUA'];
function WinDang({ data }: { data: Payload }) {
  const { analysis: a } = useDay();
  const { bang, videos } = data.kenhMinh;
  const ds = data.dangCfg.ds || [];
  const max = Math.max(0, ...bang.filter(x => x.tile != null).map(x => x.tile!));
  const cell = (pid: string, d: string) => {
    const vs = videos.filter(v => v.kb?.product_id === pid && v.kb?.dang_id === d);
    if (!vs.length) return <span className="o-win trong">—</span>;
    const t = BEST.find(t => vs.some(v => v.tag === t))!;
    return <span className={`o-win ${tagCls(t)}`} title={`${vs.length} video`}>{t}{vs.length > 1 ? ' ×' + vs.length : ''}</span>;
  };
  return (
    <div className="panel goc" style={{ marginBottom: 16 }}>
      <div className="panel-dau"><h2><Icon name="trophy" /> Dạng video nào đang win · kênh Tết Nhà Mình</h2>
        <span className="phu">{videos.length} video đã đăng · luật như video thị trường: ≥ 48h, view ≥ ngưỡng → THẮNG</span></div>
      <div className="panel-than">
        {!videos.length && <div className="mo nho" style={{ marginBottom: 10 }}>Chưa có video nào. Chọn sản phẩm bên dưới → chọn bản D1–D6 → đăng lên TikTok → dán link vào ô "Ghi video đã đăng".</div>}
        <table className="bang">
          <thead><tr><th>Dạng</th><th>Đã đăng</th><th>Thắng</th><th>Đang nổ</th><th>Chờ 48h</th><th>Thua</th><th>Tỉ lệ thắng</th><th>View trung vị</th></tr></thead>
          <tbody>{bang.map(x => (
            <tr key={x.id}>
              <td><span className="chip tim">{x.id}</span> {x.ten}</td><td className="giay">{x.dang}</td>
              <td className="giay" style={{ color: 'var(--tot)' }}>{x.thang}</td><td className="giay" style={{ color: 'var(--vang)' }}>{x.no}</td>
              <td className="giay" style={{ color: 'var(--tim)' }}>{x.cho}</td><td className="giay" style={{ color: 'var(--hong)' }}>{x.thua}</td>
              <td className="giay">{x.tile == null ? '—' : x.tile + '%'}{x.tile != null && x.tile === max && max > 0 && <> <span className="chip ta">dạng mạnh nhất</span></>}</td>
              <td className="giay">{fmt(x.viewTV)}</td>
            </tr>
          ))}</tbody>
        </table>
        {!!a?.san_pham.length && (
          <table className="bang" style={{ marginTop: 12 }}>
            <thead><tr><th>Sản phẩm</th>{ds.map(d => <th key={d.id} title={d.ten}>{d.id}</th>)}</tr></thead>
            <tbody>{a.san_pham.map(p => <tr key={p.product_id}><td>#{p.hang} {p.ten}</td>{ds.map(d => <td key={d.id}>{cell(p.product_id, d.id)}</td>)}</tr>)}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ---------- Ghi video kênh mình đã đăng theo kịch bản ----------
function DaDang({ pid, kb, day, list }: { pid: string; kb: Script; day?: string; list: OwnVideo[] }) {
  const [url, setUrl] = useState('');
  const { toast } = useToast();
  const ghi = useGhiDaDang();
  const xoa = useXoaDaDang();
  const mine = list.filter(v => v.kb?.product_id === pid && v.kb?.dang_id === kb.dang_id);
  const submit = async () => {
    if (!url.trim()) return toast('Dán link video trước nha');
    try {
      const r = await ghi.mutateAsync({ url: url.trim(), product_id: pid, dang_id: kb.dang_id!, ten: kb.ten, ngay_kb: day });
      toast(r.scraped ? 'Đã ghi + lấy số liệu' : 'Đã ghi link · ' + (r.warn || ''));
      setUrl('');
    } catch (e) { toast((e as Error).message); }
  };
  const bo = async (id: string) => {
    if (!confirm('Bỏ video này khỏi theo dõi? (chỉ xoá khỏi dashboard, không đụng tới TikTok)')) return;
    try { await xoa.mutateAsync(id); } catch (e) { toast((e as Error).message); }
  };
  return (
    <div className="o-chu" style={{ whiteSpace: 'normal' }}>
      <h5><Icon name="trophy" /> Video kênh mình đã đăng theo kịch bản này · {kb.dang || kb.dang_id}</h5>
      {mine.length
        ? <div className="tg-tran" style={{ margin: '8px 0' }}>{mine.map(v => <OwnCard key={v.id} v={v} onBo={() => bo(v.id)} />)}</div>
        : <div className="mo nho" style={{ marginBottom: 8 }}>Chưa có video nào. Đăng xong dán link TikTok vào đây — dashboard tự theo dõi view và chấm THẮNG / THUA sau 48 giờ.</div>}
      <form className="hang-nut" style={{ marginTop: 0 }} onSubmit={e => { e.preventDefault(); submit(); }}>
        <input className="nut" value={url} onChange={e => setUrl(e.target.value)} style={{ flex: 1, minWidth: 260 }}
          placeholder="Dán link video TikTok đã đăng (tiktok.com/@kenh/video/… hoặc vt.tiktok.com/…)" />
        <button className="nut on" type="submit" disabled={ghi.isPending}><Icon name="trophy" /> {ghi.isPending ? 'Đang lấy số liệu…' : 'Ghi video đã đăng'}</button>
      </form>
    </div>
  );
}

function OwnCard({ v, onBo }: { v: OwnVideo; onBo: () => void }) {
  return (
    <a className={`tran-the ${tagCls(v.tag)}`} href={v.url} target="_blank" rel="noreferrer" title={v.desc || v.url}>
      <div className="tran-anh">
        <img src={imgV(v.id)} loading="lazy" onError={hideOnError} alt="" />
        <span className={`dau-moc ${tagCls(v.tag)}`}>{v.tag}</span>
        <div className="goc-trai"><span className="chip tim">{v.kb?.dang_id}</span></div>
        <div className="goc-duoi"><button className="nut" style={{ padding: '2px 8px' }} onClick={e => { e.preventDefault(); e.stopPropagation(); onBo(); }}><Icon name="x" /> Bỏ</button></div>
      </div>
      <div className="tran-noi">
        <b>{v.desc || v.kb?.ten || '(chưa đọc được caption)'}</b>
        <div className="tran-meta"><span><Icon name="eye" />{fmt(v.views)}</span><span><Icon name="heart" />{fmt(v.likes)}</span><span><Icon name="save" />{fmt(v.saves)}</span><span><Icon name="clock" />{ddmm(v.createTime)} · {age(v.ageH)}</span></div>
        <div className="tran-chan"><span className="chip">ngưỡng thắng {fmt(v.winBar)}</span></div>
      </div>
    </a>
  );
}
