# Quy trình chạy mỗi sáng — Tết Nhà Mình

Tác vụ hẹn giờ (Claude) làm lần lượt các bước dưới đây. Mọi lệnh chạy trong thư mục `tet-nha-minh-tool` (lần đầu trên máy mới: `npm install`).
Máy chủ `npm start` (cấu hình `tet-dashboard`, cổng 4527) phải đang chạy để extension Chrome gửi dữ liệu về.

## 0. Dữ liệu từ extension Chrome (chạy ngầm, không cần làm gì)
Extension `extension/` trong Chrome đã đăng nhập TikTok của người dùng tự gửi về `/api/ingest`:
- mọi video người dùng lướt / tìm kiếm (trang lướt chung chỉ giữ video chủ đề Tết),
- quét ngầm 7h–23h, mỗi 20 phút 1 trang tìm kiếm / hashtag / kênh đối thủ (luân phiên theo `config.json`),
- **khung hình** (8 ảnh/video, 3 ảnh trong 3 giây đầu) của video THẮNG / ĐANG NỔ → `dashboard/img/f/<id>/<n>.jpg`, `videos.json` ghi `frames`, `frameTimes`.
Kiểm tra: `data/extension-status.json` (lastIngest, today) và `data/extension-log.txt`. Nếu log có `[captcha]` → extension đã tự dừng 6 giờ; ghi chú vào báo cáo, **không giải CAPTCHA**.

## 1. Gom link bổ sung (trình duyệt tích hợp, không đăng nhập) — chỉ khi extension không gửi gì trong 12 giờ
Đọc `config.json` → `nguon`. Dùng **ĐOẠN 1** trong `collect-snippet.js` sau khi mở mỗi trang (gộp nhiều trang vào một `browser_batch`):
- Mỗi từ khoá `tu_khoa_tim_kiem`: mở `https://www.tiktok.com/search/video?q=<từ khoá>`, SRC = `?<từ khoá>`, SCROLL = 2.
- Mỗi `hashtag`: mở `https://www.tiktok.com/tag/<hashtag>`, SRC = `#<hashtag>`, SCROLL = 4.
- Mỗi kênh `kenh_doi_thu`: mở `https://www.tiktok.com/@<kênh>`, SRC = `@<kênh>`, **SCROLL = 0**.
Cuối cùng chạy **ĐOẠN 2**, ghi vào `data/inbox/<YYYY-MM-DD>.txt`. Gặp trang xác minh / CAPTCHA thì **bỏ qua nguồn đó**, không giải.

## 2. Cập nhật số liệu + lời thoại
```
npm run scrape
npm run scrape -- --thang
npm run theo-doi
```
`npm run theo-doi`: quét lại video **kênh mình** đã đăng theo kịch bản (`data/kenh-minh.json`) → bảng dạng D1–D6 nào win. TikTok hay trả trang chống bot cho máy chủ → **không lách**; extension Chrome tự cập nhật view khi quét kênh của bạn. Báo cáo sáng ghi kèm `npm run theo-doi -- --bang` (dạng nào đang win).
Quét lại video dưới 7 ngày tuổi (để CHỜ 48H thành THẮNG/THUA; bỏ qua video extension vừa cập nhật trong 3 giờ), rồi lấy lời thoại cho video THẮNG / ĐANG NỔ còn thiếu.

## 3. Chấm điểm sản phẩm
```
npm run prep
```
Tạo `data/brief/<ngày>.json`: top sản phẩm kèm video bằng chứng, `video_thang_day_du` (mọi video thắng: caption, lời thoại, ảnh bìa, giỏ hàng).

## 4. Phân tích nội dung gốc (Claude) → `data/analysis/<ngày>.json`
Đọc brief, `config.json` và các bản phân tích cũ trong `data/analysis/` (không lặp kịch bản cũ; video đã có `bien_the` ở ngày trước thì bỏ qua).
Với **mỗi video THẮNG / ĐANG NỔ mới (tối đa 20/ngày, ưu tiên view cao)**, lấy nội dung **từ chính video**:
- lời thoại (`transcript`), caption, ảnh bìa `dashboard/img/v/<id>.jpg`,
- **khung hình** `dashboard/img/f/<id>/0.jpg … 7.jpg` nếu có (đọc từng ảnh: cảnh gì, chữ trên màn hình là gì; thời điểm ở `frameTimes`). Bài ảnh (slide) thì các ảnh slide nằm ở cùng thư mục.
Ghi `noi_dung_goc.canh_goc` = phân cảnh thật của video gốc `[{giay, hinh, loi, chu}]` + hook, cấu trúc, chữ trên màn hình, vì sao thắng.

Chọn **8–12 sản phẩm** đáng làm nhất (có video thắng → nhiều kênh cùng bán → hợp giai đoạn còn X ngày đến Tết), mỗi sản phẩm **6 kịch bản = 6 dạng video D1–D6** (`config.json → dang_kich_ban`, ghi `dang_id`) để đăng thử xem dạng nào win; thêm 2–3 kịch bản **kéo view** (đếm ngược với số ngày đúng hôm nay).
**Mọi kịch bản có giỏ hàng** theo skill `/xao-content` mục 3a–3c:
- **Nghiên cứu sản phẩm trước** (tên đầy đủ, ảnh `dashboard/img/p/<pid>.jpg`, mọi video đang bán nó) → ghi `san_pham[].nghien_cuu`.
- Lời thoại chia **Mở bài** (chào + hook) → **Thân bài** → **Kết bài** (giỏ hàng + lời chúc Tết), mỗi cảnh ghi `phan`.
- **Thiên biến vạn hoá**: cùng khung nhưng mỗi sản phẩm, mỗi bản đổi kiểu mở bài, lời chào, người nói, khoảnh khắc Tết, câu chúc.

