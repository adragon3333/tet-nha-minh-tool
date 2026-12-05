import { useLocation } from 'react-router';
import { Icon } from '../components/Icon';

// Bản cũ (dashboard/index.html do serve.js phục vụ) — dùng cho các trang chưa chuyển sang React
const OLD = 'http://localhost:4527';

/** Trang chưa chuyển sang React: mở đúng trang đó ở dashboard cũ */
export function DangChuyen({ ten }: { ten: string }) {
  const { pathname, search } = useLocation();
  return (
    <section>
      <div className="tieu-trang"><div className="tren">Đang chuyển sang bản mới</div><h1>{ten}</h1></div>
      <div className="panel goc vang"><div className="panel-than">
        <div className="trong" style={{ textAlign: 'left' }}>
          Trang này chưa chuyển sang React. Trong lúc chờ, mở ở dashboard cũ — cùng đường dẫn, cùng dữ liệu.
        </div>
        <div className="hang-nut">
          <a className="nut on" href={OLD + pathname + search} target="_blank" rel="noreferrer"><Icon name="ext" /> Mở {ten} ở bản cũ</a>
        </div>
      </div></div>
    </section>
  );
}
