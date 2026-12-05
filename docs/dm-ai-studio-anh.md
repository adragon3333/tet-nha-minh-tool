# DM AI Studio: cho Local API nhận ảnh (image-to-video)

Xưởng (bật **Ảnh sản phẩm → video**) gửi sang cầu nối `xuong-muse.js`:

- `product_id` → cầu nối tìm `dashboard/img/p/<id>.jpg` (ảnh sản phẩm thật)
- `tiep_noi: { product_id, dang_id }` (chỉ shot 2) → `dashboard/vid/<id>/<D>-s1-last.jpg` (khung cuối shot 1)

Cầu nối chuyển tiếp sang DM AI Studio `POST /v1/videos` thêm trường:

```json
{ "prompt": "...", "aspect_ratio": "9:16", "duration": 10, "native_audio": false,
  "image_paths": ["/…/D1-s1-last.jpg", "/…/img/p/1738220843952669906.jpg"] }
```

Khung nối tiếp (nếu có) đứng trước, ảnh sản phẩm sau. Prompt đã dặn: ảnh 1 = khung cuối clip trước, ảnh còn lại = ảnh shop, chỉ chép hình dáng/màu/hoạ tiết sản phẩm, không chép bố cục, logo, chữ quảng cáo.

## Việc cần sửa trong DM AI Studio

Hiện `src/core/muse2api_engine.py` (`do_POST`) chỉ đọc `prompt`, `aspect_ratio`, `native_audio`, `duration`, bỏ qua mọi trường khác. Hàng đợi bên trong đã hỗ trợ ảnh (`add_prompt_task(..., image_paths=[...])`, tối đa 4 ảnh + video). Chỉ cần đọc thêm `image_paths` và kiểm tra trước khi đưa vào:

```python
paths = data.get('image_paths') or []
ok_ext = ('.jpg', '.jpeg', '.png', '.webp')
if not (isinstance(paths, list) and len(paths) <= 3 and all(
        isinstance(p, str) and os.path.isabs(p) and os.path.isfile(p) and p.lower().endswith(ok_ext)
        for p in paths)):
    raise ValueError()
task = engine.video_engine.add_prompt_task(
    prompt, aspect_ratio=data.get('aspect_ratio', '16:9'),
    native_audio=bool(data.get('native_audio', True)),
    duration=int(data.get('duration', 5)),
    image_paths=paths)
```

Body chỉ chứa đường dẫn (vài trăm byte) nên giới hạn 64KB hiện tại vẫn đủ.

Sau khi sửa: khởi động lại DM AI Studio và cầu nối (`node xuong-muse.js` hoặc `node serve.js`), bật nút **Ảnh sản phẩm → video** trong tab Xưởng.

Lưu ý: nếu DM AI Studio chưa sửa mà vẫn bật nút, API bỏ qua ảnh → video vẫn chỉ theo chữ (không báo lỗi). Kiểm tra trong hàng đợi DM AI Studio xem tác vụ có đính kèm ảnh không.