```json
{
  "date": "YYYY-MM-DD", "tom_tat": "...", "nhan_dinh": ["..."],
  "san_pham": [{ "hang": 1, "product_id": "...", "ten": "...", "tuyen": "li-xi", "diem": 92, "ly_do": "...", "video_mau": ["<id>"], "kich_ban": [KICH_BAN, KICH_BAN] }],
  "video_thang": [{
    "video_id": "<id>",
    "noi_dung_goc": { "hook": "...", "cau_truc": ["..."], "canh_goc": [{"giay": "0–3s", "hinh": "...", "loi": "...", "chu": "..."}],
                      "chu_tren_man_hinh": "...", "vi_sao_thang": "..." },
    "san_pham_goi_y": [{"product_id": "<id trong data/products.json>", "ten": "...", "ly_do": "..."}]
  }],
  "video_keo_view": [{"ten": "...", "tuyen": "dem-nguoc", "dua_tren": ["<id>"], "kich_ban": KICH_BAN}],
  "lich_dang": [{"gio": "07:00", "loai": "Kéo view", "noi_dung": "..."}]
}
```
`KICH_BAN` = `{dang_id, ten, goc_nhin, dang, thoi_luong, hook, canh:[{phan,giay,hinh,loi,chu}], caption, hashtag[], cta, prompt_ai, giong_doc, san_pham_id}`.
`san_pham[].nghien_cuu` = `{la_gi, cho_ai, khoanh_khac_tet, diem_an_tien, thac_mac, chua_chac, hinh_dang_en, mau_win_en}`.

Ghi xong chạy `npm run kiem-tra -- <ngày>` và sửa đến khi hết lỗi.

## 5. Xào 5–10 content cho mỗi video thắng (Claude) → `data/bien-the/<ngày>.js`
Cho **10 video thắng mới nhiều view nhất** (hoặc tất cả nếu ít hơn): mỗi video **6 bản** (5–10), xuất `module.exports = { "<video_id>": [KICH_BAN × 6] }` (xem mẫu `data/bien-the/2026-12-04.js`, có hàm `K(...)` viết gọn).
- Bản 1 giữ nguyên khung gốc (cùng hook, nhịp, phân cảnh) đổi lời sang giọng Tết Nhà Mình.
- Các bản sau giữ "lý do thắng" nhưng đổi **một** biến: người nói / bối cảnh (văn phòng, phòng trọ, ông bà) / dạng (ASMR, trước–sau, liệt kê, thử thách, hài, kể chuyện) / mục đích (kéo view vs gắn giỏ).
- Lời và chữ trên màn hình phải dựa trên nội dung gốc đã đọc, **không chép nguyên văn**; mỗi bản gắn `san_pham_id` có trong kho.
### 5b. Prompt video AI + voice cho từng bản → `data/prompt/<ngày>-*.js`
Người dùng tạo hình bằng AI video (Kling / Veo / Hailuo…) và **voice riêng bằng ElevenLabs** — không dùng tiếng của video AI.
Mẫu: `data/prompt/2026-12-04-a.js`. Mỗi bản: `V(giọng, tag cảm xúc ElevenLabs, [prompt cảnh 1..n], ghi chú)` — **số prompt = số cảnh**.
Trước khi viết: xem ảnh bìa + khung hình video mẫu, ghi lại bối cảnh / ánh sáng / đạo cụ / kiểu tay để prompt bám sát video gốc.
Mỗi prompt (tiếng Anh) là **một clip liền 5–8s** và phải:
- tả cụ thể: cỡ cảnh + góc máy, chủ thể, hành động đơn giản hợp vật lý, bối cảnh nhà/phố Việt có chi tiết thật, ánh sáng, chuyển động máy;
- **không chữ, không số, không người nói vào camera** (quay sau vai / tay / nghiêng; voice lồng sau); chữ & số làm trong CapCut;
- cảnh có sản phẩm dùng `R('...')` → image-to-video với ảnh sản phẩm thật, tả sản phẩm là "from the reference photo";
- cảnh dài hơn 8s: mảng `['shot A', 'shot B']`.
Phần phong cách "quay thật bằng điện thoại" + danh sách cần tránh nằm ở `config.json → prompt_video`, dashboard tự ghép khi copy.

Rồi chạy:
```
npm run merge -- <ngày>
```
(kiểm tra id video / sản phẩm, số prompt khớp số cảnh, gộp vào `video_thang[].bien_the`; lời voice tự ghép từ cột lời thoại; cuối cùng tự chạy kiểm tra kịch bản — còn lỗi thì sửa rồi chạy lại).

### 5c. Yêu cầu "prompt giống video mẫu" từ dashboard
```
npm run yeu-cau
```
Có yêu cầu chờ → viết theo skill `/xao-content` mục 7 → `data/prompt-sp/<product_id>__<video_id>.json`, chạy lại đến khi hết lỗi.

## 6. Dựng dashboard & báo
Mở `http://localhost:4527` (app React đọc thẳng data qua `/api/data`, **không cần build**; nếu máy chủ chưa chạy: `npm start`), rồi tóm tắt: số video mới (extension + quét), top 3 sản phẩm, số video thắng mới, số bản xào lại, cảnh báo CAPTCHA nếu có.
