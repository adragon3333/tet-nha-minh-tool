# Tết Nhà Mình – công cụ nghiên cứu TikTok Affiliate (Tết Đinh Mùi 2027)

Quét video TikTok chủ đề Tết, gắn tag THẮNG / THUA / CHỜ 48H, chấm điểm sản phẩm, xào lại content từ video thắng, hiển thị trên dashboard kiểu MYTOOL.

## Cài trên máy mới
Cần: **Node.js 20+**, Git, Chrome (đăng nhập TikTok).
```powershell
git clone https://github.com/adragon3333/tet-nha-minh-tool.git
cd tet-nha-minh-tool
node build.js
node serve.js
```
Mở http://localhost:4527. Không cần `npm install` (không có thư viện ngoài).
Trong Claude Code desktop: mở thư mục repo → preview `tet-dashboard` (file `.claude/launch.json`).

Extension Chrome: xem [extension/HUONG-DAN.md](extension/HUONG-DAN.md) — Load unpacked thư mục `extension/` của bản clone mới.
Tác vụ 6h sáng: tạo lại theo [docs/tac-vu-6h-sang.md](docs/tac-vu-6h-sang.md).

## Cấu trúc
| File | Việc |
|---|---|
| `config.json` | kênh, từ khoá, hashtag, kênh đối thủ, luật thắng/thua, 7 tuyến nội dung |
| `lib.js` | đọc/ghi dữ liệu, phân tuyến, gắn tag THẮNG/THUA |
| `tiktok.js` | đọc itemStruct TikTok → bản ghi video, sản phẩm giỏ hàng, phụ đề, tải ảnh |
| `scrape.js` | quét link trong `data/inbox/` (không cần đăng nhập) |
| `prep.js` | chấm điểm sản phẩm → `data/products.json`, `data/brief/<ngày>.json` |
| `merge-variants.js` | gộp `data/bien-the/<ngày>.js` (bản xào lại) vào phân tích |
| `build.js` | dựng `dashboard/index.html` từ `dashboard/template.html` + dữ liệu |
| `serve.js` | máy chủ dashboard + API cho extension (`/api/ingest`, `/api/frames`…) |
| `extension/` | extension Chrome MV3 chạy ngầm trên tài khoản TikTok đã đăng nhập |
| `collect-snippet.js` | đoạn JS gom link bằng trình duyệt (dự phòng khi không có extension) |
| `QUY-TRINH-SANG.md` | quy trình hằng ngày |
| `data/` | kho video, sản phẩm, phân tích, bản xào lại; `dashboard/img/` ảnh bìa / sản phẩm / khung hình |

## Luật tag
Dưới 48h: CHỜ 48H (hoặc ĐANG NỔ nếu đã vượt ngưỡng). Từ 48h: THẮNG nếu view ≥ ngưỡng, ngược lại THUA.
Ngưỡng = max(10.000, 3 × trung vị view của kênh nếu kênh có ≥ 3 video trong kho, nếu không thì số follower).
