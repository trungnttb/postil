"""Set up four identical copies of a plan and print the old and new prompt for each."""
import pathlib, re
root = pathlib.Path(__file__).parent.parent / "ptest"
DOC = """# Chuyển đăng nhập từ JWT sang session cookie

Kế hoạch cho dịch vụ web. Người dùng đang đăng nhập không bị đăng xuất khi chuyển.

## Mục tiêu

- Khoá một tài khoản là phiên của tài khoản đó mất hiệu lực ngay.
- Không còn lưu token trong `localStorage`.
- API cho app di động giữ nguyên.

## Các bước

### Đổi API đăng nhập

Khi đăng nhập thành công, server tạo một dòng trong bảng `sessions` và trả về cookie. Cookie có `HttpOnly`, nên JavaScript trên trang không đọc được.

### Giữ đăng nhập cho người dùng cũ

Trong 14 ngày, API nhận cả JWT lẫn cookie. Request nào còn dùng JWT thì được cấp cookie mới.

## Rủi ro

| Rủi ro | Dấu hiệu | Cách xử lý |
|---|---|---|
| Thêm truy vấn ở mỗi request | Thời gian phản hồi tăng | Đánh index cho `sessions.id` |
| Bảng `sessions` phình to | Dung lượng đĩa tăng đều | Xoá phiên hết hạn mỗi đêm |
"""
NOTES = [("Mục tiêu", "Khoá một tài khoản là phiên của tài khoản đó mất hiệu lực ngay.", "chỗ này là như nào"),
         ("Đổi API đăng nhập", "Cookie có HttpOnly, nên JavaScript trên trang không đọc được.", "Ghi thêm thời hạn của cookie là 30 ngày."),
         ("Rủi ro", "Xoá phiên hết hạn mỗi đêm", "Nói rõ chạy bằng cron lúc 2 giờ sáng.")]
src = (root.parent / "build" / "boards.py").read_text(encoding="utf-8")
PRE, SUF = (eval(re.search(rf'^{k} = (".*")$', src, re.M).group(1)) for k in ("PRE", "SUF"))
for name in ("old1", "old2", "new1", "new2"):
    d = root / name; d.mkdir(parents=True, exist_ok=True)
    f = d / "ke-hoach-session.md"; f.write_text(DOC, encoding="utf-8")
    if name[:3] == "old":
        p = f"Sửa file {f} theo các ghi chú sau. Phần không được nhắc tới thì giữ nguyên.\n\n" + "\n\n".join(f'{i}. Mục "{s}"\n> {q}\n\n{t}' for i, (s, q, t) in enumerate(NOTES, 1))
    else:
        p = PRE.replace("{file}", str(f)) + "\n\n<notes>\n" + "\n".join(f'<note index="{i}">\n<section>{s}</section>\n<quote>\n{q}\n</quote>\n<request>\n{t}\n</request>\n</note>' for i, (s, q, t) in enumerate(NOTES, 1)) + "\n</notes>\n\n" + SUF
    if name[-1] == "1": print("=====", name); print(p)
(root / "orig.md").write_text(DOC, encoding="utf-8")
