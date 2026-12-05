import { useEffect, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { variants, vtAI } from '../lib/analysis';
import { useData, useDay } from '../lib/api';
import { age, ddmm, fmt, hideOnError, imgP, imgV, ngaySearch, tagCls } from '../lib/format';
import type { IconName } from '../lib/icons';
import { allVariantsText, fullPrompt, origText } from '../lib/prompt';
import { useToast } from '../lib/toast';
import type { LamLai, Product, Video, WinVideoAnalysis } from '../lib/types';
import { Icon } from './Icon';
import { ScriptView, VariantPicker } from './ScriptView';

type Tab = 'goc' | 'xoa' | 'sp' | 'lam';
const TAB_SLUG: Record<Tab, string> = { goc: '', xoa: 'xao-lai', sp: 'san-pham', lam: 'lam-lai' };

/**
 * Hộp chi tiết video, mở chồng lên trang đang xem.
 *   /video/<id>                 ① Nội dung gốc
 *   /video/<id>/xao-lai/ban-3   ② Xào lại (bản 3)
 *   /video/<id>/san-pham        ③ Sản phẩm
 *   /video/<id>/lam-lai         ④ Làm lại y trang
 */
export function VideoModal() {
  const { id = '', '*': rest = '' } = useParams();
  const { data, idx } = useData();
  const { day } = useDay();
  const nav = useNavigate();
  const loc = useLocation();
  const hien = true;   // hiệu ứng mở: CSS .hop-lon-lop.mo-vao (không phụ thuộc requestAnimationFrame)

  const close = () => (loc.state?.bg ? nav(-1) : nav({ pathname: '/chien-tich', search: ngaySearch(loc.search) }));
  const author = idx?.vById[id]?.author;
  useEffect(() => {   // tiêu đề tab trình duyệt; đóng hộp thì trả lại tiêu đề trang nền
    const cu = document.title;
    if (author) document.title = `Video @${author} · Tết Nhà Mình`;
    return () => { document.title = cu; };
  }, [author]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  });

  if (!data || !idx) return null;
  const v = idx.vById[id];
  if (!v) return <Khung hien={hien} close={close} title="Không tìm thấy video"><div className="trong">Video {id} không có trong kho.</div></Khung>;

  const ai = vtAI(data, idx.days, day, id);
  const vars = variants(ai);
  const ll = data.lamLai[id];
  const [seg, banSeg] = rest.split('/');
  let tab = (Object.entries(TAB_SLUG).find(([, s]) => s === (seg || ''))?.[0] || 'goc') as Tab;
  if (tab === 'lam' && !ll) tab = 'goc';
  const ban = Math.min(Math.max(0, (parseInt((banSeg || '').replace('ban-', ''), 10) || 1) - 1), Math.max(0, vars.length - 1));
  const gp = (ai?.san_pham_goi_y || []).map(g => ({ ...g, p: idx.pById[g.product_id] }));
  const cart = (v.products || []).map(p => idx.pById[p.id] || p);
  const href = (t: Tab, b?: number) => `/video/${id}${TAB_SLUG[t] ? '/' + TAB_SLUG[t] : ''}${t === 'xoa' && b ? `/ban-${b + 1}` : ''}${loc.search}`;
  const tabs: [Tab, IconName, string][] = [['goc', 'film', '① Nội dung gốc'], ['xoa', 'spark', `② Xào lại (${vars.length})`], ['sp', 'cart', `③ Sản phẩm (${gp.length || cart.length})`],
    ...(ll ? [['lam', 'play', '④ Làm lại y trang'] as [Tab, IconName, string]] : [])];
  const line = v.line ? idx.lineById[v.line] : undefined;

  return (
    <Khung hien={hien} close={close} title={<><span className={`dau-moc ${tagCls(v.tag)}`} style={{ position: 'static', display: 'inline-block', marginRight: 10 }}>{v.tag}</span>@{v.author} · {(v.desc || '').slice(0, 70)}</>}>
      <div className="hl-ben">
        <div className="tran-anh"><img src={imgV(v.id)} onError={hideOnError} alt="" /></div>
        <div className="tg-chi">
          <Chi icon="eye" ten="Lượt xem" gt={fmt(v.views)} /><Chi icon="zap" ten="Tăng" gt={`+${fmt(v.viewsPerHour)}/h`} mau="var(--tot)" />
          <Chi icon="heart" ten="Thích" gt={fmt(v.likes)} /><Chi icon="save" ten="Lưu" gt={fmt(v.saves)} />
          <Chi icon="share" ten="Chia sẻ" gt={fmt(v.shares)} /><Chi icon="msg" ten="Bình luận" gt={fmt(v.comments)} />
        </div>
        <div className="hoc-ds">
          <div><span>ER</span><b>{v.er}%</b></div><div><span>Thời lượng</span><b>{v.duration}s</b></div>
          <div><span>Đăng</span><b>{ddmm(v.createTime)} · {age(v.ageH)}</b></div><div><span>Ngưỡng thắng</span><b>{fmt(v.winBar)}</b></div>
          <div><span>Kênh</span><b>@{v.author} · {fmt(v.authorFollowers)} fl</b></div>
          <div><span>Tuyến</span><b style={{ color: line?.mau }}>{line?.ten || ''}</b></div>
          <div><span>Nhạc</span><b style={{ fontFamily: 'var(--f-chu)', fontWeight: 500 }}>{(v.music || '').slice(0, 40)}</b></div>
          <div><span>Nguồn</span><b style={{ fontFamily: 'var(--f-chu)', fontWeight: 500 }}>{(v.sources || []).slice(0, 3).join(', ')}</b></div>
        </div>
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="tg-tab">
          {tabs.map(([k, i, t]) => <Link key={k} to={href(k)} state={loc.state} replace className={tab === k ? 'on' : ''}><Icon name={i} />{t}</Link>)}
        </div>
        <div style={{ marginTop: 14 }}>
          {tab === 'goc' && <NoiDungGoc v={v} ai={ai} />}
          {tab === 'xoa' && <XaoLai id={id} vars={vars} ban={ban} hrefOf={j => href('xoa', j)} />}
          {tab === 'sp' && <SanPham gp={gp} cart={cart} />}
          {tab === 'lam' && ll && <LamLaiView L={ll} />}
        </div>
      </div>
    </Khung>
  );
}

