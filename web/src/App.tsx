import { useEffect } from 'react';
import { Outlet, Route, Routes, useLocation, type Location } from 'react-router';
import { TABS, TopBar } from './components/TopBar';
import { VideoModal } from './components/VideoModal';
import { useData } from './lib/api';
import { ngaySearch } from './lib/format';
import { ChienTich } from './pages/ChienTich';
import { ChienTruong } from './pages/ChienTruong';
import { DangChuyen } from './pages/DangChuyen';
import { KichBan } from './pages/KichBan';
import { LichDang } from './pages/LichDang';
import { SanPham } from './pages/SanPham';
import { SanPhamCT } from './pages/SanPhamCT';
import { Xuong } from './pages/Xuong';
import { useToast } from './lib/toast';
import { xgBind, xgStartEngine } from './lib/xuong';

// Mỗi trang 1 đường dẫn — giống hệt dashboard cũ để link cũ vẫn dùng được.
// /video/<id>… là hộp chi tiết mở CHỒNG lên trang nền: bấm từ trong app thì nền = trang đang xem (state.bg),
// mở thẳng link (tải lại, gửi link) thì nền = Chiến tích.
export function App() {
  const loc = useLocation();
  const { data } = useData();
  const { toast } = useToast();
  xgBind(data, toast);   // động cơ Xưởng đọc kịch bản từ dữ liệu mới nhất (gán đồng bộ, trước khi trang con render)
  useEffect(() => xgStartEngine(), []);
  const isVideo = loc.pathname.startsWith('/video/');
  const bg: Partial<Location> | undefined = (loc.state as { bg?: Location } | null)?.bg
    || (isVideo ? { pathname: '/chien-tich', search: ngaySearch(loc.search) } : undefined);
  return (
    <>
      <Routes location={bg || loc}>
        <Route element={<Layout />}>
          <Route index element={<ChienTruong />} />
          <Route path="san-pham" element={<SanPham />} />
        <Route path="san-pham/:id" element={<SanPhamCT />} />
          <Route path="kich-ban/*" element={<KichBan />} />
          <Route path="chien-tich" element={<ChienTich />} />
          <Route path="lich-dang" element={<LichDang />} />
          <Route path="xuong" element={<Xuong />} />
          <Route path="*" element={<DangChuyen ten="Không tìm thấy trang" />} />
        </Route>
      </Routes>
      {isVideo && (
        <Routes>
          <Route path="/video/:id/*" element={<VideoModal />} />
        </Routes>
      )}
    </>
  );
}

function Layout() {
  const { isLoading, error } = useData();
  const { pathname } = useLocation();
  useEffect(() => {   // tiêu đề tab trình duyệt theo trang
    const t = TABS.find(t => t.path !== '/' && pathname.startsWith(t.path)) || (pathname === '/' ? TABS[0] : null);
    document.title = `${t?.ten || 'Tết Nhà Mình'} · Tết Nhà Mình`;
    scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <TopBar />
      <main className="trang">
        {error ? <div className="trong">Không tải được dữ liệu: {String((error as Error).message)}. Kiểm tra <b>node serve.js</b> đang chạy (cổng 4527).</div>
          : isLoading ? <div className="trong">Đang tải dữ liệu…</div>
          : <Outlet />}
      </main>
    </>
  );
}
