---
title: Session plan
owner: web
---

# Chuyển đăng nhập từ JWT sang session cookie

Kế hoạch cho dịch vụ web. Người dùng đang đăng nhập không bị đăng xuất khi chuyển.

## Mục tiêu

- Khoá một tài khoản là phiên của tài khoản đó mất hiệu lực ngay.
- Không còn lưu token trong `localStorage`.
- API cho app di động giữ nguyên.

## Hiện trạng

Trình duyệt giữ JWT và tự gửi kèm mỗi request. Server chỉ kiểm tra chữ ký, nên không thu hồi được token trước khi hết hạn.[^1] Độ trễ là $t = \frac{d}{v}$ giây.

```
+-----------+   Bearer JWT    +---------+   user_id   +------------+
|  Browser  | --------------> |   API   | ----------> |  Postgres  |
+-----------+                 +---------+             +------------+
```

## Các bước

### Đổi API đăng nhập

Khi đăng nhập thành công, server tạo một dòng trong bảng `sessions` và trả về cookie.

```ts
const session = await db.sessions.create({ userId: user.id, expiresAt: addDays(new Date(), 30) });
res.cookie('sid', session.id, { httpOnly: true, secure: true });
```

> [!WARNING]
> Bật bảo vệ CSRF trước khi bật cookie.

> [!NOTE]
> Xem thêm [tài liệu](./diagrams.md).

### Giữ đăng nhập cho người dùng cũ

Trong 14 ngày, API nhận cả JWT lẫn cookie.[^2]
Bật ghi cookie ở server.

```mermaid
flowchart LR
  A[Trình duyệt] -->|gửi cookie| B[API]
  B --> C{Phiên còn hạn?}
```

## Rủi ro

| Rủi ro | Dấu hiệu | Cách xử lý |
|---|---|---|
| Thêm truy vấn ở mỗi request | Thời gian phản hồi tăng | Đánh index cho `sessions.id` |
| Bảng sessions lớn dần | Nhiều dòng đã hết hạn | Xoá phiên hết hạn mỗi đêm |

## Kiểm tra trước khi xong

- [x] Đăng nhập mới tạo đúng một phiên
- [ ] Người đang dùng JWT không bị đăng xuất

[^1]: Muốn thu hồi thì phải lưu thêm danh sách token bị chặn.
[^2]: 14 ngày là thời hạn của JWT hiện tại.