function Khung({ hien, close, title, children }: { hien: boolean; close: () => void; title: ReactNode; children: ReactNode }) {
  return (
    <div className={`hop-lon-lop mo-vao ${hien ? 'hien' : ''}`} onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="hop-lon">
        <div className="hop-lon-dau"><div className="hop-lon-tieu">{title}</div><button className="dong-x" onClick={close} title="Đóng (Esc)"><Icon name="x" /></button></div>
        <div className="hop-lon-than">{children}</div>
      </div>
    </div>
  );
}

const Chi = ({ icon, ten, gt, mau }: { icon: IconName; ten: string; gt: string; mau?: string }) =>
  <div><small><Icon name={icon} />{ten}</small><b style={mau ? { color: mau } : undefined}>{gt}</b></div>;

function NoiDungGoc({ v, ai }: { v: Video; ai?: WinVideoAnalysis }) {
  const { copy } = useToast();
  const ng = ai?.noi_dung_goc;
  const frames = v.frames ? Array.from({ length: v.frames }, (_, i) => `/img/f/${v.id}/${i}.jpg`) : [];
  return (
    <>
      {ng ? <>
        <div className="ly-do" style={{ marginTop: 0 }}><Icon name="brain" /><span><b>Vì sao thắng:</b> {ng.vi_sao_thang}</span></div>
        <div className="hook"><span className="nhan-h">HOOK GỐC</span><span>{ng.hook}</span></div>
        {ng.canh_goc?.length
          ? <table className="bang"><thead><tr><th>Giây</th><th>Hình ảnh trong video</th><th>Lời nói</th><th>Chữ trên màn hình</th></tr></thead>
              <tbody>{ng.canh_goc.map((c, i) => <tr key={i}><td className="giay">{c.giay}</td><td>{c.hinh}</td><td>{c.loi}</td><td className="chu-mh">{c.chu}</td></tr>)}</tbody></table>
          : <div className="o-chu"><h5><Icon name="layers" /> Cấu trúc video</h5>{(ng.cau_truc || []).map((s, i) => `${i + 1}. ${s}`).join('\n')}</div>}
        {ng.chu_tren_man_hinh && <div className="o-chu"><h5><Icon name="type" /> Chữ trên màn hình</h5>{ng.chu_tren_man_hinh}</div>}
      </> : <div className="trong" style={{ textAlign: 'left' }}>Video này chưa được AI phân tích. Bản phân tích buổi sáng sẽ xử lý các video THẮNG / ĐANG NỔ mới.</div>}
      {frames.length > 0 && (
        <div className="o-chu"><h5><Icon name="film" /> Khung hình trích từ video ({frames.length})</h5>
          <div className="khung-hinh">{frames.map(f => <a key={f} href={f} target="_blank" rel="noreferrer"><img src={f} loading="lazy" onError={hideOnError} alt="" /></a>)}</div></div>
      )}
      <div className="o-chu"><h5><Icon name="msg" /> Caption gốc</h5>{v.desc || '(không caption)'}</div>
      <div className="o-chu"><h5><Icon name="mic" /> Lời thoại gốc {v.transcript ? '· phụ đề tự động' : ''}</h5>
        {v.transcript ? <div className="terminal" style={{ marginTop: 4 }}>{v.transcript}</div> : v.transcript === '' ? 'Video không có lời nói (chỉ nhạc nền + chữ/hình).' : 'Chưa lấy lời thoại.'}</div>
      <div className="hang-nut">
        <button className="nut on" onClick={() => copy(origText(v, ai))}><Icon name="copy" /> Copy content gốc</button>
        <a className="nut" target="_blank" rel="noreferrer" href={v.url}><Icon name="play" /> Xem trên TikTok</a>
      </div>
    </>
  );
}

