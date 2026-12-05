import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { useData, useDay } from '../lib/api';
import { hideOnError, imgP, ngaySearch } from '../lib/format';
import type { IconName } from '../lib/icons';
import { useToast } from '../lib/toast';
import type { Script } from '../lib/types';
import {
  XG_ST, dangDs, isRunning, useXuong, xgBo, xgDoiAnh, xgDung, xgKbs, xgKetNoi, xgLaiShot, xgLoad, xgLuuPrompt, xgNgat, xgPrompt,
  xgSp, xgStart, xgTaoLai, xgThem, xgUp, xgVid, xgVoice, type XgShot,
} from '../lib/xuong';

type Hop = { loai: 'key'; sau?: () => void } | { loai: 'prompt'; pid: string; d: string } | null;

/** /xuong — Xưởng video AI: sản phẩm win → Start → 6 video D1–D6, mỗi video 2 shot × 10s → ghép 20s */
export function Xuong() {
  const { data } = useData();
  const { day, analysis } = useDay();
  const xs = useXuong();
  const { toast } = useToast();
  const [hop, setHop] = useState<Hop>(null);
  useEffect(() => { void xgLoad(); }, []);
  if (!data) return null;

  const canKey = (fn: () => Promise<boolean>) => async () => { if (!(await fn())) setHop({ loai: 'key', sau: () => void fn() }); };
  const all = Object.values(xs.xg).flatMap(sp => dangDs().map(g => sp.videos?.[g.id] || { shots: [{ status: 'cho' }, { status: 'cho' }] as XgShot[] }));
  const xong = all.filter(v => 'final' in v && v.final).length;
  const chay = all.flatMap(v => v.shots).filter(isRunning).length;
  const cho = all.flatMap(v => v.shots).filter(s => s.status === 'hang').length;
  const cong: [string, string, string] = !xs.cong ? ['dich', 'Chưa mở', 'Mở DM AI Studio + bật Local API']
    : !xs.key ? ['vang', 'Chưa kết nối', 'Bấm để dán API key']
    : xs.cong.acc ? ['', 'Sẵn sàng', `${xs.cong.acc} tài khoản đã đăng nhập trong app`] : ['vang', 'Chưa đăng nhập', 'Đăng nhập Muse trong DM AI Studio'];
  const trong = new Set(Object.keys(xs.xg));
  const win = (analysis?.san_pham || []).filter(p => p.kich_ban?.length).sort((x, y) => x.hang - y.hang);
  const ds = Object.values(xs.xg).sort((a, b) => b.addedAt - a.addedAt);
  const them = async (pid: string) => { try { await xgThem(pid, day); toast('Đã đưa sản phẩm vào Xưởng'); } catch (e) { toast((e as Error).message); } };

  return (
    <section>
      <div className="tieu-trang"><div className="tren">Xưởng video AI · 6 dạng D1–D6 / sản phẩm</div><h1>Chọn sản phẩm win → Start → 6 video 20s</h1></div>
      <div className="hud-hang">
        <Hud icon="box" ten="Sản phẩm trong xưởng" gt={Object.keys(xs.xg).length} phu="mỗi sản phẩm 6 video" />
        <Hud icon="film" mau="xanh" ten="Video hoàn thành" gt={<>{xong}<small>/ {all.length}</small></>} phu="20s · đã ghép 2 shot" />
        <Hud icon="zap" mau="tim" ten="Shot đang tạo" gt={<>{chay}<small>+ {cho} chờ</small></>} phu={xs.bom ? 'đang gửi lần lượt…' : '10s / shot · 9:16'} />
        <Hud icon="plug" mau={cong[0]} ten="Công cụ tạo video" gt={<span style={{ fontSize: 20 }}>{cong[1]}</span>} phu={cong[2]} onClick={() => setHop({ loai: 'key' })} />
      </div>
      <div className="xg-luoi">
        <div className="panel xg-kho"><div className="panel-than">
          <div className="kb-nhom" style={{ marginTop: 2 }}>Sản phẩm win · {day ? `${day.slice(8)}/${day.slice(5, 7)}` : '—'} ({win.length})</div>
          {win.length ? win.map(p => (
            <div key={p.product_id} className="xg-muc">
              <img src={imgP(p.product_id)} onError={hideOnError} alt="" />
              <div style={{ minWidth: 0, flex: 1 }}><div className="t">{p.ten}</div><div className="s">#{p.hang} · {p.diem} điểm · {xgKbs(p).length} kịch bản</div></div>
              {trong.has(p.product_id) ? <span className="chip ta" title="Đã có trong xưởng"><Icon name="film" /></span>
                : <button className="nut" onClick={() => them(p.product_id)}>+ Thêm</button>}
            </div>
          )) : <div className="trong">Ngày này chưa có sản phẩm có kịch bản.</div>}
        </div></div>
        <div>
          <div className="loc-hang">
            <button className={`nut ${xs.anh ? 'on' : ''}`} onClick={xgDoiAnh} title="Cần DM AI Studio có Local API nhận image_paths"><Icon name="box" /> Ảnh sản phẩm → video: {xs.anh ? 'BẬT' : 'TẮT'}</button>
            <span className="mo nho">{xs.anh ? 'Gửi kèm ảnh sản phẩm thật; shot 2 đợi shot 1 xong rồi nối tiếp từ khung cuối.' : 'Đang chỉ gửi chữ — AI tự vẽ sản phẩm theo mô tả.'}</span>
          </div>
          {!xs.loaded ? <div className="trong">Đang tải Xưởng…</div> : ds.length ? ds.map(rec => {
            const pid = rec.product_id, sp = xgSp(pid, rec.day), kbs = xgKbs(sp), info = data.products.find(p => p.id === pid);
            const shots = kbs.flatMap(k => xgVid(pid, k.dang_id!).shots);
            const coFile = shots.filter(s => s.file).length, done = kbs.filter(k => xgVid(pid, k.dang_id!).final).length;
            const conLam = shots.some(s => !s.file && ['cho', 'loi'].includes(s.status));
            const dangChay = shots.some(s => ['hang', 'gui', 'dang', 'tai'].includes(s.status));
            return (
              <div key={pid} className="panel goc xg-sp vao">
                <div className="xg-dau">
                  <img src={imgP(pid)} onError={hideOnError} alt="" />
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div className="ten">{sp?.ten || info?.title || pid}</div>
                    <div className="tien"><span className="chip vang">{done}/{kbs.length} video</span><div className="thanh-tien"><b style={{ width: `${shots.length ? Math.round(coFile / shots.length * 100) : 0}%` }} /></div><span>{coFile}/{shots.length} shot</span></div>
                  </div>
                  <div className="hang-nut" style={{ marginTop: 0 }}>
                    {conLam && <button className="nut on" onClick={canKey(() => xgStart(pid))}><Icon name="play" /> {coFile || dangChay ? 'Tạo tiếp' : `Start · tạo ${kbs.length} video`}</button>}
                    {shots.some(s => s.status === 'hang') && <button className="nut" onClick={() => void xgDung(pid)}>Dừng</button>}
                    <a className="nut" target="_blank" rel="noreferrer" href={`https://shop.tiktok.com/vn/pdp/${pid}`}><Icon name="cart" /></a>
                    <button className="nut" title="Bỏ khỏi xưởng" onClick={async () => {
                      if (!confirm('Bỏ sản phẩm này khỏi Xưởng? (video đã tạo vẫn giữ trong dashboard/vid)')) return;
                      try { await xgBo(pid); } catch (e) { toast((e as Error).message); }
                    }}><Icon name="x" /></button>
                  </div>
                </div>
                {kbs.length ? <div className="xg-6">{kbs.map(k => <VideoCard key={k.dang_id} pid={pid} kb={k} sp={sp} canKey={canKey} onPrompt={() => setHop({ loai: 'prompt', pid, d: k.dang_id! })} />)}</div>
                  : <div className="panel-than"><div className="trong">Sản phẩm này chưa có 6 kịch bản D1–D6.</div></div>}
              </div>
            );
          }) : <div className="panel goc"><div className="panel-than"><div className="trong">Chọn sản phẩm win ở cột trái → <b>+ Thêm</b> → bấm <b>Start</b>: Xưởng tạo 6 video (D1–D6), mỗi video 2 shot × 10s rồi tự ghép thành 20s.</div></div></div>}
        </div>
      </div>
      {hop?.loai === 'key' && <KetNoi onClose={() => setHop(null)} sau={hop.sau} />}
      {hop?.loai === 'prompt' && <SuaPrompt pid={hop.pid} d={hop.d} onClose={() => setHop(null)} />}
    </section>
  );
}

