# Tết Nhà Mình – công cụ nghiên cứu TikTok Affiliate (Tết Đinh Mùi 2027)

Quét video TikTok chủ đề Tết, gắn tag THẮNG / THUA / CHỜ 48H, chấm điểm sản phẩm, xào lại content từ video thắng, hiển thị trên dashboard kiểu MYTOOL.
Code: **TypeScript** — máy chủ Fastify (`server/`) + app React 19 / Vite (`web/`).

## Cài trên máy mới
Cần: **Node.js 20+**, Git, Chrome (đăng nhập TikTok).
```powershell
git clone https://github.com/adragon3333/tet-nha-minh-tool.git
cd tet-nha-minh-tool
npm install
npm run build
npm start
```
Mở http://localhost:4527. `npm install` tự cài `server/` và `web/`.
Trong Claude Code desktop: mở thư mục repo → preview `tet-dashboard` (file `.claude/launch.json`).
Sửa giao diện: `npm run dev` (máy chủ tự khởi động lại) + `npm run web` → http://localhost:5173.

Extension Chrome: xem [extension/HUONG-DAN.md](extension/HUONG-DAN.md) — Load unpacked thư mục `extension/` của bản clone mới.
Tác vụ 6h sáng: tạo lại theo [docs/tac-vu-6h-sang.md](docs/tac-vu-6h-sang.md).

## Lệnh (chạy ở thư mục gốc)
| Lệnh | Việc |
|---|---|
| `npm start` | máy chủ: app React + API cho extension (`/api/ingest`, `/api/frames`…) + cầu nối DM AI Studio (4528) |
| `npm run scrape [-- --thang]` | quét link trong `data/inbox/` (không cần đăng nhập) |
| `npm run prep` | chấm điểm sản phẩm → `data/products.json`, `data/brief/<ngày>.json` |
| `npm run theo-doi [-- --bang]` | video kênh mình đã đăng → dạng D1–D6 nào win |
| `npm run kiem-tra -- <ngày>` | kiểm tra kịch bản theo luật đã chốt |
| `npm run merge -- <ngày>` | gộp `data/bien-the/<ngày>.js` + `data/prompt/<ngày>-*.js` vào phân tích |
| `npm run dashboard-cu` | (tuỳ chọn) dựng dashboard tĩnh cũ `dashboard/index.html` |

## Cấu trúc
| Thư mục / file | Việc |
|---|---|
| `config.json` | kênh, từ khoá, hashtag, kênh đối thủ, luật thắng/thua, 7 tuyến nội dung, 6 dạng D1–D6 |
| `server/src/` | `lib.ts` (đọc/ghi, phân tuyến, tag), `tiktok.ts`, `theo-doi.ts`, `xuong.ts`, `kich-ban.ts`, `app.ts` (API), `muse.ts` (cầu nối), `scripts/` (lệnh ở trên) |
| `web/src/` | app React: 6 trang + hộp chi tiết video, CSS MYTOOL |
| `extension/` | extension Chrome MV3 chạy ngầm trên tài khoản TikTok đã đăng nhập |
| `collect-snippet.js` | đoạn JS gom link bằng trình duyệt (dự phòng khi không có extension) |
| `QUY-TRINH-SANG.md` | quy trình hằng ngày |
| `data/` | kho video, sản phẩm, phân tích, bản xào lại; `dashboard/img/` ảnh bìa / sản phẩm / khung hình; `dashboard/vid/` video Xưởng |

## Luật tag
Dưới 48h: CHỜ 48H (hoặc ĐANG NỔ nếu đã vượt ngưỡng). Từ 48h: THẮNG nếu view ≥ ngưỡng, ngược lại THUA.
Ngưỡng = max(10.000, 3 × trung vị view của kênh nếu kênh có ≥ 3 video trong kho, nếu không thì số follower).
