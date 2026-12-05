import { useEffect } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router';
import { TABS, TopBar } from './components/TopBar';
import { useData } from './lib/api';
import { ChienTich } from './pages/ChienTich';
import { DangChuyen } from './pages/DangChuyen';

// Mỗi trang 1 đường dẫn — giống hệt dashboard cũ để link cũ vẫn dùng được
export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DangChuyen ten="Chiến trường" />} />
        <Route path="san-pham" element={<DangChuyen ten="Sản phẩm" />} />
        <Route path="kich-ban/*" element={<DangChuyen ten="Kịch bản" />} />
        <Route path="chien-tich" element={<ChienTich />} />
        <Route path="lich-dang" element={<DangChuyen ten="Lịch đăng" />} />
        <Route path="xuong" element={<DangChuyen ten="Xưởng" />} />
        <Route path="video/:id/*" element={<DangChuyen ten="Chi tiết video" />} />
        <Route path="*" element={<DangChuyen ten="Không tìm thấy trang" />} />
      </Route>
    </Routes>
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