function XaoLai({ id, vars, ban, hrefOf }: { id: string; vars: ReturnType<typeof variants>; ban: number; hrefOf: (j: number) => string }) {
  const { data } = useData();
  const { copy } = useToast();
  if (!vars.length) return <div className="trong">Chưa có bản xào lại cho video này. Tác vụ buổi sáng sẽ viết 5–10 bản cho mỗi video THẮNG / ĐANG NỔ mới.</div>;
  return (
    <>
      <div className="hang-nut" style={{ marginTop: 0, alignItems: 'center' }}>
        <span className="mo nho">{vars.length} content xào lại từ chính nội dung video này — chọn một bản:</span>
        <button className="nut" style={{ marginLeft: 'auto' }} onClick={() => copy(allVariantsText(data!.promptCfg, vars))}><Icon name="copy" /> Copy tất cả</button>
      </div>
      <VariantPicker list={vars} idx={ban} hrefOf={hrefOf} />
      <ScriptView key={`${id}-${ban}`} kb={vars[ban]} />
    </>
  );
}

type Goi = { product_id: string; ten: string; ly_do: string; p?: Product };
function SanPham({ gp, cart }: { gp: Goi[]; cart: (Product | { id: string; title: string })[] }) {
  const { analysis } = useDay();
  const coKb = new Set((analysis?.san_pham || []).map(s => s.product_id));
  const row = (p: Product | { id: string; title: string }, why?: string) => (
    <div className="gp" key={p.id + (why || '')}>
      <img src={imgP(p.id)} onError={hideOnError} alt="" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 13 }}>{p.title}</div>
        {why && <div className="ly-do" style={{ marginTop: 6 }}><Icon name="brain" /><span>{why}</span></div>}
        {'views' in p && <div className="sp-so"><Icon name="eye" /> <b>{fmt(p.views)}</b> · <b>{p.videos?.length || 0}</b> video · <b>{p.creatorCount || 0}</b> kênh · điểm <b>{p.score}</b></div>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <a className="nut" target="_blank" rel="noreferrer" href={`https://shop.tiktok.com/vn/pdp/${p.id}`}><Icon name="cart" /> Mở</a>
        {coKb.has(p.id) && <Link className="nut" to={`/kich-ban/${p.id}`}><Icon name="scroll" /> Kịch bản</Link>}
      </div>
    </div>
  );
  if (!gp.length && !cart.length) return <div className="trong">Video gốc không gắn giỏ và chưa có gợi ý.</div>;
  return (
    <>
      {gp.length > 0 && <div className="muc-ngan"><h5><Icon name="spark" /> AI gợi ý làm content này với</h5>
        {gp.map(g => g.p ? row(g.p, g.ly_do) : <div className="gp" key={g.product_id}><div><b>{g.ten}</b><div className="mo nho">{g.ly_do}</div></div></div>)}</div>}
      {cart.length > 0 && <div className="muc-ngan" style={{ marginTop: 14 }}><h5><Icon name="cart" /> Giỏ hàng của video gốc</h5>{cart.map(p => row(p))}</div>}
    </>
  );
}

