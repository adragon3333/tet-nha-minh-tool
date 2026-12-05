import { useDay } from '../lib/api';

/** /lich-dang — lịch đăng đề xuất trong bản phân tích của ngày đang xem */
export function LichDang() {
  const { analysis: a } = useDay();
  return (
    <section>
      <div className="tieu-trang"><div className="tren">Lịch đăng đề xuất</div><h1>Hôm nay đăng gì, mấy giờ</h1></div>
      <div className="panel goc vang"><div className="panel-than">
        {a?.lich_dang?.length ? (
          <table className="bang">
            <thead><tr><th>Giờ</th><th>Loại</th><th>Nội dung</th></tr></thead>
            <tbody>{a.lich_dang.map((r, i) => <tr key={i}><td className="giay">{r.gio}</td><td><span className="chip tim">{r.loai}</span></td><td>{r.noi_dung}</td></tr>)}</tbody>
          </table>
        ) : <div className="trong">Chưa có lịch đăng.</div>}
      </div></div>
    </section>
  );
}
