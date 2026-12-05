import { useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { Icon } from '../components/Icon';
import { useData } from '../lib/api';
import { age, ddmm, fmt, hideOnError, imgP, imgV, ngaySearch, tagCls } from '../lib/format';
import { useHuyYeuCau, useYeuCau } from '../lib/mutate';
import { anhPrompt, dongPrompt } from '../lib/prompt';
import { useToast } from '../lib/toast';
import type { AnalysedProduct, PromptSp, Video } from '../lib/types';

const DU_KHUNG = 16;   // ít hơn = chưa có khung hình dày (2 ảnh/giây) → extension sẽ chụp

/** /san-pham/<id>?video=<id mẫu> — chi tiết sản phẩm, chọn video mẫu → gửi Claude viết prompt giống video mẫu */
export function SanPhamCT() {
  const { id = '' } = useParams();
  const { data, idx } = useData();
  const [sp, setSp] = useSearchParams();
  const loc = useLocation();
  const { toast } = useToast();
  const gui = useYeuCau();
  const huy = useHuyYeuCau();
  const [ghiChu, setGhiChu] = useState('');
  const q = ngaySearch(loc.search);

  const an = useMemo(() => {   // bản phân tích mới nhất có sản phẩm này
    for (const d of idx?.days || []) { const p = data?.analyses[d]?.san_pham?.find(x => x.product_id === id); if (p) return { ...p, ngay: d } as AnalysedProduct & { ngay: string }; }
    return null;
  }, [data, idx, id]);
  const vids = useMemo(() => {
    const p = idx?.pById[id];
    const rank = (v: Video) => (v.tag === 'THẮNG' || v.tag === 'ĐANG NỔ' ? 1e12 : 0) + v.views;
    return (p?.videos || []).map(v => idx!.vById[v]).filter(Boolean).sort((a, b) => rank(b) - rank(a));
  }, [idx, id]);
  if (!data || !idx) return null;
  const p = idx.pById[id];
  if (!p) return <div className="trong">Không có sản phẩm này trong kho. <Link to={'/san-pham' + q}>← Về danh sách sản phẩm</Link></div>;

  const chon = sp.get('video') || '';
  const v = idx.vById[chon];
  const setChon = (vid: string) => setSp(s => { if (vid) s.set('video', vid); else s.delete('video'); return s; }, { replace: true });
  const cho = data.yeuCau.filter(y => y.product_id === id && !Object.values(data.promptSp).some(k => k.yeu_cau_id === y.id));
  const kqs = Object.values(data.promptSp).filter(k => k.product_id === id).sort((a, b) => b.ngay.localeCompare(a.ngay));
  const kq = (chon && data.promptSp[`${id}__${chon}`]) || (!chon ? kqs[0] : undefined);
  const l = idx.lineById[an?.tuyen || p.line || ''];
  const nc = an?.nghien_cuu as Record<string, string> | undefined;

  const guiYeuCau = async () => {
    if (!v) return;
    try { await gui.mutateAsync({ product_id: id, video_id: v.id, ghi_chu: ghiChu.trim() || undefined }); setGhiChu(''); toast('Đã gửi — Claude sẽ viết prompt ở lượt xử lý tới'); }
    catch (e) { toast((e as Error).message); }
  };

  return (
    <section>
      <div className="tieu-trang"><div className="tren"><Link to={'/san-pham' + q} style={{ color: 'inherit' }}>Sản phẩm</Link> · chi tiết</div><h1>{an?.ten || p.title}</h1></div>
      <div className="kb-luoi">
        {/* ---- cột trái: sản phẩm ---- */}
        <div className="panel sp-the goc">
          <a href={imgP(id)} target="_blank" rel="noreferrer"><img src={imgP(id)} onError={hideOnError} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 12, border: '1px solid var(--vien)', background: '#0b1220' }} /></a>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
            {an && <span className="chip vang">#{an.hang} · {an.ngay.slice(8)}/{an.ngay.slice(5, 7)}</span>}
            {l && <span className="chip" style={{ color: l.mau }}>#{l.ten}</span>}
            <span style={{ marginLeft: 'auto' }} className="diem">{an?.diem ?? p.score}<small> ĐIỂM</small></span>
          </div>
          {an?.ten && an.ten !== p.title && <div className="mo nho" style={{ marginTop: 6 }}>{p.title}</div>}
          <div className="sp-so" style={{ marginTop: 8 }}>
            <span><Icon name="eye" /> <b>{fmt(p.views)}</b></span>
            <span><Icon name="film" /> <b>{p.videos.length}</b> video</span>
            <span><b>{p.creatorCount}</b> kênh</span>
            <span style={{ color: 'var(--tot)' }}><Icon name="trophy" /> <b style={{ color: 'var(--tot)' }}>{p.wins + p.booming}</b> thắng</span>
          </div>
          {an && <div className="ly-do"><Icon name="brain" /><span>{an.ly_do}</span></div>}
          {nc && <div className="o-chu" style={{ whiteSpace: 'normal' }}><h5><Icon name="brain" /> Nghiên cứu sản phẩm</h5>
            {[['la_gi', 'Là gì'], ['cho_ai', 'Cho ai'], ['khoanh_khac_tet', 'Khoảnh khắc Tết'], ['diem_an_tien', 'Điểm ăn tiền'], ['hinh_dang_en', 'Hình dáng (cho AI)']]
              .filter(([k]) => nc[k]).map(([k, t]) => <div key={k} style={{ marginTop: 4 }}><b>{t}:</b> {nc[k]}</div>)}</div>}
          <div className="hang-nut">
            <a className="nut" href={`https://shop.tiktok.com/vn/pdp/${id}`} target="_blank" rel="noreferrer"><Icon name="cart" /> Mở sản phẩm</a>
            <a className="nut" href={imgP(id)} download={`san-pham-${id}.jpg`}><Icon name="save" /> Tải ảnh thật</a>
            {an && <Link className="nut" to={`/kich-ban/${id}${q}`}><Icon name="scroll" /> {an.kich_ban.length} kịch bản</Link>}
          </div>
        </div>

        {/* ---- cột phải: chọn video mẫu → yêu cầu → prompt ---- */}
        <div>
          <div className="panel goc"><div className="panel-than">
            <div className="kb-nhom" style={{ marginTop: 0 }}><Icon name="film" /> Chọn video mẫu muốn làm giống ({vids.length})</div>
            <div className="tg-tran">
              {vids.map(x => (
                <div key={x.id} className={`tran-the ${tagCls(x.tag)}`} style={chon === x.id ? { borderColor: 'var(--vang)', boxShadow: '0 0 0 1px var(--vang)' } : undefined} onClick={() => setChon(chon === x.id ? '' : x.id)} title={x.desc}>
                  <div className="tran-anh">
                    <img src={imgV(x.id)} loading="lazy" onError={hideOnError} alt="" />
                    <span className={`dau-moc ${tagCls(x.tag)}`}>{x.tag}</span>
                    <div className="goc-trai">
                      {chon === x.id && <span className="chip vang"><Icon name="spark" /> Đã chọn</span>}
                      {(x.frames || 0) >= DU_KHUNG ? <span className="chip xanh"><Icon name="film" /> {x.frames} khung</span> : <span className="chip">chưa có khung hình</span>}
                      {data.promptSp[`${id}__${x.id}`] && <span className="chip ta"><Icon name="type" /> có prompt</span>}
                    </div>
                  </div>
                  <div className="tran-noi">
                    <b>{x.desc || '(không caption)'}</b>
                    <div className="tran-meta"><span><Icon name="eye" />{fmt(x.views)}</span><span><Icon name="clock" />{x.duration}s · {ddmm(x.createTime)} · {age(x.ageH)}</span></div>
                    <div className="tran-chan"><span className="chip">@{x.author}</span>
                      <Link className="chip" to={{ pathname: `/video/${x.id}`, search: q }} state={{ bg: loc }} onClick={e => e.stopPropagation()}><Icon name="play" /> Xem</Link></div>
                  </div>
                </div>
              ))}
            </div>
          </div></div>

          {v && <div className="panel goc" style={{ marginTop: 16 }}><div className="panel-than">
            <div className="kb-nhom" style={{ marginTop: 0 }}><Icon name="spark" /> Tạo prompt giống video @{v.author} · {v.duration}s</div>
            {(v.frames || 0) < DU_KHUNG && <div className="ly-do" style={{ marginTop: 0 }}><Icon name="zap" /><span>Video này <b>chưa có khung hình</b> 2 ảnh/giây. Mở video trong Chrome đã đăng nhập TikTok (để tab yên ~30 giây) — extension tự chụp. Không có khung hình thì Claude chỉ dựa ảnh bìa + lời thoại, cử chỉ sẽ kém sát.
              {' '}<a href={v.url} target="_blank" rel="noreferrer">Mở video trên TikTok ↗</a></span></div>}
            <label className="mo nho" style={{ display: 'block', marginTop: 8 }}>Ghi chú cho Claude (tuỳ chọn): người nói, bối cảnh, điều muốn khác…
              <textarea rows={2} value={ghiChu} onChange={e => setGhiChu(e.target.value)} placeholder="VD: người cầm là mẹ, bối cảnh phòng khách có mâm ngũ quả" style={{ width: '100%', marginTop: 4 }} /></label>
            <div className="hang-nut">
              <button className="nut on" disabled={gui.isPending} onClick={guiYeuCau}><Icon name="spark" /> {data.promptSp[`${id}__${v.id}`] ? 'Yêu cầu viết lại prompt' : 'Gửi yêu cầu tạo prompt'}</button>
              <span className="mo nho">Claude viết theo lượt: tác vụ 6h sáng, hoặc nhắn Claude "xử lý yêu cầu prompt".</span>
            </div>
          </div></div>}

          {cho.length > 0 && <div className="panel" style={{ marginTop: 16 }}><div className="panel-than">
            <div className="kb-nhom" style={{ marginTop: 0 }}><Icon name="clock" /> Đang chờ Claude ({cho.length})</div>
            {cho.map(y => (
              <div key={y.id} className="kb-muc" style={{ cursor: 'default' }}>
                <img src={imgV(y.video_id)} onError={hideOnError} alt="" />
                <div style={{ flex: 1, minWidth: 0 }}><div className="t">Video mẫu {y.video_id}</div><div className="s">gửi {new Date(y.at).toLocaleString('vi-VN')}{y.ghi_chu ? ' · ' + y.ghi_chu : ''}</div></div>
                <span className="chip cho">CHỜ CLAUDE</span>
                <button className="nut" title="Huỷ yêu cầu" onClick={() => huy.mutate(y.id)}><Icon name="x" /></button>
              </div>
            ))}
          </div></div>}

          {kq ? <KetQua k={kq} /> : kqs.length > 0 && !chon ? null
            : kqs.length > 0 && <div className="mo nho" style={{ marginTop: 12 }}>Sản phẩm này đã có prompt theo {kqs.length} video mẫu khác: {kqs.map(k => <a key={k.video_id} href={`?video=${k.video_id}`} onClick={e => { e.preventDefault(); setChon(k.video_id); }} style={{ marginRight: 8 }}>{k.video_id}</a>)}</div>}
        </div>
      </div>
    </section>
  );
}

/** Prompt từng shot: khung hình video mẫu ↔ ảnh khung đầu (bước 1) ↔ chuyển động (bước 2) */
function KetQua({ k }: { k: PromptSp }) {
  const { data } = useData();
  const { copy } = useToast();
  const pc = data!.promptCfg;
  const khung = (n: number) => `/img/f/${k.video_id}/${n}.jpg`;
  const tatCa = () => k.shots.map((s, i) => `===== SHOT ${i + 1} (${s.giay}) · ${s.ten} =====\n[BƯỚC 1 · ẢNH KHUNG ĐẦU${s.ref ? ' · đính kèm ảnh sản phẩm thật' : ''}]\n${anhPrompt(pc, s)}\n\n[BƯỚC 2 · ẢNH → VIDEO]\n${dongPrompt(pc, s)}`).join('\n\n');
  return (
    <div className="panel goc" style={{ marginTop: 16 }}><div className="panel-than">
      <div className="kb-nhom" style={{ marginTop: 0 }}><Icon name="type" /> Prompt giống video mẫu {k.video_id} · viết {k.ngay.slice(8, 10)}/{k.ngay.slice(5, 7)}</div>
      <div className="ly-do" style={{ marginTop: 0 }}><Icon name="brain" /><span>{k.tom_tat}</span></div>
      <div className="o-chu"><h5><Icon name="film" /> Bối cảnh giữ theo video mẫu</h5>{k.boi_canh}</div>
      <div className="o-chu"><h5><Icon name="cart" /> Sản phẩm (AI phải vẽ đúng)</h5>{k.san_pham.hinh_dang_en}
        {!!k.san_pham.anh?.length && <div className="khung-hinh">{k.san_pham.anh.map(a => <a key={a} href={'/' + a} target="_blank" rel="noreferrer" download><img src={'/' + a} onError={hideOnError} alt="" style={{ aspectRatio: '1' }} /></a>)}</div>}</div>
      {!!k.luu_y?.length && <div className="o-chu" style={{ whiteSpace: 'normal' }}><h5><Icon name="zap" /> Lưu ý</h5>{k.luu_y.map((x, i) => <div key={i} style={{ marginTop: 4 }}>• {x}</div>)}</div>}
      <div className="hang-nut">
        <button className="nut on" onClick={() => copy(tatCa())}><Icon name="copy" /> Copy cả {k.shots.length} shot</button>
        <button className="nut" onClick={() => copy(k.voice.kich_ban)}><Icon name="mic" /> Copy lời voice</button>
      </div>
      <div className="mo nho" style={{ marginTop: 8 }}>Cách dùng: <b>Bước 1</b> tạo ảnh khung đầu (đính kèm ảnh sản phẩm thật) → <b>Bước 2</b> đưa ảnh đó vào chế độ ảnh → video với prompt chuyển động. Ảnh khóa bố cục + sản phẩm, prompt chỉ lo cử chỉ.</div>
      {k.shots.map((s, i) => (
        <div key={i} className="the-nho" style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
            <span className="chip tranh hud">SHOT {i + 1} · {s.giay}</span><b style={{ fontSize: 13 }}>{s.ten}</b>
            {s.ref && <span className="chip vang"><Icon name="cart" /> kèm ảnh SP thật</span>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(120px,190px) minmax(0,1fr)', gap: 12 }}>
            <div>
              <div className="mo nho">Video mẫu lúc này</div>
              {s.mau?.length ? <div className="khung-hinh" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}>{s.mau.map(n => <a key={n} href={khung(n)} target="_blank" rel="noreferrer"><img src={khung(n)} onError={hideOnError} alt="" /></a>)}</div>
                : <div className="mo nho" style={{ marginTop: 6 }}>(chưa có khung hình)</div>}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="mo nho"><b>Bước 1 · Ảnh khung đầu</b></span><button className="nut" style={{ marginLeft: 'auto' }} onClick={() => copy(anhPrompt(pc, s))}><Icon name="copy" /> Copy</button></div>
              <div className="terminal" style={{ maxHeight: 'none', marginTop: 4 }}>{s.khung_dau}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}><span className="mo nho"><b>Bước 2 · Chuyển động</b></span><button className="nut" style={{ marginLeft: 'auto' }} onClick={() => copy(dongPrompt(pc, s))}><Icon name="copy" /> Copy</button></div>
              <div className="terminal" style={{ maxHeight: 'none', marginTop: 4 }}>{s.chuyen_dong}{s.khung_cuoi ? `\nEnd frame: ${s.khung_cuoi}` : ''}</div>
              {(s.loi || s.chu) && <div className="mo nho" style={{ marginTop: 6 }}>{s.loi && <><Icon name="mic" /> “{s.loi}” </>}{s.chu && <><Icon name="type" /> Chữ CapCut: {s.chu}</>}</div>}
              {s.ghi_chu && <div className="ly-do"><Icon name="brain" /><span>{s.ghi_chu}</span></div>}
            </div>
          </div>
        </div>
      ))}
      <div className="o-chu" style={{ whiteSpace: 'normal' }}>
        <h5><Icon name="mic" /> Voice · ElevenLabs</h5>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}><span className="chip tim">{k.voice.giong}</span>{k.voice.settings && <span className="chip hud">{k.voice.settings}</span>}</div>
        <div className="terminal" style={{ maxHeight: 'none' }}>{k.voice.kich_ban}</div>
      </div>
      {!!k.capcut?.length && <div className="o-chu" style={{ whiteSpace: 'normal' }}><h5><Icon name="type" /> Dựng trong CapCut</h5>{k.capcut.map((x, i) => <div key={i} style={{ marginTop: 4 }}>• {x}</div>)}</div>}
    </div></div>
  );
}
