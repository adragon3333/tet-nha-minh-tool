---
name: xao-content
description: Xào lại content từ video TikTok THẮNG cho kênh "Tết Nhà Mình" — 6 bản/video, kèm prompt video AI từng cảnh (chân thật, bám video mẫu) và kịch bản voice ElevenLabs. Dùng khi người dùng nói "xào content", "làm bản xào", "viết prompt video", hoặc bước 5–5b của QUY-TRINH-SANG.md.
---

# Xào content + prompt video AI — Tết Nhà Mình

Tư duy cốt lõi (người dùng đã chốt, không đổi):
- Content lấy **từ chính video mẫu** — lời thoại, khung hình, ảnh bìa, caption. Không bịa từ đầu.
- Mỗi video thắng → **5–10 bản** (mặc định 6), giữ "lý do thắng", đổi **một** biến mỗi bản.
- Hình làm bằng AI video (Kling / Veo / Hailuo), **voice làm riêng bằng ElevenLabs** — không dùng tiếng của video AI, không dùng giọng video gốc.
- Prompt phải **chân thật, cuốn hút, bám sát video mẫu**. Cấm prompt nửa vời, chung chung, nhìn giả trân, khựng.
- Trả lời người dùng **ngắn, gạch đầu dòng**.

## 1. Chọn video
- Đọc `data/brief/<ngày>.json` → `video_thang_day_du`, và `data/analysis/<ngày>.json`.
- Lấy **10 video THẮNG / ĐANG NỔ mới, nhiều view nhất**. Bỏ video đã có `bien_the` ở các ngày trước (xem `data/analysis/*.json`).

## 2. Đọc video mẫu (bắt buộc trước khi viết)
Với mỗi video:
- `transcript` + caption trong brief.
- Ảnh bìa `dashboard/img/v/<id>.jpg`.
- Khung hình `dashboard/img/f/<id>/0.jpg … 7.jpg` (thời điểm ở `frameTimes` trong `data/videos.json`) — **mở từng ảnh**.
- Ghi lại: hook 3s đầu, nhịp cắt, phân cảnh `canh_goc [{giay, hinh, loi, chu}]`, chữ trên màn hình, **bối cảnh / ánh sáng / đạo cụ / kiểu tay / góc máy** → dùng cho prompt.
- Vì sao thắng: 1 câu rõ ràng (cảm xúc gì, thông tin gì, tò mò gì).

## 3. Viết 6 bản → `data/bien-the/<ngày>.js`
Mẫu: `data/bien-the/2026-12-04.js` (hàm `K(ten, goc_nhin, hook, [[giay,hinh,loi,chu]], caption, hashtag, san_pham_id, cta, prompt_ai, dang, thoi_luong)`).
Xuất `module.exports = { "<video_id>": [K(...) × 6] }`.
- **Bản 1**: giữ nguyên khung gốc (hook, nhịp, phân cảnh), đổi lời sang giọng Tết Nhà Mình.
- **Bản 2–6**: mỗi bản đổi **một** biến:
  - người nói (mẹ, con gái đi làm xa, bà, cặp vợ chồng trẻ)
  - bối cảnh (phòng trọ, văn phòng, nhà ông bà quê, chợ Tết)
  - dạng (ASMR, trước–sau, liệt kê, thử thách, hài, kể chuyện)
  - mục đích (kéo view vs gắn giỏ)
- Lời & chữ trên màn hình **dựa trên nội dung gốc, không chép nguyên văn**.
- Mỗi bản gắn `san_pham_id` **có trong `data/products.json`**.
- Hashtag không dấu, không khoảng trắng (`samtet`, `12congiap`, `tet2027`).
- Số ngày đếm ngược phải đúng với hôm nay (mùng 1 = 06/02/2027).

## 4. Prompt video AI + voice → `data/prompt/<ngày>-a.js`, `-b.js`…
Mẫu: `data/prompt/2026-12-04-a.js`. Mỗi bản: `V(giọng, tag, [prompt cảnh 1..n], ghi_chú)`.
**Số prompt = số cảnh** (merge sẽ báo lỗi nếu lệch).

Mỗi prompt (tiếng Anh) = **một clip liền 5–8s, 9:16**:
- Tả cụ thể: **cỡ cảnh + góc máy** → **chủ thể** → **một hành động đơn giản, đúng vật lý** → **bối cảnh nhà/phố Việt có chi tiết thật** (gạch bông, bàn gỗ, mâm ngũ quả, hoa đào/mai, câu đối đỏ, xe máy, ban công chung cư) → **ánh sáng** (nắng sớm qua cửa sổ, đèn vàng tối…) → **chuyển động máy** (handheld nhẹ, push-in chậm).
- Bám bối cảnh / ánh sáng / đạo cụ đã ghi ở bước 2.
- **Không chữ, không số, không người nói vào camera**: quay sau vai, chỉ tay, nghiêng mặt. Chữ & số làm sau trong CapCut; voice lồng sau.
- Cảnh có sản phẩm: `R('...')` → image-to-video với ảnh sản phẩm thật (`dashboard/img/p/<pid>.jpg`); tả sản phẩm là "the product from the reference photo", không tự tả lại màu/hoa văn.
- Cảnh dài hơn 8s: mảng `['shot A', 'shot B']`.
- Tránh: nhiều hành động trong 1 clip, tay cầm vật phức tạp, đám đông, mặt cận nhìn thẳng, chữ trên bao bì, ánh sáng studio bóng bẩy.
- Phong cách "quay thật bằng iPhone" + danh sách tránh nằm ở `config.json → prompt_video` — dashboard tự ghép khi copy, **không lặp lại trong từng prompt**.

Voice (ElevenLabs v3):
- `giọng`: mô tả giọng (vd "nữ 25–30, miền Bắc, ấm, nói chậm").
- `tag`: tag cảm xúc v3 như `[warm]`, `[excited]`, `[whispers]`.
- Lời voice tự ghép từ cột `loi` của các cảnh; ghi chú `(cười)` trong lời → tự đổi thành `[cười]`.
- ~4 tiếng/giây → lời mỗi cảnh phải vừa thời lượng cảnh.

## 5. Ghép + dựng
```
node merge-variants.js <ngày>
node build.js
```
- Merge kiểm tra id video / sản phẩm và số prompt = số cảnh. Có cảnh báo → sửa rồi chạy lại.
- Mở dashboard (`node serve.js` → http://localhost:4527), bấm 1 video thắng → tab "Xào lại" kiểm tra prompt + voice hiển thị đúng.

## 6. Báo người dùng (ngắn, gạch đầu dòng)
- Số video đã xào, số bản, số prompt.
- Cảnh báo nếu có (thiếu khung hình, thiếu sản phẩm).
- **Không commit data** (`data/`, `dashboard/img/`, `dashboard/index.html`) — chỉ commit code.
