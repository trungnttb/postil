import json, pathlib, re
here = pathlib.Path(__file__).parent
out = here.parent / "canvas" / "project"
rd = lambda n: (here / n).read_text(encoding="utf-8")
def sub(s, old, new):
    assert s.count(old) == 1, (s.count(old), old[:60])
    return s.replace(old, new)

css, body = rd("a.html").split("@@SPLIT@@")
css = sub(css, "</style>", """.insp{gap:18px}.sw2{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:4px 0;min-height:32px}.sw2 .tx{flex:1}.sw2 .tr{width:34px;height:20px;border-radius:10px;background:var(--mut);position:relative;flex:none}.sw2 .tr:after{content:"";position:absolute;width:16px;height:16px;left:2px;top:2px;border-radius:50%;background:#fff}.sw2[aria-checked=true] .tr{background:var(--accbg)}.sw2[aria-checked=true] .tr:after{left:16px}
.css{width:100%;box-sizing:border-box;height:62px;resize:vertical;font:12px/1.5 var(--mono);color:var(--tx);background:var(--bg);border:1px solid var(--line);border-radius:7px;padding:7px 9px}.css::placeholder{color:var(--mut);opacity:1}
.next{display:flex;align-items:center;gap:7px;height:32px;padding:0 11px;border-radius:8px;white-space:nowrap}.next:hover{background:var(--fill)}.dot{width:7px;height:7px;border-radius:50%;background:var(--ch);flex:none}.ol button{display:flex;align-items:center;gap:8px}.ol .dot{margin-left:auto}.ol [aria-current=true] .dot{background:#fff}
.v{--ch:#b35900;--wbg:#fdf1e0;--wtx:#8a4300}.v[data-theme=dark]{--ch:#ffb454;--wbg:#3a2e1c;--wtx:#ffc67d}
.main{container-type:inline-size}.chg{position:relative}.doc[data-chg=on] .chg:before{content:"";position:absolute;left:-20px;top:3px;bottom:3px;width:4px;border-radius:2px;background:var(--ch)}
.doc .art{line-height:1.3;font-size:12.5px}.doc .art code{font-size:12.5px;white-space:pre}.codebox{position:relative}.copy{position:absolute;right:8px;top:8px;z-index:1;font-size:12px!important;padding:5px 10px;border-radius:7px;background:var(--pop)!important;border:1px solid var(--line)!important}.codebox pre{padding-top:44px}.doc[data-wrap=on] .codebox code{white-space:pre-wrap;overflow-wrap:anywhere}.doc[data-breaks=on] p{white-space:pre-line}
.alert{background:var(--wbg);border-radius:10px;padding:13px 18px;margin:0 0 1.3em}.doc .alert p{margin:0}.doc .alert .at{display:flex;gap:7px;align-items:center;font-weight:600;color:var(--wtx);margin-bottom:3px}
.nw{position:relative}.doc[data-notes=on] .foot{display:none}.doc[data-notes=on] .note{display:block;font:13px/1.5 var(--ui);color:var(--mut);background:var(--code);border-radius:8px;padding:9px 13px;margin:-.4em 0 1.2em}.note b{color:var(--acc);margin-right:4px}
@container(min-width:1010px){.main .doc[data-notes=on]{padding-right:290px}.doc[data-notes=on] .note{position:absolute;left:calc(100% + 32px);top:4px;width:216px;margin:0;padding:0;background:none}}
.doc[data-num=on]{counter-reset:a}.doc[data-num=on] h2{counter-increment:a;counter-reset:b}.doc[data-num=on] h3{counter-increment:b}.doc[data-num=on] h2:before{content:counter(a) ".";color:var(--mut);font-weight:400;margin-right:.5em}.doc[data-num=on] h3:before{content:counter(a) "." counter(b);color:var(--mut);font-weight:400;margin-right:.5em}
.rail{position:absolute;left:8px;top:50%;transform:translateY(-50%);z-index:2;display:flex;flex-direction:column;padding:8px;border-radius:14px;border:1px solid transparent}.rail button{display:flex;align-items:center;gap:12px;height:30px;padding:0 8px 0 4px;text-align:left;border-radius:7px}.rail .t{width:16px;height:3px;border-radius:2px;background:var(--mut);flex:none}.rail button[data-l="3"] .t{width:9px;margin-right:7px}.rail button[aria-current=true] .t{background:var(--acc);height:5px}.rail .x{display:none;white-space:nowrap}.rail:hover,.rail:focus-within{background:var(--pop);border-color:var(--line);box-shadow:var(--sh)}.rail:hover .x,.rail:focus-within .x{display:block}.rail button:hover{background:var(--fill)}
@media(max-width:700px){.next .w{display:none}}
</style>""")
body = body.replace("cap-quyen.md", "ke-hoach-session.md")
body = sub(body, '<div class="seg" role="group" aria-label="Chế độ xem">', '<sc-if value="{{mark}}" hint-placeholder-val="{{ true }}"><button class="next" aria-label="Tới chỗ vừa đổi tiếp theo" onClick="{{nextChange}}"><span class="dot"></span><span class="w">3 chỗ vừa đổi</span><svg class="ico" viewBox="0 0 20 20" aria-hidden="true" style="width: 13px; height: 13px"><path d="M5 8l5 5 5-5"></path></svg></button></sc-if>\n<div class="seg" role="group" aria-label="Chế độ xem">')
body = sub(body, '<div class="panes">', '<div class="panes" style="position: relative">')
body = sub(body, '<sc-if value="{{side}}" hint-placeholder-val="{{ true }}">', '<sc-if value="{{showRail}}" hint-placeholder-val="{{ false }}"><nav class="rail" aria-label="Mục lục thu gọn"><sc-for list="{{items}}" as="h" hint-placeholder-count="7"><button data-l="{{h.l}}" aria-label="{{h.t}}" aria-current="{{h.on}}" onClick="{{h.go}}"><span class="t"></span><span class="x">{{h.t}}</span></button></sc-for></nav></sc-if>\n<sc-if value="{{showSide}}" hint-placeholder-val="{{ true }}">')
body = sub(body, 'onClick="{{h.go}}">{{h.t}}</button>', 'onClick="{{h.go}}">{{h.t}}<sc-if value="{{h.dot}}" hint-placeholder-val="{{ false }}"><span class="dot" role="img" aria-label="Có chỗ vừa đổi"></span></sc-if></button>')
body = sub(body, 'data-font="{{font}}"', 'data-font="{{font}}" data-chg="{{a.mark}}" data-wrap="{{a.wrap}}" data-breaks="{{a.breaks}}" data-notes="{{a.notes}}" data-num="{{a.num}}"')
start, end = body.index('<div><p class="lab">Giao diện</p>'), body.index('</aside></sc-if>')
old = body[start:end]
reset = old[old.index('<button onClick="{{reset}}"'):]
seg = lambda label, lst: f'<div><p class="lab">{label}</p><div class="seg"><sc-for list="{{{{{lst}}}}}" as="o" hint-placeholder-count="2"><button aria-pressed="{{{{o.on}}}}" onClick="{{{{o.pick}}}}">{{{{o.label}}}}</button></sc-for></div></div>\n'
look = seg("Mục lục", "layouts") + old[:old.index('<button onClick="{{reset}}"')].replace('>Giao diện</p>', '>Chế độ màu</p>') + '<label><span class="lab" style="display: block">CSS riêng, đè lên giao diện</span><textarea class="css" spellcheck="false" placeholder=".doc h2 { color: teal }" value="{{css}}" onInput="{{onCss}}"></textarea></label>\n'
content = ('<div><sc-for list="{{switches}}" as="o" hint-placeholder-count="3"><button class="sw2" role="switch" aria-checked="{{o.on}}" onClick="{{o.flip}}"><span class="tx">{{o.label}}</span><span class="tr"></span></button></sc-for></div>\n'
  + seg("Dòng code dài", "wraps") + seg("Chú thích [^1]", "noteOpts") + seg("Xuống dòng trong đoạn", "breakOpts") + seg("Mục lục hiện đến", "depths"))
