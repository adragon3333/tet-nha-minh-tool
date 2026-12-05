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
  Chi tiết: skill `/xao-content` mục 3a–3c; kiểm tra bằng `npm run kiem-tra -- <ngày>`.
- **Theo dõi dạng nào win**: người dùng đăng xong dán link vào ô "Ghi video đã đăng" dưới kịch bản (tab Kịch bản) → `data/kenh-minh.json` (kho riêng, không trộn vào video thị trường) → bảng "Dạng video nào đang win" chấm THẮNG/THUA theo cùng luật 48h. Dạng nào win thì bám dạng đó làm tiếp. `npm run theo-doi [-- --bang]`.
- **Xưởng video** (tab Xưởng, `server/src/xuong.ts` + `/api/xuong`, giao diện `web/src/pages/Xuong.tsx`): sản phẩm win → Start → 6 video D1–D6, mỗi video 2 shot × 10s (prompt tự tách từ cảnh kịch bản) → tự ghép 20s bằng ffmpeg vào `dashboard/vid/` (data, không commit). Tạo shot qua cầu nối DM AI Studio của người dùng (`server/src/muse.ts`, cổng 4528) hoặc tải file shot lên tay.
- **Prompt giống video mẫu** (người dùng chốt 05/12/2026): Sản phẩm → Chi tiết (`/san-pham/<id>?video=<id>`) → chọn video mẫu → gửi yêu cầu → Claude viết **theo lượt** (6h sáng hoặc khi được nhắn), không dùng API key. Mỗi shot 2 bước: ảnh khung đầu (kèm ảnh SP thật) → ảnh thành video. `npm run yeu-cau`; skill `/xao-content` mục 7. Khung hình dày 2 ảnh/giây do extension chụp khi người dùng mở video trong Chrome.
- Extension Chrome (`extension/`) chạy ngầm trên Chrome đã đăng nhập TikTok của người dùng, gửi dữ liệu về máy chủ (`/api/ingest`, cổng 4527).

## Git
- Repo: https://github.com/adragon3333/tet-nha-minh-tool (công khai).
- Data (`data/`, `dashboard/img/`, `dashboard/index.html`) chỉ được đẩy **tạm thời** ngày 04/12/2026 để người dùng làm ở nhà.
  **Từ nay commit chỉ code, không kèm data** (sắp chuyển lên VPS). Khi làm việc đó: thêm data vào `.gitignore`, hỏi trước khi gỡ data đã có trên repo.

## Cách chạy
- Toàn bộ code là **TypeScript** (người dùng chốt 05/12/2026, nhánh `react`): máy chủ Fastify 5 ở `server/`, app React 19 + Vite ở `web/`. Không còn file JS chạy bằng `node xxx.js` (trừ `collect-snippet.js` là đoạn chạy trong trình duyệt và `extension/`).
- Lệnh chạy ở thư mục gốc (xem `package.json`); lần đầu: `npm install` (tự cài `server/` + `web/`).
  - `npm start` → http://localhost:4527 (preview `tet-dashboard` trong `.claude/launch.json`): app React (`web/dist`) + API + cầu nối DM AI Studio 4528. Extension gửi về đây.
  - Hằng ngày: `npm run scrape [-- --thang]`, `npm run prep`, `npm run theo-doi [-- --bang]`, `npm run kiem-tra -- <ngày>`, `npm run merge -- <ngày>` (script ở `server/src/scripts/`).
  - App đọc thẳng data qua `GET /api/data` → **không cần build sau khi ghi data**. Chỉ build lại (`npm run build`) khi sửa code giao diện.
  - Sửa giao diện: `npm run dev` (máy chủ tự khởi động lại) + `npm run web` → http://localhost:5173 (tự chuyển `/api` `/img` `/vid` sang 4527).
  - Kiểm tra kiểu: `npm run typecheck`. Biến môi trường `TNM_ROOT` = chạy trên bản sao thư mục (thử nghiệm, VPS); `PORT` = đổi cổng.
- Giữ nguyên CSS MYTOOL (`web/src/styles/mytool.css`) và đường dẫn trang giống bản cũ.
- Dashboard tĩnh cũ (`dashboard/template.html` → `index.html`) chỉ còn để dự phòng: `npm run dashboard-cu`; máy chủ tự dựng lại sau khi ghi video đã đăng.
- Quy trình hằng ngày: `QUY-TRINH-SANG.md`. Tác vụ 6h sáng: `docs/tac-vu-6h-sang.md`.
## Giới hạn an toàn
- Gặp CAPTCHA / trang xác minh TikTok: **không giải**, bỏ qua nguồn đó.
- Không đăng nhập hộ, không mua hàng, không đăng video, không nhắn tin / bình luận thay người dùng.
- Trang sản phẩm TikTok Shop thường bị CAPTCHA → không có giá / đã bán / hoa hồng; chỉ lấy sản phẩm từ giỏ hàng trong video.