/** ④ Làm lại y trang: cùng cảnh, cùng nhịp — prompt từng shot + voice + CapCut */
function LamLaiView({ L }: { L: LamLai }) {
  const { data } = useData();
  const { copy } = useToast();
  const pc = data!.promptCfg;
  const all = () => L.shots.map((s, i) => `=== SHOT ${i + 1} (${s.giay}) · ${s.ten}${s.ref ? ' · dùng ảnh sản phẩm thật' : ''} ===\n${fullPrompt(pc, s.prompt, s.ref)}`).join('\n\n');
  return (
    <>
      <div className="ly-do" style={{ marginTop: 0 }}><Icon name="brain" /><span><b>Vì sao thắng:</b> {L.vi_sao}</span></div>
      <div className="o-chu"><h5><Icon name="film" /> Bối cảnh gốc cần giữ</h5>{L.boi_canh}</div>
      {!!L.luu_y?.length && <div className="o-chu" style={{ whiteSpace: 'normal' }}><h5><Icon name="zap" /> Lưu ý</h5>{L.luu_y.map((x, i) => <div key={i} style={{ marginTop: 4 }}>• {x}</div>)}</div>}
      <div className="hang-nut">
        <button className="nut on" onClick={() => copy(all())}><Icon name="copy" /> Copy cả {L.shots.length} prompt</button>
        {L.product_id && <a className="nut" href={imgP(L.product_id)} download={`san-pham-${L.product_id}.jpg`}><Icon name="cart" /> Tải ảnh sản phẩm thật</a>}
        <button className="nut" onClick={() => copy(L.voice.kich_ban)}><Icon name="mic" /> Copy lời voice</button>
      </div>
      <div className="o-chu" style={{ whiteSpace: 'normal' }}>
        <h5><Icon name="film" /> Prompt từng shot · {L.shots.length} clip 5–8s, 9:16, video câm</h5>
        {L.shots.map((s, i) => (
          <div key={i} className="the-nho" style={{ marginTop: 8, padding: '10px 12px' }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
              <span className="chip tranh hud">SHOT {i + 1} · {s.giay}</span><b style={{ fontSize: 13 }}>{s.ten}</b>
              {s.ref ? <span className="chip vang"><Icon name="cart" /> Image-to-video: ảnh SP thật</span> : <span className="chip">Text-to-video</span>}
              <button className="nut" style={{ marginLeft: 'auto' }} onClick={() => copy(fullPrompt(pc, s.prompt, s.ref))}><Icon name="copy" /> Copy prompt</button>
            </div>
            {s.loi && <div className="mo nho" style={{ marginBottom: 6 }}><Icon name="mic" /> Lời gốc lúc này: “{s.loi}”</div>}
            <div className="terminal" style={{ maxHeight: 'none' }}>{s.prompt}</div>
            {s.ghi_chu && <div className="ly-do"><Icon name="brain" /><span>{s.ghi_chu}</span></div>}
          </div>
        ))}
        <div className="mo nho" style={{ marginTop: 8 }}>Khi copy, prompt tự ghép thêm phần <b>Style</b> (quay như thật bằng điện thoại) và <b>Avoid</b>.</div>
      </div>
      <div className="o-chu" style={{ whiteSpace: 'normal' }}>
        <h5><Icon name="mic" /> Voice · ElevenLabs</h5>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}><span className="chip tim">{L.voice.giong}</span>{L.voice.settings && <span className="chip hud">{L.voice.settings}</span>}</div>
        <div className="terminal" style={{ maxHeight: 'none' }}>{L.voice.kich_ban}</div>
      </div>
      {!!L.capcut?.length && <div className="o-chu" style={{ whiteSpace: 'normal' }}><h5><Icon name="type" /> Dựng trong CapCut</h5>{L.capcut.map((x, i) => <div key={i} style={{ marginTop: 4 }}>• {x}</div>)}</div>}
    </>
  );
}
