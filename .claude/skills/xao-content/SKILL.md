---
name: xao-content
description: Xào lại content từ video TikTok THẮNG cho kênh "Tết Nhà Mình" — 6 bản/video, kèm prompt video AI từng cảnh (chân thật, bám video mẫu) và kịch bản voice ElevenLabs. Dùng khi người dùng nói "xào content", "làm bản xào", "viết kịch bản", "viết lời thoại", "viết prompt video", hoặc bước 4 (kịch bản sản phẩm) và 5–5b của QUY-TRINH-SANG.md. Mọi kịch bản có giỏ hàng đều theo mục 3a–3c (nghiên cứu sản phẩm, thiên biến vạn hoá, Mở bài – Thân bài – Kết bài).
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

## 3a. Nghiên cứu sản phẩm — bắt buộc trước khi viết bất kỳ kịch bản nào
Áp dụng cho **mọi sản phẩm win** quét được (kịch bản sản phẩm ở bước 4 QUY-TRINH-SANG và bản xào gắn `san_pham_id`).
Không nghiên cứu = không viết. Mỗi sản phẩm một hồ sơ riêng, không dùng chung mẫu câu cho mọi sản phẩm.
1. `data/products.json`: đọc **tên đầy đủ** (`title`) + `categoryPath` — tên thường lộ số lượng, kích thước, chất liệu, dịp dùng.
2. **Mở ảnh** `dashboard/img/p/<pid>.jpg`: đếm mẫu, đọc chữ trên sản phẩm, màu, bộ sưu tập, phụ kiện kèm theo.
3. **Mọi video đang bán sản phẩm** (`products.json → videos`): caption, `transcript`, ảnh bìa, khung hình. Ghi lại người bán khác nhấn vào điểm gì, video nào thắng nhờ góc nào, khách hay hỏi gì.
4. Ghi hồ sơ vào `san_pham[].nghien_cuu` (trong `data/analysis/<ngày>.json`):
   `{la_gi, cho_ai, khoanh_khac_tet, diem_an_tien, thac_mac, chua_chac, hinh_dang_en, mau_win_en}`
   - `diem_an_tien`: điều **nhìn thấy được trong ảnh/video** khiến người xem muốn mua (vd "có bộ chú dê đúng năm Đinh Mùi").
   - `chua_chac`: chi tiết chưa xác minh được (kích thước, chất liệu…) → không khẳng định trong lời thoại.
   - `hinh_dang_en`: **tiếng Anh**, tả đúng hình dáng thật nhìn từ ảnh sản phẩm: hình khối (vuông / dài / tròn), cỡ ước lượng, màu, các mẫu in, chữ in, bao bì. Xưởng đặt câu này lên đầu mọi prompt shot — công cụ tạo video chưa nhận ảnh nên thiếu câu này là AI tự bịa ra sản phẩm khác.
   - `mau_win_en`: **tiếng Anh**, tả cách quay của video mẫu đã win (xem ảnh bìa `dashboard/img/v/<id>.jpg` + khung hình): cỡ cảnh, ai cầm (tay trẻ, móng làm đẹp…), ánh sáng, nền, động tác đơn giản. Xưởng ưu tiên câu này hơn chi tiết cảnh. Tránh cảnh thao tác phức tạp (gấp tiền, xé, viết) — AI vẽ tay hỏng.
Kịch bản phải dùng ít nhất 1 `diem_an_tien` và trả lời ít nhất 1 `thac_mac` hoặc gắn đúng `khoanh_khac_tet` của sản phẩm đó.

## 3b. Thiên biến vạn hoá — cùng khung, không bản nào giống bản nào
**Mỗi sản phẩm win = 6 kịch bản = 6 dạng video cố định D1–D6** (`config.json → dang_kich_ban`), ghi `dang_id` + `dang: "D3 · Kể chuyện cảm xúc"`:
D1 Cận tay khoe sản phẩm · D2 Giải đáp thắc mắc · D3 Kể chuyện cảm xúc · D4 Khoảnh khắc gia đình / trò chơi · D5 Trước – sau · D6 Mẹo / liệt kê 3 ý.
Dạng cố định để người dùng đăng cả 6, so được **dạng nào win trên nhiều sản phẩm**, rồi nhân bản đúng dạng đó.
Mẫu đủ 6 dạng: 6 sản phẩm trong `data/analysis/2026-12-04.json`.

