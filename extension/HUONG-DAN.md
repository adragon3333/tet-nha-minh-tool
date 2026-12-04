# Cài extension "Tết Nhà Mình – Trợ lý quét TikTok"

1. Mở Chrome (đang đăng nhập TikTok) → gõ `chrome://extensions` → bật **Chế độ dành cho nhà phát triển** (góc phải trên).
2. Bấm **Tải tiện ích đã giải nén** (Load unpacked) → chọn thư mục `tet-nha-minh-tool/extension`.
3. Ghim biểu tượng extension lên thanh công cụ, bấm vào để xem trạng thái.
4. Đảm bảo dashboard đang chạy: trong thư mục `tet-nha-minh-tool` chạy `node serve.js` (hoặc để Claude mở cấu hình `tet-dashboard`).
   Popup báo "● Đã kết nối" là xong.

## Extension làm gì
- Khi bạn lướt / tìm kiếm TikTok: đọc số liệu video mà trang đã tải (view, tim, lưu, giỏ hàng, phụ đề) và gửi về dashboard trên máy bạn (127.0.0.1:4527). Trang lướt chung chỉ giữ video chủ đề Tết.
- Quét ngầm 7h–23h, mỗi 20 phút: mở 1 tab nền xem 1 trang tìm kiếm / hashtag / kênh đối thủ (luân phiên theo `config.json`) + tối đa 4 video thắng cần khung hình, rồi tự đóng tab. Tối đa 80 trang/ngày. Tắt / đổi tần suất trong popup.
- **Kênh của bạn**: sau khi bạn ghi video đã đăng trên dashboard (tab Kịch bản → ô "Ghi video đã đăng"), extension xen trang kênh của bạn vào sau mỗi 4 trang quét để cập nhật view → bảng "Dạng video nào đang win". Sau khi cập nhật code: vào `chrome://extensions` → bấm ↻ (Tải lại) extension.
- Với video THẮNG / ĐANG NỔ: chụp 8 khung hình (3 khung trong 3 giây đầu) để AI đọc cảnh và chữ trên màn hình → content gốc chính xác hơn.

## Không làm
Không đăng bài, không thích / theo dõi / bình luận, không gửi dữ liệu ra ngoài máy bạn. Gặp CAPTCHA → tự dừng 6 giờ (bấm "Bỏ tạm dừng" trong popup sau khi bạn tự xử lý).
