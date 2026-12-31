import json, pathlib, datetime
here = pathlib.Path(__file__).parent
out = here.parent / "canvas" / "project"
out.mkdir(parents=True, exist_ok=True)
rd = lambda n: (here / n).read_text(encoding="utf-8")
RAW = """# Cấp quyền cho Markdown Viewer

Mới cài xong, extension chưa đọc được trang nào. Bạn bật riêng
quyền đọc file trên máy, rồi thêm từng trang web muốn xem.

## Mở file trên máy

1. Mở `chrome://extensions`.
2. Bấm **Details** ở ô Markdown Viewer.
3. Bật **Allow access to file URLs**.

### Tự tải lại khi file thay đổi

Khi bật `autoreload`, extension gửi một request GET mỗi giây
tới file đang mở.[^1]

## Cho phép từng trang web

| Mẫu địa chỉ | Áp dụng cho |
| :- | :- |
| `http://localhost` | Mọi cổng trên máy bạn |
| `*://*` | Tất cả trang web |
"""
FONTS = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600&family=JetBrains+Mono:wght@400;600&family=Literata:opsz,wght@7..72,400;7..72,600;7..72,700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&display=swap"
base = dict(mode="light", acc="blue", font="sans", size=16, width=680, lh=1.65, view="read",
            side=True, insp=True, toc=False, pop=False, num=True, notes=True)
B = dict(font="serif", size=19, lh=1.7)
C = dict(font="book", size=18, lh=1.6, width=640)
boards = [
    ("Main", "a.html", "A · Ba cột, sáng", {}, 0, 0),
    ("B-light", "b.html", "B · Mục lục thu gọn, sáng", B, 1, 0),
    ("C-light", "c.html", "C · Ghi chú bên lề, sáng", C, 2, 0),
    ("A-dark", "a.html", "A · Ba cột, tối", dict(mode="dark", acc="purple"), 0, 1),
    ("B-dark", "b.html", "B · Mục lục thu gọn, tối, đang mở bảng Aa", dict(B, mode="dark", pop=True), 1, 1),
    ("C-dark", "c.html", "C · Ghi chú bên lề, tối", dict(C, mode="dark"), 2, 1),
]
W, H = 1280, 900
index = {"v": 3, "createdOnFiles": {"v": 1, "at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")},
         "title": "Giao diện đọc Markdown kiểu macOS", "launch": {"view": "canvas"}, "pages": [], "boards": {}, "order": [], "notes": {}, "designSystems": []}
for name, src, title, init, col, row in boards:
    css, body = rd(src).split("@@SPLIT@@")
    css = css.replace("<style>", "<style>\n" + rd("base.css"))
    js = rd("logic.js").replace("@@INIT@@", json.dumps({**base, **init})).replace("@@RAW@@", json.dumps(RAW, ensure_ascii=False))
    html = f"""<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="{FONTS.replace('&', '&amp;')}">
{css.strip()}
</helmet>
{body.replace('@@DOC@@', rd('doc.html').strip()).strip()}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
{js}</script>
</body>
</html>
"""
    f = f"{name}.dc.html"
    (out / f).write_text(html, encoding="utf-8")
    index["boards"][f] = dict(x=col * (W + 80), y=row * (H + 120), w=W, h=H, title=title, expand="fill", is_interactive=True)
    index["order"].append(f)
(out / "canvas.json").write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")
print(sorted((p.name, p.stat().st_size) for p in out.iterdir()))