Khung **Mở bài → Thân bài → Kết bài** giữ cố định. Nội dung bên trong thì đổi theo từng sản phẩm, từng bản:
- **Kiểu mở bài** (xoay vòng, không lặp trong cùng sản phẩm): chào + câu hỏi tò mò · chào + khoe "ơ xinh vậy" · chào + kể chuyện nhà mình · chào + nỗi lo ngày Tết · chào + sự thật bất ngờ · chào + đếm ngược.
- **Lời chào** cũng đổi: "Chào cả nhà nè…", "Cả nhà ơi…", "Mấy chị em ơi…", "Nhà mình ơi…", "Hello cả nhà…", "Ông bà mình hay nói…".
- **Người nói / khoảnh khắc Tết / dạng video** khác nhau giữa các bản (mẹ bỉm, con đi làm xa, bà, cặp đôi trẻ · mùng 1, 28 Tết, về quê, đi chợ Tết · thử nghiệm, so sánh, kể chuyện, ASMR, liệt kê).
- **Kết bài**: lời chúc hợp sản phẩm (lì xì → "nhiều lộc"; đèn trang trí → "nhà mình rực rỡ"; đồ ăn → "Tết đầm ấm, ngọt ngào"), không lặp một câu chúc cho mọi video.
- Không có hai kịch bản trong cùng một ngày mở bài giống nhau (lệnh kiểm tra báo lỗi nếu trùng 6 chữ đầu).

## 3c. Lời thoại — phải nghe như người thật kể cho người nhà
Áp dụng cho cột `loi` ở **mọi kịch bản có giỏ hàng** (bản xào và kịch bản sản phẩm trong `data/analysis`).
Lời ngang, đọc như văn quảng cáo = hỏng, viết lại.

Trước khi viết, **đặt mình là người đang lướt TikTok**:
- 2 giây đầu nghe câu này có muốn dừng lại không? (tò mò, thấy mình trong đó, thấy "ơ xinh vậy")
- Nghe xong có tự nghĩ "cái này hợp nhà mình / mua cho mẹ, cho mấy đứa nhỏ" không?
- Có câu nào nghe như đang bị bán hàng không? Có thì bỏ.

Cấu trúc bắt buộc — mỗi cảnh ghi `phan` (dashboard hiện dưới cột Giây):
- **Mở bài** (0–4s): **chào hỏi ngắn** ("Chào cả nhà nè…", "Cả nhà ơi…") nối liền **hook** trong cùng một câu. Lời chào tối đa ~1 giây, không chào dài làm mất hook.
- **Thân bài**: 1–2 cảnh, một ý chính, gắn sản phẩm với khoảnh khắc Tết.
- **Kết bài** (4–6s cuối): CTA mềm (giỏ hàng) + **lời chúc Tết** ("chúc cả nhà mình Tết thật đủ đầy").
Ví dụ: `{phan: 'Mở bài', giay: '0–4', hinh, loi: 'Chào cả nhà nè… Tết này nhà mình lì xì bằng mấy bé xíu này đó.', chu}`.
Trong `data/bien-the/<ngày>.js`: mỗi cảnh viết `[giay, hinh, loi, chu, phan]` và cho hàm `K` map thêm `phan`.

Cách viết:
- Nói như kể cho chị em, bạn thân: câu ngắn, từ đệm tự nhiên (`nè`, `nha`, `á`, `ta`, `luôn`, `xíu`), ngắt nghỉ bằng `…`.
- Gắn sản phẩm vào **khoảnh khắc Tết cụ thể**: sáng mùng 1, lì xì ông bà, mấy đứa nhỏ xếp hàng chúc Tết, dọn nhà 28 Tết, về quê.
- Lời nói cái **mắt chưa thấy** (dùng cho ai, lúc nào, cảm giác); số liệu khô (60 cái, 6 màu) để ở chữ trên màn hình.
- Một video = một ý chính. Không liệt kê tính năng.
- CTA cuối mềm: "để ở giỏ hàng nha", "nhà nào cần thì xem giỏ hàng". Không "mua ngay", "giá sốc", "số lượng có hạn".
- **Chỉ nói điều thật** về sản phẩm (xem tên + ảnh `dashboard/img/p/<pid>.jpg`). Không bịa giá, chất liệu, độ dày, "mình dùng 3 năm rồi". Không đóng vai người mua review thật.
  Chi tiết chưa chắc (vừa tiền không, kích thước) → ghi `(kiểm tra hàng thật)` ở cột `hinh` để người dùng xác nhận.
- Nhịp ~4 tiếng/giây: đếm tiếng mỗi câu, không vượt thời lượng cảnh.

Ví dụ:
- ❌ "Set sáu mươi cái ở giỏ hàng nha." / "Sản phẩm đẹp, giá rẻ, mua ngay."
- ✅ "Nhà nào đông cháu như nhà mình… một set là lì xì đủ cả Tết luôn nha."

Tự chấm trước khi lưu: **đọc to cả lời**. Nghe như người thật nói chuyện, không vấp, có ít nhất 1 câu làm người xem thấy nhà mình trong đó → mới đạt.

