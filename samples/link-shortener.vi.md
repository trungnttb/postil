---
title: Dịch vụ rút gọn link
author: Nhóm Nền tảng
status: Bản nháp
updated: 2026-12-31
---

# Thiết kế dịch vụ rút gọn link

Tài liệu mẫu để thử Postil, số liệu là giả định. Dịch vụ nhận một link dài, trả về link ngắn dạng `https://vd.vn/aZ3kP9x`, rồi chuyển người bấm về địa chỉ gốc.

![Logo Postil](../design/logo/option-4.svg)

## Mục tiêu

- Chuyển hướng trong vòng **50 ms** ở p95.
- Link đã tạo thì *không bao giờ* đổi đích.
- Chịu được ~~500~~ 2.000 lượt bấm mỗi giây.

> [!IMPORTANT]
> Không ghi địa chỉ IP đầy đủ của người bấm vào log.

## Luồng xử lý

```mermaid
flowchart TD
  A[Người dùng bấm link ngắn] --> B{Có trong cache?}
  B -->|Có| E[Trả về 302]
  B -->|Không| C[(Đọc Postgres)]
  C --> D{Tìm thấy?}
  D -->|Có| F[Lưu vào cache] --> E
  D -->|Không| G[Trả về 404]
```

Khi tạo link mới, API phải kiểm tra mã đã tồn tại hay chưa:

```mermaid
sequenceDiagram
  actor U as Người dùng
  participant A as API
  participant D as Postgres
  U->>A: POST /links
  A->>A: Sinh mã 7 ký tự
  A->>D: INSERT mã mới
  alt Mã bị trùng
    D-->>A: Lỗi unique
    A->>A: Sinh mã khác
    A->>D: INSERT lại
  end
  D-->>A: OK
  A-->>U: 201 kèm link ngắn
```

## Độ dài mã

Mỗi ký tự có 62 khả năng (`a-z`, `A-Z`, `0-9`), nên mã 7 ký tự cho $N = 62^7 \approx 3{,}52 \times 10^{12}$ giá trị. Xác suất có ít nhất một cặp trùng khi đã tạo $n$ link:[^1]

$$
P(n) \approx 1 - e^{-n^2 / 2N}
$$

| Số link đã tạo | $n^2 / 2N$ | Xác suất có trùng |
|---:|---:|---:|
| 100.000 | 0,0014 | 0,14% |
| 1.000.000 | 0,142 | 13,2% |
| 10.000.000 | 14,2 | gần 100% |

Vậy từ khoảng một triệu link trở lên, việc sinh lại mã khi trùng là bắt buộc.

## So sánh nơi lưu trữ

Bảng này cố ý có nhiều cột để thử cách hiện bảng rộng.

| Lựa chọn | Độ trễ đọc | Độ bền dữ liệu | Chi phí mỗi tháng | Vận hành | Truy vấn thống kê | Mở rộng | Kết luận |
|:---|---:|:---:|---:|:---|:---|:---|:---:|
| Postgres | 3 ms | Cao | 60 USD | Nhóm đã quen | SQL đầy đủ | Thêm read replica | **Chọn** |
| Redis | 0,5 ms | Tuỳ cấu hình | 90 USD | Đơn giản | Hạn chế | Cluster | Chỉ làm cache |
| DynamoDB | 6 ms | Cao | Theo lượt dùng | Không cần quản lý | Cần thêm dịch vụ khác | Tự động | Không chọn |

## Mã nguồn

```sql
CREATE TABLE links (
  code       char(7) PRIMARY KEY,
  target     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

```ts
const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export function newCode(length = 7): string {
  // Bỏ các byte từ 248 trở lên để mọi ký tự có xác suất bằng nhau.
  let code = '';
  while (code.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length))) if (byte < 248 && code.length < length) code += ALPHABET[byte % 62];
  }
  return code;
}
```

## Phụ thuộc giữa các module

```dot
digraph {
  rankdir=LR
  node [shape=box, style=rounded]
  "routes.ts" -> "links.ts" -> "db.ts"
  "links.ts" -> "cache.ts"
  "links.ts" -> "code.ts"
  "routes.ts" -> "auth.ts" -> "db.ts"
}
```

## Việc cần làm

- [x] Chốt độ dài mã
- [x] Chọn nơi lưu trữ
- [ ] Viết API tạo link
  - [ ] Sinh lại mã khi trùng
  - [ ] Giới hạn số lần gọi
- [ ] Thử tải với 2.000 lượt mỗi giây

## Sơ đồ cố ý viết sai

Đoạn này dùng để xem Postil báo lỗi thế nào. Bấm nút ghi chú trên sơ đồ để nhờ AI sửa.

```mermaid
flowchart LR
  A[API] -->|gọi (POST)| B[Dịch vụ]
```

[^1]: Đây là bài toán ngày sinh nhật, công thức gần đúng khi $n$ nhỏ hơn $N$ nhiều.