body = body[:start] + ('<div class="seg" role="group" aria-label="Nhóm tuỳ chỉnh"><sc-for list="{{tabs}}" as="o" hint-placeholder-count="2"><button aria-pressed="{{o.on}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div>\n'
  '<sc-if value="{{tabLook}}" hint-placeholder-val="{{ true }}">' + look + '</sc-if>\n<sc-if value="{{tabContent}}" hint-placeholder-val="{{ false }}">' + content + '</sc-if>\n' + reset) + body[end:]

js = rd("logic.js")
js = re.sub(r"const heads = \[.*?\n    \];", """const heads = [
      ['s1', 2, '1', 'Mục tiêu'], ['s2', 2, '2', 'Hiện trạng'], ['s3', 2, '3', 'Các bước', 1],
      ['s4', 3, '3.1', 'Đổi API đăng nhập', 1], ['s5', 3, '3.2', 'Giữ đăng nhập cho người dùng cũ'],
      ['s6', 2, '4', 'Rủi ro'], ['s7', 2, '5', 'Kiểm tra trước khi xong', 1],
    ];""", js, flags=re.S)
js = sub(js, "const items = heads.filter((h) => h[3]", "const items = heads.filter((h) => h[1] <= s.depth && h[3]")
js = sub(js, ".map(([id, l, n, t]) => ({ l: String(l), n, t,", ".map(([id, l, n, t, c]) => ({ l: String(l), n, t: (s.num ? n + '  ' : '') + t, dot: s.mark && Boolean(c) && (l === 3 || id !== 's3' || s.depth === 2),")
js = js.replace("active = 's6'", "active = 's7'")
js = sub(js, "      ...s, theme, items,", """      ...s, theme, items,
      a: Object.fromEntries(['mark', 'wrap', 'breaks', 'notes', 'num'].map((k) => [k, s[k] ? 'on' : 'off'])),
      showSide: s.side && s.layout === 'three', showRail: s.side && s.layout === 'rail',
      tabLook: s.tab === 'look', tabContent: s.tab === 'content', copyLabel: s.copied || 'Sao chép',
      copy: (e) => {
        const text = e.currentTarget.parentElement.querySelector('code').textContent;
        const done = (label) => { this.setState({ copied: label }); setTimeout(() => this.setState({ copied: '' }), 1600); };
        const fail = () => done('Không chép được');
        try { navigator.clipboard.writeText(text).then(() => done('Đã chép'), fail); } catch (err) { fail(); }
      },
      nextChange: () => this.setState({ view: 'read' }, () => {
        const el = this.el, list = [...el.querySelectorAll('.chg')], top = el.getBoundingClientRect().top;
        this.ci = ((this.ci ?? -1) + 1) % list.length;
        const next = list[this.ci];
        el.scrollTop += next.getBoundingClientRect().top - top - 90;
      }),
      onCss: (e) => {
        if (!this.sheet) { this.sheet = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, this.sheet]; }
        this.sheet.replaceSync(e.target.value);
        this.setState({ css: e.target.value });
      },
      tabs: opts('tab', [['look', 'Giao diện'], ['content', 'Nội dung']]),
      layouts: opts('layout', [['three', 'Luôn hiện'], ['rail', 'Thu gọn']]),
      wraps: opts('wrap', [[false, 'Cuộn ngang'], [true, 'Ngắt dòng']]),
      noteOpts: opts('notes', [[false, 'Cuối trang'], [true, 'Cạnh đoạn']]),
      breakOpts: opts('breaks', [[false, 'Gộp dòng'], [true, 'Giữ nguyên']]),
      depths: opts('depth', [[2, 'Cấp 2'], [3, 'Cấp 3']]),
      switches: [['mark', 'Đánh dấu chỗ vừa đổi'], ['reload', 'Tự tải lại khi file đổi'], ['num', 'Đánh số tiêu đề']].map(([k, label]) => ({ label, on: s[k], flip: flag(k) })),""")