Sau khi ghi file, chạy **`npm run kiem-tra -- <ngày>`** (merge-variants cũng tự chạy). Hết lỗi mới báo người dùng.
Lệnh này kiểm tra: đủ Mở bài / Thân bài / Kết bài, lời không vượt ~4 tiếng/giây, kết bài có lời chúc, không có câu quảng cáo cấm, mở bài không trùng nhau, sản phẩm có `nghien_cuu`, mỗi sản phẩm đủ 6 dạng D1–D6.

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

## 5. Ghép
```
npm run merge -- <ngày>
```
- Merge kiểm tra id video / sản phẩm và số prompt = số cảnh. Có cảnh báo → sửa rồi chạy lại.
- Mở dashboard (`npm start` → http://localhost:4527, app React đọc thẳng data, không cần build), bấm 1 video thắng → tab "Xào lại" kiểm tra prompt + voice hiển thị đúng.

## 6. Báo người dùng (ngắn, gạch đầu dòng)
- Số video đã xào, số bản, số prompt.
- Cảnh báo nếu có (thiếu khung hình, thiếu sản phẩm).
- **Không commit data** (`data/`, `dashboard/img/`, `dashboard/index.html`) — chỉ commit code.

## 7. Prompt "giống video mẫu" theo yêu cầu → `data/prompt-sp/<product_id>__<video_id>.json`
Người dùng vào **Sản phẩm → Chi tiết** (`/san-pham/<id>`), chọn 1 video mẫu, bấm "Gửi yêu cầu" → `data/yeu-cau-prompt.json`.
Claude xử lý theo lượt (tác vụ 6h sáng, hoặc khi người dùng nhắn "xử lý yêu cầu prompt"):
1. `npm run yeu-cau` → liệt kê yêu cầu đang chờ + mọi đầu vào (ảnh sản phẩm, nghiên cứu, khung hình 2 ảnh/giây, lời thoại, ghi chú, đường dẫn file kết quả).
2. **Xem từng khung hình** (`dashboard/img/f/<video_id>/<n>.jpg`) → lập bảng shot: mỗi lần đổi cảnh / đổi hành động = 1 shot ≤ 10s. Ghi: cỡ cảnh, góc máy, tay đặt đâu, cầm thế nào, động tác từng giây, tốc độ, bối cảnh, ánh sáng, đạo cụ.
   Chưa có khung hình (< 16) → vẫn viết theo ảnh bìa + lời thoại, ghi rõ trong `luu_y` và nhắc người dùng mở video trong Chrome để extension chụp.
3. **Xem ảnh sản phẩm thật** (`dashboard/img/p/<pid>.jpg`) → `san_pham.hinh_dang_en`: hình dáng, tỉ lệ, chất liệu, màu, hoa văn, chữ in (tiếng Anh, chính xác, không tô vẽ).
4. Mỗi shot viết **2 bước** (tiếng Anh):
   - `khung_dau` = prompt **ảnh tĩnh** khung đầu: cỡ cảnh + góc, vị trí tay + sản phẩm (gọi là "the product from the attached photo"), bối cảnh, ánh sáng — **giống khung hình mẫu** nhưng đúng sản phẩm mình. `ref: true` nếu có sản phẩm.
   - `chuyen_dong` = prompt **ảnh → video**: chỉ tả chuyển động, theo giây ("0–2s: … 2–5s: …"), tốc độ, chuyển động máy; một hành động đơn giản/giai đoạn.
   - `khung_cuoi` (tuỳ chọn): trạng thái cuối shot.
   - `mau`: số thứ tự khung hình mẫu tương ứng (để người dùng so). `loi` / `chu`: lời voice / chữ CapCut của shot.
   - Không lặp phong cách / danh sách tránh — dashboard tự ghép `phong_cach_anh` / `phong_cach` + `tranh`.
5. Ghi file JSON:
```json
{ "product_id": "...", "video_id": "...", "yeu_cau_id": "yc...", "ngay": "2026-12-05",
  "tom_tat": "vì sao video mẫu ăn + cách mình làm giống (tiếng Việt)",
  "boi_canh": "bối cảnh/ánh sáng/đạo cụ giữ theo mẫu (tiếng Việt)", "luu_y": ["..."],
  "san_pham": { "ten": "...", "hinh_dang_en": "...", "anh": ["img/p/<pid>.jpg"] },
  "shots": [ { "giay": "0–6s", "ten": "...", "mau": [0,1,2], "khung_dau": "...", "chuyen_dong": "...", "khung_cuoi": "...", "ref": true, "loi": "...", "chu": "...", "ghi_chu": "..." } ],
  "voice": { "giong": "...", "settings": "...", "kich_ban": "..." }, "capcut": ["..."] }
```
6. Chạy lại `npm run yeu-cau` → hết lỗi, yêu cầu biến khỏi danh sách chờ. Trang chi tiết tự hiện kết quả.
