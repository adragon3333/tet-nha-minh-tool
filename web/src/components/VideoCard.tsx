import { Link, useLocation } from 'react-router';
import { age, ddmm, fmt, hideOnError, imgV, ngaySearch, tagCls } from '../lib/format';
import type { Line, Video } from '../lib/types';
import { Icon } from './Icon';

/** Thẻ video kiểu MYTOOL: ảnh bìa + dấu mộc THẮNG/THUA/CHỜ 48H/ĐANG NỔ ở góc */
export function VideoCard({ v, line, soBan, lamLai }: { v: Video; line?: Line; soBan: number; lamLai: boolean }) {
  const loc = useLocation();
  // bg = trang đang xem: hộp chi tiết mở chồng lên, đóng lại thì về đúng chỗ (giữ bộ lọc, vị trí cuộn)
  return (
    <Link className={`tran-the ${tagCls(v.tag)}`} to={{ pathname: `/video/${v.id}`, search: ngaySearch(loc.search) }} state={{ bg: loc.state?.bg || loc }} title={v.desc}>
      <div className="tran-anh">
        <img src={imgV(v.id)} loading="lazy" onError={hideOnError} alt="" />
        <span className={`dau-moc ${tagCls(v.tag)}`}>{v.tag}</span>
        <div className="goc-trai">
          {lamLai && <span className="chip vang"><Icon name="film" /> Làm lại y trang</span>}
          {soBan > 0 && <span className="chip ta"><Icon name="spark" /> {soBan} bản xào</span>}
          {!!v.frames && <span className="chip xanh"><Icon name="film" /> {v.frames} khung</span>}
        </div>
        <div className="goc-duoi">
          {!!v.products?.length && <span className="chip vang"><Icon name="cart" /> {v.products.length} sp</span>}
          {v.transcript && <span className="chip"><Icon name="mic" /> lời</span>}
        </div>
      </div>
      <div className="tran-noi">
        <b>{v.desc || '(không caption)'}</b>
        <div className="tran-meta">
          <span><Icon name="eye" />{fmt(v.views)}</span>
          <span><Icon name="heart" />{fmt(v.likes)}</span>
          <span><Icon name="save" />{fmt(v.saves)}</span>
          <span><Icon name="clock" />{ddmm(v.createTime)} · {age(v.ageH)}</span>
        </div>
        <div className="tran-chan">
          <span className="chip">@{v.author}</span>
          {line && <span className="chip" style={{ color: line.mau, borderColor: line.mau + '55' }}>#{line.ten}</span>}
        </div>
      </div>
    </Link>
  );
}