raw = """# Chuyển đăng nhập từ JWT sang session cookie

Kế hoạch cho dịch vụ web. Người dùng đang đăng nhập
không bị đăng xuất khi chuyển.

## Mục tiêu

- Khoá một tài khoản là phiên của tài khoản đó mất hiệu lực ngay.
- Không còn lưu token trong `localStorage`.
- API cho app di động giữ nguyên.

## Các bước

### Đổi API đăng nhập

> [!WARNING]
> Bật bảo vệ CSRF trước khi bật cookie.

### Giữ đăng nhập cho người dùng cũ

Trong 14 ngày, API nhận cả JWT lẫn cookie.[^2]
"""
make = rd("make.py")
FONTS = re.search(r'FONTS = "(.*?)"', make).group(1).replace("&", "&amp;")
base = dict(mode="light", acc="blue", font="sans", size=16, width=680, lh=1.65, view="read", side=True, insp=True, toc=False, pop=False,
            num=False, notes=False, mark=True, reload=True, wrap=False, breaks=False, depth=3, layout="three", tab="look", copied="", css="")
css = css.replace("<style>", "<style>\n" + rd("base.css")).strip()
for name, title, init in [("Main", "A · Mặc định, tab Giao diện", {}), ("A-dark", "A · Tối, tab Nội dung", dict(mode="dark", tab="content"))]:
    code = js.replace("@@INIT@@", json.dumps({**base, **init})).replace("@@RAW@@", json.dumps(raw, ensure_ascii=False))
    code = sub(code, "reset: set(this.defaults)", "reset: () => { if (this.sheet) this.sheet.replaceSync(''); this.setState({ ...this.defaults, tab: s.tab }); }")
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
<link rel="stylesheet" href="{FONTS}">
{css}
</helmet>
{body.replace('@@DOC@@', rd('doc2.html').strip()).strip()}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1280,"height":900}}}}'>
{code}</script>
</body>
</html>
"""
    (out / f"{name}.dc.html").write_text(html, encoding="utf-8")
    print(name, len(html))
