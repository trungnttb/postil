# Kiến trúc

[English](../architecture.md)

## Khi mở một file

1. `detect.js` chạy trước khi trang hiện ra, trên file Markdown ở máy, GitHub raw và các trang đã được cho phép. Nếu trang là Markdown đang hiện dạng chữ thuần, script tạm ẩn trang và nhờ background khởi động phần đọc.
2. Background đưa `viewer.css` và `viewer.js` vào tab đó. Địa chỉ trang không đổi.
3. Phần đọc thay nội dung trang, tách tài liệu thành từng đoạn lớn và hiển thị từng đoạn.
4. Gặp công thức hoặc sơ đồ, phần đọc xin background đúng một script vẽ loại đó.

## Thư mục

| Thư mục | Nội dung |
|---|---|
| `src/core` | Xử lý Markdown, so sánh thay đổi, prompt, cài đặt, bản dịch |
| `src/viewer` | Trang mà người dùng nhìn thấy: `app.tsx` giữ trạng thái, `document-view.ts` hiển thị nội dung, `source-view.ts` hiển thị mã nguồn Markdown, `hooks.ts` lo lưu trữ và tự tải lại |
| `src/renderers` | Mỗi loại sơ đồ một script, thêm một script cho công thức |
| `src/extension` | Các file khởi chạy: background, nhận diện file, trang đọc, popup, tab in |
| `static` | Manifest, trang HTML, icon, tên và mô tả trên cửa hàng |
| `test` | Unit test, test trên trình duyệt và các tài liệu dùng cho test |
| `samples` | Tài liệu mẫu; ảnh trong README chụp từ `samples/showcase` |
| `scripts`, `store` | Build, đóng gói, phát hành; nội dung và ảnh cho store |
| `design`, `mockups` | Các bản logo và mockup đã duyệt |

## Nên biết trước khi sửa code

- **Tự tải lại.** File trên máy và localhost được đọc lại hai lần mỗi giây khi tab đang hiện; trang khác thì không. Background là bên đọc file, vì trang không được đọc địa chỉ `file://` của chính nó. Một đoạn được coi là vừa đổi khi nội dung nguồn của nó khác bản trước; các chỗ đã đánh dấu được giữ nguyên cho tới khi người đọc bấm xoá dấu.
- **Vị trí đang đọc.** Background lưu đoạn nằm trên cùng cửa sổ bằng số thứ tự và mã băm nội dung của đoạn đó, nên vẫn tìm lại được khi file đã sửa hoặc cửa sổ đổi độ rộng. Trang cuộn tới đó ngay khi mở, rồi chỉnh lại lần nữa khi vẽ xong mọi sơ đồ, trừ khi người đọc đã tự cuộn. Địa chỉ có sẵn tiêu đề thì trang tới tiêu đề đó.
- **Ghi chú.** Ghi chú lưu đoạn trích và phần chữ ngay trước đó, không lưu vị trí, nên sửa chỗ khác trong file thì ghi chú vẫn đúng chỗ. Đoạn trích không còn thì ghi chú báo cho người đọc biết. Ghi chú tạo ở chế độ Nguồn được tìm chính xác từng ký tự trong mã nguồn; khi chuyển sang chế độ Đọc thì chỉ so chữ cái và chữ số, vì các ký hiệu Markdown không còn hiện ra.
- **PDF.** Trang tự in. GitHub raw bỏ qua lệnh `print()`, nên ở đó một bản sao được mở trong tab của extension để in, dùng chung stylesheet. Cả hai cách đều in theo giao diện sáng.
- **Quyền truy cập.** File trên máy và GitHub raw được xin lúc cài. Trang khác chỉ được xin khi người đọc bật trong popup.
