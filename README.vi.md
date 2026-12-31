<p align="center">
  <img src="static/icons/128.png" width="96" alt="Logo Postil">
</p>

<h1 align="center">Postil</h1>

<p align="center">
  Đọc file Markdown thoải mái, ghi chú ngay tại chỗ để AI sửa.<br>
  Extension cho Chrome: mở file Markdown thành trang dễ đọc và gom ghi chú của bạn thành prompt.
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Tiếng Việt</b>
</p>

![Bài viết về Sao Hỏa mở bằng Postil: mục lục bên trái, tiêu đề và hình minh hoạ trong nội dung](docs/images/read.vi.png)

AI hay viết ra những file Markdown dài: kế hoạch, báo cáo, tài liệu thiết kế. Postil giúp bạn đọc chúng dễ hơn. Thấy chỗ cần sửa thì bạn ghi chú ngay ở đó, khỏi phải tả lại cho AI biết nó nằm ở đâu.

## Ghi chú thành prompt

![Hai câu được tô vàng, ghi chú của chúng nằm ở bảng bên phải](docs/images/notes.vi.png)

Bôi đen một đoạn, bấm **Ghi chú cho AI** hoặc bấm chuột phải, rồi viết điều cần sửa. Bạn có thể sao chép từng ghi chú hoặc tất cả. Prompt có sẵn đường dẫn file, số dòng, đoạn trích và yêu cầu của bạn:

```xml
<note index="1" line="28">
<section>Đường bay</section>
<quote>
Gần như cả chuyến đi, động cơ tắt.
</quote>
<request>
Ghi rõ là bao nhiêu ngày.
</request>
</note>
```

Phần mở đầu và kết thúc của prompt sửa được theo ý bạn. Khi xem mã nguồn Markdown cũng ghi chú được.

## Thấy ngay chỗ AI vừa sửa

![Danh sách vừa sửa có vạch đánh dấu, mục lục có chấm, thanh công cụ có số chỗ thay đổi](docs/images/changes.vi.png)

Mỗi khi file trên máy được lưu, trang tự cập nhật theo. Chỗ vừa đổi được đánh dấu trong nội dung và trong mục lục, còn vị trí bạn đang đọc giữ nguyên.

## Sơ đồ, công thức và ảnh

![Biểu đồ, bảng và công thức trong giao diện tối](docs/images/diagrams.vi.png)

- **Sơ đồ:** Mermaid, Graphviz, PlantUML, Vega-Lite, Nomnoml và WaveDrom. Phóng to, kéo, zoom hoặc xem toàn màn hình.
- **Công thức toán:** dùng KaTeX, trong dòng hoặc thành khối riêng.
- **Các cú pháp Markdown khác:** bảng, checklist, chú thích cuối trang, khung cảnh báo, tô màu code, thông tin đầu file.
- **PDF:** lưu nội dung tài liệu, không kèm mục lục và bảng tuỳ chỉnh.

Khi một sơ đồ bị lỗi, Postil hiện nội dung lỗi. Bấm nút ghi chú trên sơ đồ, Postil tạo sẵn một ghi chú kèm lỗi đó để bạn gửi cho AI.

## Chỉnh theo ý bạn

![Bộ màu Coffee, phông chữ có chân và bảng tuỳ chỉnh](docs/images/themes.vi.png)

Có chế độ sáng và tối, bảy bộ màu, hai mức mật độ, ba kiểu phông chữ; chỉnh được cỡ chữ, độ rộng cột, khoảng cách dòng và thêm CSS riêng. Mục lục và bảng tuỳ chỉnh kéo được để đổi độ rộng, hoặc ẩn đi. Giao diện có tiếng Anh, Việt, Nhật, Trung giản thể và Hàn.

## Dữ liệu nằm trên máy bạn

Cài đặt và ghi chú được lưu trong trình duyệt. Postil không có máy chủ, không cần tài khoản và không thu thập số liệu sử dụng. Postil chỉ chạy trên file trong máy bạn, trên GitHub raw và trên những trang web bạn đã bật Postil. Xem [chính sách quyền riêng tư](docs/_vi/privacy.md).

## Cài đặt

Cần Chrome 123 trở lên. Tải file ZIP ở trang [Releases](https://github.com/trungnttb/postil/releases) rồi giải nén, hoặc tự build thư mục `dist` bằng Node.js 24 trở lên:

```bash
npm install --ignore-scripts
npm run build
```

1. Mở `chrome://extensions` và bật **Developer mode** (Chế độ dành cho nhà phát triển).
2. Bấm **Load unpacked** rồi chọn thư mục vừa giải nén, hoặc `dist`.
3. Vào **Details** của Postil và bật **Allow access to file URLs**.
4. Mở một file `.md` bất kỳ bằng Chrome. Các file trong [samples](samples/) có đủ mọi tính năng để bạn thử.

Muốn dùng trên trang khác: mở trang đó, bấm biểu tượng Postil rồi chọn bật cho trang.

## Tham gia phát triển

- [Hướng dẫn cho người và AI sửa code](_vi/AGENTS.md)
- [Kiến trúc](docs/_vi/architecture.md) và [các quyết định thiết kế](docs/_vi/decisions.md)
- [Cách phát hành](docs/_vi/release.md)

## Giấy phép

[MIT](LICENSE). Ý tưởng ban đầu lấy từ [simov/markdown-viewer](https://github.com/simov/markdown-viewer); Postil không dùng code của dự án đó. Giấy phép của các thư viện đi kèm nằm trong file `THIRD-PARTY-LICENSES.txt` của mỗi bản build.
