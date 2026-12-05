import { useMemo, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Icon } from '../components/Icon';
import { VideoCard } from '../components/VideoCard';
import { variants, vtAI } from '../lib/analysis';
import { useData, useDay } from '../lib/api';
import { age, fmt, ngaySearch, tagCls } from '../lib/format';
import type { IconName } from '../lib/icons';
import type { Line, Product } from '../lib/types';

type LineStat = Line & { n: number; views: number; wins: number; prods: Product[] };

/** / — Chiến trường: chỉ số, bản đồ tuyến, video thắng, tóm tắt sáng, tin chiến sự */
export function ChienTruong() {
  const { data, idx } = useData();
  const { day, analysis: a } = useDay();
  const loc = useLocation();
  const q = ngaySearch(loc.search);

  const soBan = useMemo(() => {   // số bản xào theo video (dùng cho thẻ + sắp xếp)
    const m: Record<string, number> = {};
    if (data && idx) for (const v of data.videos) m[v.id] = variants(vtAI(data, idx.days, day, v.id)).length;
    return m;
  }, [data, idx, day]);

  const stats: LineStat[] = useMemo(() => !data ? [] : data.lines.map(l => {
    const lv = data.videos.filter(v => v.line === l.id);
    return { ...l, n: lv.length, views: lv.reduce((s, v) => s + v.views, 0), wins: lv.filter(v => v.tag === 'THẮNG' || v.tag === 'ĐANG NỔ').length,
      prods: data.products.filter(p => p.line === l.id) };
  }), [data]);

  if (!data || !idx) return null;
  const vs = data.videos;
  const c = (t: string) => vs.filter(v => v.tag === t).length;
  const wins = c('THẮNG'), boom = c('ĐANG NỔ'), wait = c('CHỜ 48H');
  const nBT = (a?.video_thang || []).reduce((s, x) => s + variants(x).length, 0);
  const nKB = a ? a.san_pham.reduce((s, p) => s + (p.kich_ban || []).length, 0) + (a.video_keo_view || []).length : 0;
  const winners = vs.filter(v => v.tag === 'THẮNG' || v.tag === 'ĐANG NỔ').sort((x, y) => soBan[y.id] - soBan[x.id] || y.views - x.views);
  const fast = vs.filter(v => v.ageH <= 24 * 7).sort((x, y) => y.viewsPerHour - x.viewsPerHour).slice(0, 8);
  const maxN = Math.max(1, ...stats.map(s => s.n));
  const tuyenHref = (id: string) => `/chien-tich?tuyen=${id}${q ? '&' + q.slice(1) : ''}`;

  return (
    <section>
      <div className="tieu-trang"><div className="tren">Bản đồ kênh sống</div><h1>{data.lines.length} tuyến nội dung · {data.products.length} sản phẩm · {wins + boom} video thắng</h1></div>
      <div className="hud-hang">
        <Kpi icon="film" ten="Video đã quét" gt={vs.length} phu={`${vs.filter(v => v.ageH <= 24).length} video đăng trong 24h`} />
        <Kpi icon="trophy" mau="vang" ten="Video thắng" gt={<>{wins}<small>+{boom} đang nổ</small></>} phu={`${wait} video đang chờ 48h`} />
        <Kpi icon="box" mau="xanh" ten="Sản phẩm phát hiện" gt={data.products.length} phu={`${data.products.filter(p => p.wins || p.booming).length} sản phẩm có video thắng`} />
        <Kpi icon="spark" mau="tim" ten="Content xào lại" gt={<>{nBT}<small>bản</small></>}
          phu={`từ ${(a?.video_thang || []).filter(x => variants(x).length).length} video thắng · ngày ${day ? day.slice(8) + '/' + day.slice(5, 7) : '—'}`} />
        <Kpi icon="scroll" mau="dich" ten="Kịch bản sản phẩm" gt={<>{nKB}<small>/ {a ? a.san_pham.length : 0} sp</small></>} phu={a ? 'gắn giỏ + kéo view' : 'chưa có bản phân tích'} />
      </div>

      <div className="luoi mb">
        <div className="panel goc">
          <div className="panel-dau"><h2><Icon name="map" />Bản đồ tuyến nội dung</h2><span className="phu">cỡ vòng = tổng view · số đỏ = video thắng · chấm = sản phẩm (xanh: đã có kịch bản) · bấm để lọc</span></div>
          <div className="panel-than"><BanDo stats={stats} scripted={new Set((a?.san_pham || []).map(p => p.product_id))} hrefOf={tuyenHref} /></div>
        </div>
        <div className="panel goc xanh">
          <div className="panel-dau"><h2><Icon name="layers" />Tuyến nội dung</h2><span className="phu">video đã quét · thắng</span></div>
          <div className="panel-than tuyen-ds">
            {stats.map(l => (
              <Link key={l.id} className="tuyen" to={tuyenHref(l.id)} style={{ color: 'inherit', textDecoration: 'none' }}>
                <span className="cham" style={{ background: l.mau, boxShadow: `0 0 10px ${l.mau}` }} />
                <div className="ten">{l.ten}<div className="thanh-tien"><b style={{ width: `${l.n / maxN * 100}%`, background: l.mau, boxShadow: 'none' }} /></div></div>
                {l.wins > 0 && <span className="chip tot">{l.wins} thắng</span>}<span className="so">{l.n}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="panel goc mb">
        <div className="panel-dau"><h2><Icon name="trophy" />Chiến tích · video thắng</h2><span className="phu">bấm video → nội dung gốc → các bản xào lại → sản phẩm gợi ý</span></div>
        <div className="panel-than"><div className="tg-tran">
          {winners.length ? winners.map(v => <VideoCard key={v.id} v={v} line={v.line ? idx.lineById[v.line] : undefined} soBan={soBan[v.id]} lamLai={!!data.lamLai[v.id]} />)
            : <div className="trong">Chưa có video thắng.</div>}
        </div></div>
      </div>

      <div className="luoi2">
        <div className="panel goc tim">
          <div className="panel-dau"><h2><Icon name="brain" />Tóm tắt sáng nay</h2></div>
          <div className="panel-than md">
            {a ? <><p>{a.tom_tat}</p><ul>{(a.nhan_dinh || []).map((x, i) => <li key={i}>{x}</li>)}</ul></>
              : <div className="trong">Chưa có bản phân tích. Tác vụ buổi sáng sẽ tạo bản đầu tiên.</div>}
          </div>
        </div>
        <div className="panel goc dich">
          <div className="panel-dau"><h2><Icon name="zap" />Tin chiến sự</h2><span className="phu">tăng nhanh nhất 7 ngày</span></div>
          <div className="panel-than"><div className="tran-ds">
            {fast.map(v => {
              const ln = v.line ? idx.lineById[v.line] : undefined;
              return (
                <Link key={v.id} className={`tran ${tagCls(v.tag)}`} to={{ pathname: `/video/${v.id}`, search: q }} state={{ bg: loc }} style={{ color: 'inherit', textDecoration: 'none' }}>
                  <div className="nut-t"><Icon name={v.tag === 'THUA' ? 'x' : v.tag === 'THẮNG' ? 'trophy' : 'flame'} /></div>
                  <div className="the-t">
                    <div className="dau-t"><span className="delta len">+{fmt(v.viewsPerHour)}/giờ</span><span className="luc">@{v.author} · {age(v.ageH)}</span></div>
                    <span className={`dau-moc ${tagCls(v.tag)}`}>{v.tag}</span>
                    <div className="noi">{v.desc || '(không caption)'}</div>
                    <div className="chan-t"><Icon name="eye" /> {fmt(v.views)} <span className="chip" style={{ color: ln?.mau }}>{ln?.ten || ''}</span></div>
                  </div>
                </Link>
              );
            })}
          </div></div>
        </div>
      </div>
    </section>
  );
}

function Kpi({ icon, mau = '', ten, gt, phu }: { icon: IconName; mau?: string; ten: string; gt: ReactNode; phu: string }) {
  return (
    <div className={`panel o-hud goc ${mau}`}>
      <div className="nhan"><span className={`bieu ${mau}`}><Icon name={icon} /></span>{ten}</div>
      <div className="gt">{gt}</div>
      <div className="phu">{phu}</div>
    </div>
  );
}

/** Bản đồ vòng tròn: mỗi tuyến 1 nút (cỡ = tổng view), chấm nhỏ = sản phẩm, số đỏ = video thắng. Bấm → Chiến tích lọc tuyến. */
function BanDo({ stats, scripted, hrefOf }: { stats: LineStat[]; scripted: Set<string>; hrefOf: (id: string) => string }) {
  const nav = useNavigate();
  const W = 900, H = 480, cx = W / 2, cy = H / 2, R = 180, maxV = Math.max(1, ...stats.map(s => s.views));
  const nodes = stats.map((s, i) => {
    const ang = -Math.PI / 2 + i * 2 * Math.PI / stats.length;
    return { ...s, x: cx + R * Math.cos(ang), y: cy + R * Math.sin(ang), r: 18 + Math.sqrt(s.views / maxV) * 30, ang, k: Math.sqrt(s.views / maxV) };
  });
  return (
    <svg id="map" viewBox={`0 0 ${W} ${H}`}>
      <defs><radialGradient id="g"><stop offset="0" stopColor="#2ee6c5" stopOpacity=".14" /><stop offset="1" stopColor="#060a12" stopOpacity="0" /></radialGradient></defs>
      <circle cx={cx} cy={cy} r={235} fill="url(#g)" />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(125,160,215,.12)" strokeDasharray="3 6" />
      <circle cx={cx} cy={cy} r={R * 0.55} fill="none" stroke="rgba(125,160,215,.08)" />
      {nodes.map(n => <line key={'l' + n.id} x1={cx} y1={cy} x2={n.x} y2={n.y} stroke={n.mau} strokeOpacity={0.2 + 0.5 * n.k} strokeWidth={1 + 3 * n.k} />)}
      {nodes.map(n => (
        <g key={n.id}>
          {n.prods.slice(0, 10).map((p, j) => {
            const a2 = n.ang + (j - 4.5) * 0.11, rr = n.r + 13 + (j % 2) * 7;
            return <circle key={p.id} cx={n.x + rr * Math.cos(a2)} cy={n.y + rr * Math.sin(a2)} r={3} fill={scripted.has(p.id) ? '#2ee6c5' : '#5c6c86'} />;
          })}
          <g className="nd" style={{ cursor: 'pointer' }} onClick={() => nav(hrefOf(n.id))}>
            <circle cx={n.x} cy={n.y} r={n.r + 5} fill="none" stroke={n.mau} strokeOpacity=".35" />
            <circle cx={n.x} cy={n.y} r={n.r} fill={n.mau} fillOpacity=".92" />
            <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#060a12">{fmt(n.views)}</text>
            <text x={n.x} y={n.y + n.r + 28} textAnchor="middle" fontSize="13" fontWeight="600" fill="#e6edf7">{n.ten}</text>
            {n.wins > 0 && <>
              <circle cx={n.x + n.r * 0.72} cy={n.y - n.r * 0.72} r={11} fill="#f25f5c" />
              <text x={n.x + n.r * 0.72} y={n.y - n.r * 0.72 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{n.wins}</text>
            </>}
          </g>
        </g>
      ))}
      <circle cx={cx} cy={cy} r={46} fill="#0f1726" stroke="#2ee6c5" strokeWidth={2} />
      <text x={cx} y={cy - 3} textAnchor="middle" fontSize="12" fontWeight="700" fill="#e6edf7" letterSpacing="1.5">TẾT NHÀ</text>
      <text x={cx} y={cy + 13} textAnchor="middle" fontSize="12" fontWeight="700" fill="#2ee6c5" letterSpacing="1.5">MÌNH</text>
    </svg>
  );
}
