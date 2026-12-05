import { NavLink, useSearchParams } from 'react-router';
import { useData, useDay, useStatus } from '../lib/api';
import type { IconName } from '../lib/icons';
import { Icon } from './Icon';

export const TABS: { path: string; icon: IconName; ten: string }[] = [
  { path: '/', icon: 'map', ten: 'Chiến trường' },
  { path: '/san-pham', icon: 'box', ten: 'Sản phẩm' },
  { path: '/kich-ban', icon: 'scroll', ten: 'Kịch bản' },
  { path: '/chien-tich', icon: 'trophy', ten: 'Chiến tích' },
  { path: '/lich-dang', icon: 'cal', ten: 'Lịch đăng' },
  { path: '/xuong', icon: 'film', ten: 'Xưởng' },
];

export function TopBar() {
  const { data, idx } = useData();
  const { day, setDay } = useDay();
  const [sp] = useSearchParams();
  const ngay = sp.get('ngay');
  return (
    <header className="thanh-tren">
      <div className="logo">
        <div className="huy-hieu"><Icon name="gift" className="lon" /></div>
        <div className="chu-logo">Tết Nhà Mình<small>Trung tâm chỉ huy</small></div>
      </div>
      <nav className="tabs">
        {TABS.map(t => (
          <NavLink key={t.path} to={{ pathname: t.path, search: ngay ? `?ngay=${ngay}` : '' }} end={t.path === '/'}
            className={({ isActive }) => `tab${isActive ? ' on' : ''}`}>
            <Icon name={t.icon} /><span>{t.ten}</span>
          </NavLink>
        ))}
      </nav>
      <div className="gian" />
      <select className="nut" title="Bản phân tích theo ngày" value={day ?? ''} onChange={e => setDay(e.target.value)}>
        {idx?.days.length ? idx.days.map(d => <option key={d} value={d}>Phân tích {d.slice(8)}/{d.slice(5, 7)}</option>) : <option>chưa có</option>}
      </select>
      {data && <Countdown ngayTet={data.kenh.ngay_tet} />}
      <Song builtAt={data?.builtAt} />
    </header>
  );
}

function Countdown({ ngayTet }: { ngayTet: string }) {
  const con = Math.ceil((new Date(ngayTet + 'T00:00:00+07:00').getTime() - Date.now()) / 864e5);
  return <span className="chip vang hud">{con > 0 ? <><Icon name="clock" /> CÒN {con} NGÀY ĐẾN TẾT</> : 'CHÚC MỪNG NĂM MỚI'}</span>;
}

/** Trạng thái sống: extension Chrome + thời điểm dữ liệu */
function Song({ builtAt }: { builtAt?: number }) {
  const { data: ext } = useStatus();
  const pad = (n: number) => String(n).padStart(2, '0');
  const b = builtAt ? new Date(builtAt) : null;
  const h = builtAt ? (Date.now() - builtAt) / 36e5 : 0;
  const eh = ext?.lastIngest ? (Date.now() - ext.lastIngest) / 36e5 : null;
  return (
    <div className="song">
      {ext && (
        <span className={`chip ${eh !== null && eh < 6 ? 'ta' : 'tranh'}`} title="Extension Chrome (tài khoản TikTok của bạn)">
          <Icon name="plug" /> {eh === null ? 'extension chưa gửi' : `extension ${eh < 1 ? Math.round(eh * 60) + ' phút' : Math.round(eh) + ' giờ'} trước · +${ext.today || 0} hôm nay`}
        </span>
      )}
      <span className={`cham-song ${h > 30 ? 'loi' : h > 12 ? 'cu' : ''}`} />
      {b && <span className="chu-song">số liệu {pad(b.getDate())}/{pad(b.getMonth() + 1)} {pad(b.getHours())}:{pad(b.getMinutes())} · {h < 1 ? 'vừa xong' : Math.round(h) + ' giờ trước'}</span>}
    </div>
  );
}
