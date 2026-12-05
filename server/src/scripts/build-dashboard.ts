// Dựng dashboard tĩnh cũ: dashboard/index.html (nhúng sẵn dữ liệu).
// Dùng: npm run dashboard-cu   — app React mới không cần bước này (lấy dữ liệu qua /api/data).
import { buildDashboard } from '../dashboard-cu.js';

const r = buildDashboard();
console.log(r ? `Dashboard: ${r.videos} video, ${r.products} sản phẩm, ${r.days} ngày phân tích → dashboard/index.html` : 'Không thấy dashboard/template.html');
