# Các quyết định thiết kế

[English](../decisions.md)

Tất cả được duyệt ngày 31/12/2026.

| # | Quyết định | Lý do |
|---|---|---|
| D1 | Bố cục kiểu macOS: mục lục, nội dung, bảng tuỳ chỉnh; hai bảng bên kéo được để đổi độ rộng, có mức nhỏ nhất và lớn nhất; mọi cách hiển thị đều chỉnh được | Chọn từ ba bản mockup |
| D2 | Tạo ghi chú bằng nút nổi hoặc menu chuột phải; sao chép từng ghi chú hoặc tất cả | Cần cả hai cách; nhiều khi chỉ gửi một ghi chú |
| D3 | Không hỗ trợ sơ đồ viết bằng ngôn ngữ D2 (d2lang) | Chủ dự án bỏ |
| D4 | Viết code mới, chỉ tham khảo simov/markdown-viewer | Tự quyết định được cấu trúc code, tối ưu tốc độ và dung lượng |
| D5 | Làm Chrome và Edge, Firefox sau | Edge dùng chung file ZIP; Firefox cần manifest riêng và mặc định không cho mở file trên máy |
| D6 | Hiển thị ngay trong trang đang mở | Địa chỉ không đổi nên tải lại, lịch sử và link tương đối vẫn chạy đúng |
| D7 | TypeScript, Preact, markdown-it | markdown-it cho biết số dòng trong file, cần cho đánh dấu thay đổi và prompt |
| D8 | Sáu loại sơ đồ, gặp loại nào mới tải loại đó | Sáu thư viện vẽ cộng lại khoảng 9 MB |
| D9 | Mọi thứ lưu trong trình duyệt | Tài liệu có thể là tài liệu riêng tư |
| D10 | Bản đầu có công thức toán và PDF | Chủ dự án yêu cầu |
| D11 | Logo số 4: bên trái là mấy dòng chữ, giữa là dấu `}`, bên phải là ô vàng tượng trưng cho ghi chú | Chọn từ mười bản vẽ |
| D12 | Tiếng Anh, Việt, Nhật, Trung giản thể, Hàn | Chủ dự án yêu cầu |
| D13 | Giấy phép MIT; bản đầu trên store tải lên bằng tay, các bản sau push tag là tự đẩy lên | API của store không tạo được mục mới |
| D14 | Sơ đồ không tải ảnh và dữ liệu từ bên ngoài, trừ khi người dùng cho phép trong cài đặt; script và CSS từ bên ngoài luôn bị chặn, nên không dùng được theme và icon của PlantUML | Mở tài liệu không được để máy chủ khác biết, và store cấm chạy script nằm ngoài gói extension |
| D15 | Trang web đọc được file phông chữ toán của Postil, nên một trang có thể biết máy bạn đã cài Postil | Phông chữ phải dùng được ngay trong trang đang hiển thị tài liệu |
