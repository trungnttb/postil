# Hướng dẫn sửa code Postil

[English](../AGENTS.md)

Postil là extension cho Chrome (Manifest V3, TypeScript, Preact, markdown-it), mở file Markdown thành trang dễ đọc và gom ghi chú của người đọc thành prompt cho AI. Đọc [kiến trúc](../docs/_vi/architecture.md) trước khi sửa phần mở trang, tự tải lại hoặc in; đọc [các quyết định thiết kế](../docs/_vi/decisions.md) trước khi muốn đổi một lựa chọn đã chốt.

## Lệnh

| Lệnh | Việc làm |
|---|---|
| `npm install --ignore-scripts` | Cài thư viện |
| `npm run build` | Đóng gói extension vào `dist/` |
| `npm run dev` | Tự build lại mỗi khi sửa code; sau đó tải lại extension trong Chrome |
| `npm run check` | Kiểm tra kiểu TypeScript |
| `npm test` | Chạy unit test |
| `npm run test:e2e` | Chạy bản trong `dist/` trên Chromium, nên phải build trước. Chỉ chạy một vài phần: `node test/e2e/run.mjs notes pdf`. Thêm `BROWSER=chrome` hoặc `BROWSER=msedge` để chạy trên trình duyệt đã cài, giống CI |
| `npm run icons` | Tạo lại `static/icons` từ `design/logo/option-4*.svg` |
| `npm run screenshots` | Chụp lại `docs/images` và `store/images` từ các file trong `samples/`; phải build trước |
| `npm run package` | Build rồi tạo file ZIP cho store trong `release/` |

Test trên trình duyệt, lệnh tạo icon và lệnh chụp ảnh cần cài Chromium một lần: `npx playwright-core install chromium`. Ảnh chụp và PDF của lần test gần nhất nằm trong `.scratch/e2e`; sửa giao diện xong thì mở ra xem.

Một thay đổi được coi là xong khi `check`, `test`, `build` và `test:e2e` đều qua.

## Quy tắc

- **Không hardcode chữ hiển thị trên giao diện.** Mọi chữ người dùng đọc là một key trong `src/core/locales`, có đủ năm ngôn ngữ. Thiếu key hoặc thiếu biến trong chuỗi (như `{file}`) thì unit test báo lỗi. Tên và mô tả extension nằm trong `static/_locales`.
- **Coi mọi tài liệu được mở là có thể chứa mã độc.** HTML trong tài liệu phải đi qua `src/viewer/sanitize.ts`, không chèn vào trang bằng cách khác. Phần tử DOMPurify trả về phải được sao chép rồi mới chèn: Chrome 159 vẫn chạy các đoạn script gắn trên phần tử dù DOMPurify đã xoá chúng. Sửa phần này xong thì chạy nhóm test `pages` trên cả Chrome và Edge, không chỉ trên Chromium.
- **Không gửi gì ra ngoài.** Không analytics, không tải font từ mạng, sơ đồ không được tải gì từ bên ngoài, trừ ảnh và dữ liệu khi người dùng cho phép: kết quả vẽ phải đi qua `src/core/outside.ts`, và `test/e2e/safety.mjs` báo lỗi nếu có bất kỳ request nào. Chính sách quyền riêng tư và form trên store đã cam kết điều này.
- **Không xin thêm quyền** nếu chưa ghi quyết định vào `docs/decisions.md`. Mỗi quyền phải có lý do trong `store/form.md` và làm store duyệt lâu hơn.
- **Chỉ tải thư viện vẽ khi cần.** Thêm loại sơ đồ mới thì tạo một file riêng trong `src/renderers` và khai báo tên trong `src/core/messages.ts`.
- **Giữ nguyên DOM của các đoạn không đổi.** Vị trí cuộn, đoạn đang bôi đen và sơ đồ đã vẽ phụ thuộc vào việc này. Vì vậy nội dung bài và mã nguồn được đưa vào trang mà không qua Preact.
- **Lưu dữ liệu bằng `chrome.storage`.** `localStorage` báo lỗi trên trang bị sandbox như GitHub raw.
- Code, comment và commit message viết bằng tiếng Anh. Comment chỉ ghi ràng buộc mà đọc code không thấy được.

## Thêm gì thì sửa ở đâu

| Muốn thêm | Sửa ở |
|---|---|
| Một cài đặt | `Settings` và `DEFAULTS` trong `src/core/settings.ts`, nút chỉnh trong `src/viewer/settings-panel.tsx`, chữ hiển thị ở mọi ngôn ngữ |
| Một cú pháp Markdown | `src/core/markdown.ts`, một unit test, một ví dụ trong `samples/` |
| Một ngôn ngữ | Một file trong `src/core/locales`, các bảng trong `src/core/i18n.ts`, kiểu `Language` trong `settings.ts`, một thư mục trong `static/_locales`, một bài mô tả trong `store/listing` |
| Một test trên trình duyệt | Một file trong `test/e2e` và tên của nó trong `test/e2e/run.mjs` |

## Những chỗ dễ làm sai

- Ghi chú được tìm lại bằng nội dung đoạn trích, không bằng vị trí. Chế độ Đọc và chế độ Nguồn đều so chính xác từng ký tự; đoạn trích lấy từ chế độ kia thì chỉ so chữ cái và chữ số (`src/viewer/text-index.ts`).
- Vị trí đang đọc được lưu kèm mã băm của địa chỉ, không bao giờ lưu chính địa chỉ, vì chính sách quyền riêng tư đã cam kết như vậy.
- Đặt `contain` lên khung cuộn có thể làm Chrome không vẽ thanh cuộn, và Chrome không vẽ lại thanh cuộn khi dùng `:hover` trực tiếp trên nó. `viewer.css` đã xử lý cả hai.
- Phím Enter trong ô ghi chú phải bỏ qua khi `isComposing` là true, nếu không sẽ hỏng việc gõ tiếng Việt, Nhật, Trung, Hàn.
- Trên GitHub raw, script của trang bị chặn và lệnh `print()` bị bỏ qua. Test những phần này bằng địa chỉ `RAW` trong test harness, vì nó gửi đúng các header đó.
- Phải gọi toàn màn hình ngay trong lúc xử lý cú bấm chuột.

## Tài liệu

Bản tiếng Anh là bản chính. Sửa bản tiếng Anh thì sửa luôn bản tiếng Việt: README có `README.vi.md`, các tài liệu khác nằm trong thư mục `_vi` cùng cấp với bản gốc.

Cách phát hành nằm trong [docs/_vi/release.md](../docs/_vi/release.md). Không push tag `v*` khi chủ dự án chưa yêu cầu, vì tag đó đẩy bản mới lên store.
