# Tết Nhà Mình — hướng dẫn cho Claude

## Người dùng & kênh
- Người dùng nói tiếng Việt → luôn trả lời tiếng Việt, **ngắn, dạng gạch đầu dòng**, không dài dòng.
- Muốn đi **từng bước**: làm đúng việc được yêu cầu, không tự lên kế hoạch lớn khi chưa được hỏi.
- Kênh TikTok Affiliate **"Tết Nhà Mình"** — Tết Nguyên đán Đinh Mùi 2027, **mùng 1 = 06/02/2027**.
  Bio: "🌸 Tết là để về, nhà là để thương. 🧧 Mang hương Tết đến mọi nhà." Giọng kênh: ấm áp, "nhà mình", gia đình.
- Đối thủ tham khảo: @tetnayconseve2026 — video đếm ngược / thông tin kéo view mạnh (10K–2M), video gắn giỏ view thấp.
- Nội dung làm bằng AI: **hình bằng AI video (Kling / Veo / Hailuo…)**, **voice làm riêng bằng ElevenLabs** — không bao giờ dùng tiếng của video AI hay tiếng video gốc.

## Quyết định đã chốt
- Nghiên cứu **toàn nền tảng TikTok** (từ khoá + hashtag + đối thủ), không chỉ kênh đối thủ.
- Dashboard **giống hệt MYTOOL** (https://shopapi.vn/vps1/): font Be Vietnam Pro (chữ) + Chakra Petch (số/nhãn), token màu, chip, viền, dấu mộc THẮNG / THUA / CHỜ 48H / ĐANG NỔ ở góc thẻ. **Không tự thiết kế khác.**
- Luật tag: < 48h → CHỜ 48H (hoặc ĐANG NỔ nếu đã vượt ngưỡng); ≥ 48h → THẮNG nếu view ≥ ngưỡng, không thì THUA.
  Ngưỡng = max(10.000, 3 × trung vị view kênh nếu kênh có ≥ 3 video trong kho, nếu không thì = số follower).
- Content phải lấy **từ chính video mẫu** (lời thoại, khung hình, ảnh bìa, caption) rồi **xào 5–10 bản / video thắng** (hiện làm 6 bản × 10 video/ngày).
- Mỗi bản xào phải có **prompt video AI từng cảnh, chân thật và cuốn hút**, bám sát video mẫu — không prompt nửa vời, giả trân. Chi tiết: skill `/xao-content`.
- **Kịch bản mọi sản phẩm win** (người dùng chốt 05/12/2026, áp dụng cho tất cả, không chỉ 1 sản phẩm):
  **nghiên cứu sản phẩm trước** → lời thoại **Mở bài (chào + hook) → Thân bài → Kết bài (giỏ hàng + lời chúc)**, mềm mại, như kể cho người nhà →
  **"thiên biến vạn hoá"**: giữ khung, nhưng mỗi sản phẩm / mỗi bản đổi kiểu mở bài, lời chào, người nói, khoảnh khắc Tết, câu chúc.
  **Mỗi sản phẩm 6 kịch bản = 6 dạng video cố định D1–D6** (`config.json → dang_kich_ban`): người dùng đăng cả 6 để xem dạng nào win, rồi bám dạng đó làm tiếp.
  Chi tiết: skill `/xao-content` mục 3a–3c; kiểm tra bằng `node kiem-tra-kich-ban.js <ngày>`.
- **Theo dõi dạng nào win**: người dùng đăng xong dán link vào ô "Ghi video đã đăng" dưới kịch bản (tab Kịch bản) → `data/kenh-minh.json` (kho riêng, không trộn vào video thị trường) → bảng "Dạng video nào đang win" chấm THẮNG/THUA theo cùng luật 48h. Dạng nào win thì bám dạng đó làm tiếp. `node theo-doi.js [--bang]`.
- **Xưởng video** (tab Xưởng trong dashboard, `xuong.js` + `/api/xuong`): sản phẩm win → Start → 6 video D1–D6, mỗi video 2 shot × 10s (prompt tự tách từ cảnh kịch bản) → tự ghép 20s bằng ffmpeg vào `dashboard/vid/` (data, không commit). Tạo shot qua cầu nối DM AI Studio của người dùng (`xuong-muse.js`, cổng 4528) hoặc tải file shot lên tay.
- Extension Chrome (`extension/`) chạy ngầm trên Chrome đã đăng nhập TikTok của người dùng, gửi dữ liệu về `serve.js`.

## Git
- Repo: https://github.com/adragon3333/tet-nha-minh-tool (công khai).
- Data (`data/`, `dashboard/img/`, `dashboard/index.html`) chỉ được đẩy **tạm thời** ngày 04/12/2026 để người dùng làm ở nhà.
  **Từ nay commit chỉ code, không kèm data** (sắp chuyển lên VPS). Khi làm việc đó: thêm data vào `.gitignore`, hỏi trước khi gỡ data đã có trên repo.

## Cách chạy
- `node serve.js` → http://localhost:4527 (preview `tet-dashboard` trong `.claude/launch.json`). Không cần npm install.
- Quy trình hằng ngày: `QUY-TRINH-SANG.md`. Tác vụ 6h sáng: `docs/tac-vu-6h-sang.md`.
- Sau khi sửa `dashboard/template.html` luôn chạy `node build.js`.
- **Đang chuyển dashboard sang React 19 + TypeScript + Vite** (thư mục `web/`, nhánh `react`; người dùng chốt 05/12/2026).
  Giữ nguyên CSS MYTOOL (`web/src/styles/mytool.css`) và đường dẫn giống bản cũ. Đã chuyển đủ 6 trang + hộp chi tiết video (Xưởng: động cơ hàng chờ ở `web/src/lib/xuong.ts`, chạy ngầm cho cả app).
- **Máy chủ mới: `server/` (TypeScript + Fastify 5)** — thay `serve.js` + `xuong-muse.js`, cùng API, cùng cổng (4527 + cầu nối 4528) → extension không phải sửa.
  Chạy: `cd server; npm install; npm run dev` → http://localhost:4527 (phục vụ app React đã build ở `web/dist`, nên `cd web; npm run build` trước).
  Khi sửa giao diện: thêm `cd web; npm run dev` → http://localhost:5173 (tự chuyển `/api` `/img` `/vid` sang 4527). VPS: `npm run build; npm start` trong `server/`.
  Script dòng lệnh (`prep.js`, `scrape.js`, `build.js`, `theo-doi.js`, …) và `serve.js` cũ vẫn là JS, dùng `lib.js`/`tiktok.js` gốc — sửa logic chung thì sửa cả `server/src/` cho khớp (bước sau: chuyển nốt sang TS).

## Giới hạn an toàn
- Gặp CAPTCHA / trang xác minh TikTok: **không giải**, bỏ qua nguồn đó.
- Không đăng nhập hộ, không mua hàng, không đăng video, không nhắn tin / bình luận thay người dùng.
- Trang sản phẩm TikTok Shop thường bị CAPTCHA → không có giá / đã bán / hoa hồng; chỉ lấy sản phẩm từ giỏ hàng trong video.