function Hud({ icon, mau = '', ten, gt, phu, onClick }: { icon: IconName; mau?: string; ten: string; gt: ReactNode; phu: string; onClick?: () => void }) {
  return (
    <div className="panel o-hud vao" style={onClick ? { cursor: 'pointer' } : undefined} onClick={onClick} title={onClick ? 'Kết nối DM AI Studio' : undefined}>
      <div className="nhan"><span className={`bieu ${mau}`}><Icon name={icon} /></span>{ten}</div>
      <div className="gt">{gt}</div><div className="phu">{phu}</div>
    </div>
  );
}

/** 1 video (1 dạng D1–D6): xem trước, 2 shot với trạng thái / tiến độ, các nút */
function VideoCard({ pid, kb, sp, canKey, onPrompt }: { pid: string; kb: Script; sp: ReturnType<typeof xgSp>; canKey: (fn: () => Promise<boolean>) => () => void; onPrompt: () => void }) {
  const xs = useXuong();
  const { copy, toast } = useToast();
  const { search } = useLocation();
  const file = useRef<HTMLInputElement>(null);
  const [upShot, setUpShot] = useState(1);
  const d = kb.dang_id!;
  const v = xgVid(pid, d), sh = v.shots;
  const g = dangDs().find(x => x.id === d);
  const st = v.final ? 'xong' : sh.some(isRunning) ? 'dang' : sh.some(s => s.status === 'loi') ? 'loi' : sh.some(s => s.status === 'hang') ? 'cho' : sh.some(s => s.file) ? 'dang' : '';
  const moc = ({ xong: ['thang', 'XONG'], dang: ['cho', 'ĐANG TẠO'], loi: ['thua', 'LỖI'], cho: ['no', 'CHỜ'] } as Record<string, [string, string]>)[st];
  const pct = Math.round(sh.reduce((a, s) => a + (s.file ? 100 : s.progress || 0), 0) / 2);
  const preview = v.final || sh.find(s => s.file)?.file;
  const img = imgP(pid);
  const kbIdx = Math.max(0, (sp?.kich_ban || []).findIndex(k => k.dang_id === d));
  const chonFile = (s: number) => { setUpShot(s); file.current?.click(); };

  return (
    <div className={`xg-vd ${st}`}>
      <div className="xg-man">
        {preview ? <video src={`/${preview}?t=${v.finalAt || sh[0].at || 0}`} controls playsInline preload="metadata" poster={img} />
          : <><img src={img} onError={hideOnError} alt="" /><div className="giua"><b>{st ? pct + '%' : '2 × 10s'}</b><span>{st === 'cho' ? 'đang xếp hàng' : st ? 'đang tạo shot' : 'chưa tạo'}</span></div></>}
        <div className="goc-trai"><span className="chip ta hud">{d}</span><span className="chip">{g?.ten || kb.dang || ''}</span></div>
        {moc && <i className={`dau-moc ${moc[0]}`}>{moc[1]}</i>}
      </div>
      <div className="xg-noi">
        <b title={kb.ten}>{kb.ten}</b>
        {sh.map((s, i) => {
          let [t, c] = XG_ST[s.status] || XG_ST.cho;
          if (xs.anh && i === 1 && s.status === 'hang' && !sh[0].file) t = 'Chờ shot 1';
          const chay = isRunning(s);
          return (
            <div key={i} className="xg-shot">
              <div className="d">SHOT {i + 1} · {i ? '10–20S' : '0–10S'}<span className={`chip ${c}`}>{t}{s.status === 'dang' && s.progress ? ' ' + s.progress + '%' : ''}</span></div>
              <div className={`thanh-tien ${chay ? 'chay' : ''}`}><b style={{ width: `${s.file ? 100 : chay ? Math.max(8, s.progress || 0) : 0}%` }} /></div>
              {s.error && <div className="loi">{s.error}</div>}
              <div className="nho-nut">
                <button className="nut" title="Copy prompt shot này" onClick={() => copy(xgPrompt(pid, kb, (i + 1) as 1 | 2))}><Icon name="copy" /> Prompt</button>
                <button className="nut" title="Tải file shot đã tạo ở công cụ khác" onClick={() => chonFile(i + 1)}><Icon name="save" /> Tải lên</button>
                {s.status === 'loi' ? <button className="nut" onClick={canKey(() => xgLaiShot(pid, d, i + 1))}><Icon name="zap" /> Thử lại</button>
                  : s.file ? <button className="nut" onClick={() => { if (confirm(`Tạo lại shot ${i + 1} của ${d}? File cũ sẽ bị thay khi có bản mới.`)) canKey(() => xgTaoLai(pid, d, i + 1))(); }}><Icon name="zap" /> Tạo lại</button> : null}
              </div>
            </div>
          );
        })}
        {v.ghepLoi && <div className="loi nho" style={{ color: '#ff8a87' }}>{v.ghepLoi}</div>}
        <div className="xg-chan">
          {!st && !sh.some(s => s.file) && <button className="nut on" title="Chỉ tạo video này (2 shot) để xem trước chất lượng" onClick={canKey(() => xgStart(pid, d))}><Icon name="play" /> Tạo thử</button>}
          {v.final && <a className="nut on" href={`/${v.final}`} download={`tet-nha-minh-${pid}-${d}.mp4`}><Icon name="save" /> Tải video</a>}
          <button className="nut" onClick={() => copy(xgVoice(kb))}><Icon name="mic" /> Lời voice</button>
          <button className="nut" onClick={onPrompt}><Icon name="type" /> Sửa prompt</button>
          <Link className="nut" title="Xem kịch bản đầy đủ" to={`/kich-ban/${pid}${kbIdx ? `/ban-${kbIdx + 1}` : ''}${ngaySearch(search)}`}><Icon name="scroll" /></Link>
        </div>
      </div>
      <input ref={file} type="file" accept="video/mp4,video/quicktime,video/webm" hidden onChange={async e => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (!f) return;
        toast('Đang tải shot ' + upShot + ' lên…');
        try { await xgUp(pid, d, upShot, f); } catch (err) { toast((err as Error).message); }
      }} />
    </div>
  );
}

function KetNoi({ onClose, sau }: { onClose: () => void; sau?: () => void }) {
  const xs = useXuong();
  const { toast } = useToast();
  const [k, setK] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <Dialog title="Kết nối DM AI Studio" onClose={onClose} width={620}>
      <form className="xg-bang" onSubmit={async e => {
        e.preventDefault();
        setMsg('Đang kiểm tra…');
        try { await xgKetNoi(k.trim()); onClose(); toast('Đã kết nối DM AI Studio'); sau?.(); }
        catch (err) { setMsg((err as Error).message); }
      }}>
        <div className="mo">Mở DM AI Studio trên máy → <b>Local API</b> → <b>Copy API key</b> → dán vào đây. Key chỉ giữ trong tab này, đóng tab là quên.</div>
        <label>API key<input type="password" autoComplete="off" spellCheck={false} required value={k} onChange={e => setK(e.target.value)} /></label>
        <div className="mo nho">{msg}</div>
        <div className="hang-nut">
          <button className="nut on" type="submit"><Icon name="plug" /> Kết nối</button>
          {xs.key && <button className="nut" type="button" onClick={() => { xgNgat(); onClose(); }}>Ngắt kết nối</button>}
        </div>
      </form>
    </Dialog>
  );
}

function SuaPrompt({ pid, d, onClose }: { pid: string; d: string; onClose: () => void }) {
  const xs = useXuong();
  const { copy, toast } = useToast();
  const kb = xgKbs(xgSp(pid, xs.xg[pid]?.day)).find(k => k.dang_id === d);
  const [p1, setP1] = useState(() => (kb ? xgPrompt(pid, kb, 1) : ''));
  const [p2, setP2] = useState(() => (kb ? xgPrompt(pid, kb, 2) : ''));
  const luu = async (a: string, b: string) => { try { await xgLuuPrompt(pid, d, a, b); onClose(); toast('Đã lưu prompt'); } catch (e) { toast((e as Error).message); } };
  return (
    <Dialog title={`Prompt ${d} · ${kb?.ten || ''}`} onClose={onClose}>
      <form className="xg-bang" onSubmit={e => { e.preventDefault(); void luu(p1.trim(), p2.trim()); }}>
        <label>Shot 1 · 0–10s<textarea rows={11} value={p1} onChange={e => setP1(e.target.value)} /></label>
        <label>Shot 2 · 10–20s<textarea rows={11} value={p2} onChange={e => setP2(e.target.value)} /></label>
        <div className="hang-nut">
          <button className="nut on" type="submit"><Icon name="save" /> Lưu prompt</button>
          <button className="nut" type="button" onClick={() => void luu('', '')}>Về prompt tự động</button>
          <button className="nut" type="button" onClick={() => copy(p1)}><Icon name="copy" /> Copy shot 1</button>
          <button className="nut" type="button" onClick={() => copy(p2)}><Icon name="copy" /> Copy shot 2</button>
        </div>
        <div className="mo nho">Shot nào đã có file thì sửa prompt không ảnh hưởng; bấm "Tạo lại" ở shot đó nếu muốn tạo lại.</div>
      </form>
    </Dialog>
  );
}
