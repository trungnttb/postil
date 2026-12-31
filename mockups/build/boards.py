"""Adds the density setting to every A board, then writes the compact and diagram boards."""
import html as H, json, pathlib, re, shutil, subprocess, sys
here = pathlib.Path(__file__).parent
out = here.parent / "canvas" / "project"
png = here.parent / "dg" / "png"
subprocess.run([sys.executable, str(here / "notes.py")], check=True)
def sub(s, old, new):
    assert s.count(old) == 1, (s.count(old), old[:70])
    return s.replace(old, new)
BLOB = {"mermaid": ("2888961b64c1fb485b11a5b16f1b67da", "9f8ed4fc13e192fd8d14b6bd0cf2ef93"), "graphviz": ("cb9093dcadf1c7ceb7ea7659ecc71e61", "cfcce1fc52dcfcf4d1998c4f50d0bf5e"),
        "plantuml": ("22dfc802b9a86b20396f972367c7f99b", "67d192967ddc4434ab0348cdcc700d60")}
(out / "_blob").mkdir(exist_ok=True)
for k, ids in BLOB.items():
    for t, i in zip(("light", "dark"), ids):
        link = out / "_blob" / i
        shutil.copyfile(png / f"{k}-{t}.png", link)

CSS = """.v[data-den=compact] .app{grid-template-rows:38px minmax(0,1fr)}.v[data-den=compact] .path{display:none}.v[data-den=compact] .ib{height:28px;width:32px}.v[data-den=compact] .bar .seg button{padding:3px 9px}.v[data-den=compact] .next{height:28px}
.v[data-den=compact] .side{width:192px;padding:8px 6px;gap:6px;font-size:12.5px}.v[data-den=compact] .find{padding:4px 8px}.v[data-den=compact] .ol button{padding:3px 8px}.v[data-den=compact] .ol button[data-l="3"]{padding-left:20px}
.v[data-den=compact] .main .doc{padding:20px 32px 50vh}.v[data-den=compact] .doc h1{font-size:1.6em;margin-bottom:.3em}.v[data-den=compact] .doc h2{font-size:1.22em;margin:1.15em 0 .3em}.v[data-den=compact] .doc h3{font-size:1.04em;margin:.9em 0 .2em}.v[data-den=compact] .doc .lede{font-size:1em}.v[data-den=compact] .doc p,.v[data-den=compact] .doc ul,.v[data-den=compact] .doc ol{margin-bottom:.55em}.v[data-den=compact] .doc li{margin:.1em 0}
.v[data-den=compact] .doc pre{padding:9px 12px;margin-bottom:.8em;line-height:1.45;border-radius:7px}.v[data-den=compact] .doc .art{line-height:1.25}.v[data-den=compact] .codebox .copy{top:5px;right:5px;padding:2px 8px}.v[data-den=compact] .codebox pre{padding-top:34px}.v[data-den=compact] .doc td{padding:4px 12px 4px 0}.v[data-den=compact] .doc th{padding:3px 12px 3px 0}.v[data-den=compact] .alert{padding:8px 12px;margin-bottom:.8em}.v[data-den=compact] .tw{margin-bottom:.8em}
.fig{margin:0 0 1.5em;border-radius:10px;background:var(--code);overflow:hidden}.figbar{display:flex;align-items:center;gap:4px;padding:6px 8px 0 16px;font:12px/1.4 var(--ui);color:var(--mut)}.figbar b{font-weight:600;flex:1}.figbar button{padding:5px 9px;border-radius:6px;color:var(--tx)}.figbar button:hover{background:var(--fill)}.figpic{display:flex;justify-content:center;padding:10px 16px 18px}.figpic img{max-width:100%;height:auto;display:block}.doc .fig pre{margin:0;background:none}
.figerr{padding:8px 16px 0;color:var(--wtx);font:13px/1.5 var(--ui)}.doc .fig .bad{background:var(--wbg);color:var(--wtx);border-radius:3px;padding:1px 2px}
.zoom{position:absolute;inset:0;z-index:9;background:var(--bg);display:grid;grid-template-rows:52px minmax(0,1fr)}.zoom .hold{overflow:auto;display:grid;place-items:center;padding:24px}.zoom img{max-width:none}
"""
def density(s):
    s = sub(s, ".fig" if False else "@media(max-width:700px){.next .w", CSS + "@media(max-width:700px){.next .w")
    s = sub(s, 'data-acc="{{acc}}">', 'data-acc="{{acc}}" data-den="{{den}}">')
    seg = '<div><p class="lab">Mật độ</p><div class="seg"><sc-for list="{{dens}}" as="o" hint-placeholder-count="2"><button aria-pressed="{{o.on}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div></div>\n'
    s = sub(s, '<div><p class="lab">Chế độ màu</p>', seg + '<div><p class="lab">Chế độ màu</p>')
    s = sub(s, "      layouts: opts('layout',", "      dens: [['roomy', 'Thoáng', { size: 16, lh: 1.65, width: 680 }], ['compact', 'Gọn', { size: 14, lh: 1.5, width: 820 }]].map(([den, label, rest]) => ({ label, on: s.den === den, pick: set({ den, ...rest }) })),\n      layouts: opts('layout',")
    return patch(s, {"den": "roomy"})
PANEL_CSS = """.card .ch{display:flex;align-items:flex-start;gap:1px;margin:-4px -6px -3px 0}.card .ch b{flex:1;min-width:0;font-weight:600;font-size:12px;line-height:1.4;padding:5px 6px 0 0;overflow-wrap:anywhere}
.mini{width:26px;height:26px;padding:0;flex:none;display:grid;place-items:center;border-radius:6px;color:var(--mut)!important}.mini:hover{background:var(--fill)!important;color:var(--tx)!important}.mini svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.mini[data-ok=true]{color:var(--acc)!important}
.panes{position:relative}.rz{position:absolute;top:0;bottom:0;width:10px;z-index:4;cursor:col-resize;touch-action:none;user-select:none;-webkit-user-select:none}.v .rz:focus-visible{outline:none}.rz:before,.rz:after{content:"";position:absolute;background:var(--acc);opacity:0;transition:opacity .12s}.rz:before{left:4px;top:0;bottom:0;width:2px}.rz:after{left:2px;top:50%;width:6px;height:40px;margin-top:-20px;border-radius:3px}
.rz:hover:before,.rz:hover:after,.rz:focus-visible:before,.rz:focus-visible:after,.rz[data-on=true]:before,.rz[data-on=true]:after{opacity:1}.rz[data-go=right]{cursor:e-resize}.rz[data-go=left]{cursor:w-resize}.v[data-drag=on],.v[data-drag=on] *{user-select:none;-webkit-user-select:none;cursor:inherit}.v[data-drag=on]{cursor:col-resize}
@media(max-width:1000px){.panes>.insp{top:0}}@media(max-width:700px){.rz[data-side=side]{display:none}}@media(prefers-reduced-motion:reduce){.rz:before,.rz:after{transition:none}}
"""
CARD_OLD = ('<div style="font-weight: 600; font-size: 12px">{{n.sec}}</div>', '<div class="acts"><button style="color: var(--acc); font-weight: 600; margin-right: auto" onClick="{{n.copy}}">{{n.copyLabel}}</button><button onClick="{{n.edit}}">Sửa</button><button onClick="{{n.del}}">Xoá</button></div>')
CARD_NEW = """<div class="ch"><b>{{n.sec}}</b><button class="mini" data-ok="{{n.ok}}" title="{{n.copyLabel}}" aria-label="{{n.copyLabel}}" onClick="{{n.copy}}"><sc-if value="{{n.ok}}" hint-placeholder-val="{{ false }}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"></path></svg></sc-if><sc-if value="{{n.idle}}" hint-placeholder-val="{{ true }}"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.8"></rect><path d="M10.5 5.5V4.3a1.8 1.8 0 0 0-1.8-1.8H4.3a1.8 1.8 0 0 0-1.8 1.8v4.4a1.8 1.8 0 0 0 1.8 1.8h1.2"></path></svg></sc-if></button><button class="mini" title="Sửa ghi chú" aria-label="Sửa ghi chú" onClick="{{n.edit}}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13l.6-2.8 7.3-7.3a1.55 1.55 0 0 1 2.2 2.2l-7.3 7.3z"></path></svg></button><button class="mini" title="Xoá ghi chú" aria-label="Xoá ghi chú" onClick="{{n.del}}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.8 4.5h10.4M6.2 4.3V2.8h3.6v1.5M4.2 4.5l.6 8.7h6.4l.6-8.7"></path></svg></button></div>"""
def handle(key, show, label, edge):
    return f'<sc-if value="{{{{{show}}}}}" hint-placeholder-val="{{{{ true }}}}"><div class="rz" data-side="{key}" role="separator" tabindex="0" aria-orientation="vertical" aria-label="{label}" aria-valuemin="{{{{rz.{key}.min}}}}" aria-valuemax="{{{{rz.{key}.max}}}}" aria-valuenow="{{{{rz.{key}.w}}}}" data-on="{{{{rz.{key}.on}}}}" data-go="{{{{rz.{key}.go}}}}" style="{edge}: {{{{rz.{key}.at}}}}px" onPointerDown="{{{{rz.{key}.down}}}}" onKeyDown="{{{{rz.{key}.key}}}}"></div></sc-if>\n'
METHODS = """  // The reading column keeps at least 360px, so a panel may stop before its own maximum.
  panel(key) {
    const s = this.state, [min, max] = { side: [180, 360], insp: [240, 420] }[key];
    const width = (k) => (k === 'side' ? s.sideW || (s.den === 'compact' ? 192 : 236) : s.inspW || 252);
    const room = this.el ? this.el.parentElement.clientWidth : 1280, overlay = window.innerWidth <= 1000;
    const other = key === 'side' ? (s.insp && !overlay ? width('insp') : 0) : (s.side && s.layout === 'three' && !overlay ? width('side') : 0);
    return { w: width(key), min, max: Math.max(min, Math.min(max, room - other - (overlay && key === 'insp' ? 40 : 360))) };
  }
  resize(key, w) {
    const { min, max } = this.panel(key);
    this.setState({ [key + 'W']: Math.round(Math.min(max, Math.max(min, w))) });
  }
  startDrag(key, e) {
    if (e.button) return;
    const again = this.lastDown && this.lastDown.key === key && e.timeStamp - this.lastDown.t < 350;
    this.lastDown = { key, t: e.timeStamp };
    if (again) { this.setState({ [key + 'W']: 0 }); return; }
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* window listeners still follow the pointer */ }
    const x = e.clientX, from = this.panel(key).w, dir = key === 'side' ? 1 : -1;
    const move = (ev) => { if (!ev.buttons) { stop(); return; } this.resize(key, from + dir * (ev.clientX - x)); };
    const stop = () => {
      ['pointermove', 'pointerup', 'pointercancel'].forEach((t, i) => window.removeEventListener(t, i ? stop : move));
      this.stopDrag = null;
      this.setState({ drag: '' });
    };
    ['pointermove', 'pointerup', 'pointercancel'].forEach((t, i) => window.addEventListener(t, i ? stop : move));
    this.stopDrag = stop;
    this.setState({ drag: key, sel: null, menu: null });
  }
  handle(key) {
    const { w, min, max } = this.panel(key), dir = key === 'side' ? 1 : -1;
    const grow = dir > 0 ? 'right' : 'left', shrink = dir > 0 ? 'left' : 'right';
    return {
      w, min, max, at: w - (key === 'side' ? 5 : 6), on: this.state.drag === key, go: w <= min ? grow : w >= max ? shrink : 'both',
      down: (e) => this.startDrag(key, e),
      key: (e) => {
        const step = { ArrowRight: 16 * dir, ArrowLeft: -16 * dir }[e.key];
        if (!step && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault();
        this.resize(key, step ? w + step : e.key === 'Home' ? min : max);
      },
    };
  }
"""
def panels(s):
    s = sub(s, "@media(max-width:700px){.next .w", PANEL_CSS + "@media(max-width:700px){.next .w")
    s = sub(s, CARD_OLD[0], CARD_NEW); s = sub(s, CARD_OLD[1], "")
    s = sub(s, "copyLabel: s.copiedId === n.id ? s.promptMsg : 'Sao chép prompt',", "copyLabel: s.copiedId === n.id ? s.promptMsg : 'Sao chép prompt', ok: s.copiedId === n.id && !s.showPrompt, idle: s.copiedId !== n.id || s.showPrompt,")
    s = sub(s, "'Sao chép tất cả thành prompt'", "'Sao chép tất cả'")
    s = sub(s, 'data-den="{{den}}">', 'data-den="{{den}}" data-drag="{{dragging}}">')
    s = sub(s, '<nav class="side" aria-label="Mục lục">', '<nav class="side" aria-label="Mục lục" style="width: {{rz.side.w}}px">')
    s = sub(s, '<aside class="insp" aria-label="Tuỳ chỉnh">', '<aside class="insp" aria-label="Tuỳ chỉnh" style="width: {{rz.insp.w}}px">')
    i = s.index("</aside></sc-if>", s.index('<aside class="insp"')) + len("</aside></sc-if>")
    s = s[:i] + "\n" + handle("side", "showSide", "Độ rộng mục lục", "left") + handle("insp", "insp", "Độ rộng bảng bên phải", "right") + s[i:]
    s = sub(s, "  renderVals() {\n", METHODS + "  renderVals() {\n")
    s = sub(s, "      ...s, theme, items,\n", "      ...s, theme, items,\n      rz: { side: this.handle('side'), insp: this.handle('insp') }, dragging: s.drag ? 'on' : 'off',\n")
    s = sub(s, "  componentWillUnmount() { ", "  componentWillUnmount() { if (this.stopDrag) this.stopDrag(); ")
    return patch(s, {"sideW": 0, "inspW": 0, "drag": ""})
KEYS = ("bg", "side", "bar", "pop", "tx", "mut", "line", "fill", "code", "acc", "accbg")
# Catppuccin and Rose Pine start from their official palettes; muted text and accents are darkened where the originals miss 4.5:1.
SCHEMES = {
 "slate": ("#fbfcfd #eef1f5 #f6f8fa #ffffff #1e293b #52607a #d5dbe4 #dfe5ec #f0f3f7 #475569 #475569", "#171c26 #1f2632 #212936 #28313f #e2e8f0 #a3b0c2 #364152 #384456 #202734 #a9bcd6 #52657f"),
 "coffee": ("#fbf7f1 #f1e9de #f6f0e7 #fffdf9 #33261d #6a5748 #ddd0c0 #e7dbcb #f3ebe0 #7b4a2b #7b4a2b", "#211a16 #2b221d #2e2520 #372c26 #efe4d8 #baa595 #453831 #4b3c34 #2b221d #dba97e #8a5a38"),
 "catppuccin": ("#eff1f5 #e6e9ef #e6e9ef #f8f9fb #4c4f69 #5c5f77 #ccd0da #dce0e8 #e6e9ef #7a2be0 #8839ef", "#1e1e2e #181825 #181825 #313244 #cdd6f4 #a6adc8 #313244 #3b3d50 #181825 #cba6f7 #7a4fc0"),
 "rose": ("#faf4ed #f2e9e1 #f6eee6 #fffaf3 #575279 #66627e #dfdad9 #e6dedb #f4ede8 #a3465f #a3465f", "#191724 #1f1d2e #1f1d2e #26233a #e0def4 #a5a1bd #403d52 #403d52 #1f1d2e #ebbcba #9a4a5f"),
}
def rule(sel, vals, extra=""): return sel + "{" + ";".join(f"--{k}:{v}" for k, v in zip(KEYS, vals.split())) + extra + "}\n"
SCHEME_CSS = "".join(rule(f".v[data-acc={k}]", l, ";--k:#8d1f76;--s:#17602f;--n:#0a5299") + rule(f".v[data-theme=dark][data-acc={k}]", d, ";--on:var(--accbg);--k:#ff9bd6;--s:#97dba8;--n:#94c8ff") for k, (l, d) in SCHEMES.items())
SCHEME_CSS += ".sw{gap:2px;margin-left:-4px;flex-wrap:wrap}.sw button{width:29px;height:32px}.sw span{border:1px solid var(--line)}\n"
ACCS = [["blue", "Xanh dương", "#0a64d6"], ["purple", "Tím", "#7d38b5"], ["green", "Xanh lá", "#1b7340"], ["slate", "Slate", ""], ["coffee", "Coffee", ""], ["catppuccin", "Catppuccin", ""], ["rose", "Rosé Pine", ""]]
def colours(s):
    s = sub(s, ".v button{font:inherit", SCHEME_CSS + ".v button{font:inherit")
    i = s.index(".sw{display:flex"); j = s.index(".sw{gap:2px"); k = s.index("\n", j) + 1
    late, s = s[j:k], s[:j] + s[k:]
    s = sub(s, "@media(max-width:700px){.next .w", late + "@media(max-width:700px){.next .w")
    s = sub(s, "button[aria-pressed=true]{background:#6a6a72;color:#fff}", "button[aria-pressed=true]{background:var(--on,#6a6a72);color:#fff}")
    s = sub(s, '<p class="lab">Màu nhấn</p>', '<p class="lab" style="display: flex; justify-content: space-between"><span>Màu</span><span>{{accName}}</span></p>')
    s = sub(s, '<button aria-label="{{o.label}}" aria-pressed="{{o.on}}" onClick="{{o.pick}}"><span style="background: {{o.c}}">', '<button title="{{o.label}}" aria-label="{{o.label}}" aria-pressed="{{o.on}}" onClick="{{o.pick}}"><span style="background: {{o.c}}">')
    rows = [[k, n, {"c": c or "linear-gradient(90deg, %s 50%%, %s 50%%)" % (SCHEMES[k][0].split()[1], SCHEMES[k][0].split()[10])}] for k, n, c in ACCS]
    s, n = re.subn(r"      accs: opts\('acc', .*\n", lambda m: "      accs: opts('acc', " + json.dumps(rows, ensure_ascii=False) + "),\n      accName: " + json.dumps({k: n for k, n, _ in ACCS}, ensure_ascii=False) + "[s.acc],\n", s); assert n == 1
    return s
PRE = "Đọc file {file} rồi xử lý phần ghi chú dưới đây. Mỗi ghi chú có đoạn trích để tìm đúng chỗ và yêu cầu của tôi."
SUF = "Ghi chú là yêu cầu sửa thì sửa thẳng vào file, chỉ ở những chỗ liên quan, phần còn lại giữ nguyên. Ghi chú là câu hỏi thì trả lời, không sửa file. Không tìm thấy đoạn trích thì báo lại cho tôi, đừng đoán.\n\nXong thì tóm tắt mỗi ghi chú một dòng: đã sửa gì hoặc trả lời gì."
PROMPT_JS = """  // Quotes are Markdown themselves, so notes are delimited with tags that cannot be confused with headings or blockquotes.
  promptText(list) {
    const notes = list.map((n, i) => '<note index="' + (i + 1) + '">\\n<section>' + n.sec + '</section>\\n<quote>\\n' + n.quote + '\\n</quote>\\n<request>\\n' + n.text + '\\n</request>\\n</note>').join('\\n');
    const fill = (t) => t.split('{file}').join('/Users/me/docs/ke-hoach-session.md').trim();
    return [fill(this.state.pre), '<notes>\\n' + notes + '\\n</notes>', fill(this.state.suf)].filter(Boolean).join('\\n\\n');
  }
"""
PROMPT_UI = """<div style="border-top: 1px solid var(--line); padding-top: 10px; display: flex; flex-direction: column; gap: 12px"><button class="fold" aria-expanded="{{setupAttr}}" onClick="{{toggleSetup}}"><span style="flex: 1">Cài đặt prompt</span><svg class="ico" style="width: 14px; height: 14px" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.2l4 4 4-4"></path></svg></button>
<sc-if value="{{setup}}" hint-placeholder-val="{{ false }}"><label><span class="lab" style="display: block">Mở đầu prompt</span><textarea class="css ptx" value="{{pre}}" onInput="{{onPre}}"></textarea></label>
<label><span class="lab" style="display: block">Kết thúc prompt</span><textarea class="css ptx" style="height: 150px" value="{{suf}}" onInput="{{onSuf}}"></textarea></label>
<p class="lab" style="margin: 0; line-height: 1.5">Viết {file} ở chỗ muốn chèn đường dẫn file. Để trống ô nào thì prompt bỏ phần đó.</p>
<label><span class="lab" style="display: block">Xem trước prompt</span><textarea class="css" style="height: 190px; background: var(--code)" readonly="{{ true }}" value="{{preview}}"></textarea></label>
<button class="sub-b" onClick="{{samplePrompt}}">Dùng lại câu mẫu</button></sc-if></div>
"""
def prompts(s):
    i, j = s.index("  promptText(list) {"), s.index("  copyNotes(list, id) {")
    s = s[:i] + PROMPT_JS + s[j:]
    i = s.index('<sc-if value="{{showPrompt}}"'); i = s.index("</sc-if>", i) + len("</sc-if>\n")
    s = s[:i] + PROMPT_UI.replace("{file}", "&#123;file&#125;") + s[i:]
    s = sub(s, "@media(max-width:700px){.next .w", ".fold{display:flex;align-items:center;text-align:left;padding:5px 0!important;font-weight:600!important}.fold[aria-expanded=true] svg{transform:rotate(180deg)}.ptx{font:13px/1.5 var(--ui);height:96px}\n@media(max-width:700px){.next .w")
    sample = json.dumps({"pre": PRE, "suf": SUF}, ensure_ascii=False)
    s = sub(s, "      dens: [[", "      setupAttr: s.setup ? 'true' : 'false', toggleSetup: flag('setup'), onPre: (e) => this.setState({ pre: e.target.value }), onSuf: (e) => this.setState({ suf: e.target.value }),\n      samplePrompt: set(" + sample + "), preview: this.promptText(s.list),\n      dens: [[")
    s = sub(s, "tab: s.tab, list: s.list }", "tab: s.tab, list: s.list, pre: s.pre, suf: s.suf }")
    return patch(s, {"pre": PRE, "suf": SUF, "setup": False})
def patch(s, p):
    m = re.search(r"this\.defaults = (\{.*\});", s)
    return s[:m.start(1)] + json.dumps({**json.loads(m.group(1)), **p}, ensure_ascii=False) + s[m.end(1):]
def title(s, t): return re.sub(r"<title>.*?</title>", f"<title>{t}</title>", s)

SRC = {
"mermaid": "flowchart LR\n  A[Trình duyệt] -->|gửi cookie| B[API]\n  B --> C{Phiên còn hạn?}\n  C -->|Còn| D[Trả dữ liệu]\n  C -->|Hết hạn| E[Trả lỗi 401]",
"graphviz": "digraph {\n  rankdir=LR\n  \"login.js\" -> \"session.js\"\n  \"admin.js\" -> \"session.js\"\n  \"session.js\" -> \"db.js\"\n  \"login.js\" -> \"user.js\"\n  \"user.js\" -> \"db.js\"\n}",
"plantuml": "@startuml\nclass User {\n  id: uuid\n  email: text\n}\nclass Session {\n  id: uuid\n  expiresAt: timestamp\n}\nUser \"1\" --> \"*\" Session\n@enduml"}
SIZE = {"mermaid": 1037, "graphviz": 361, "plantuml": 159}
def fig(k, name, alt):
    code = H.escape(SRC[k], quote=False).replace("{", "&#123;").replace("}", "&#125;")
    return f'''<figure class="fig"><div class="figbar"><b>{name}</b><button onClick="{{{{f.{k}.flip}}}}">{{{{f.{k}.label}}}}</button><button aria-label="Phóng to sơ đồ {name}" onClick="{{{{f.{k}.zoom}}}}">Phóng to</button></div>
<sc-if value="{{{{f.{k}.pic}}}}" hint-placeholder-val="{{{{ true }}}}"><div class="figpic"><img src="{{{{f.{k}.src}}}}" alt="{alt}" width="{SIZE[k]}"></div></sc-if>
<sc-if value="{{{{f.{k}.code}}}}" hint-placeholder-val="{{{{ false }}}}"><pre tabindex="0"><code>{code}</code></pre></sc-if></figure>'''
DOC = f'''<h1>Kiến trúc đăng nhập</h1>
<p class="lede">Mỗi sơ đồ dưới đây viết bằng một ngôn ngữ khác nhau, ngay trong file Markdown.</p>
<h2 id="s1">Kiểm tra phiên</h2>
<p>API tra bảng <code>sessions</code> ở mỗi request.</p>
{fig("mermaid", "Mermaid", "Trình duyệt gửi cookie tới API. Phiên còn hạn thì trả dữ liệu, hết hạn thì trả lỗi 401.")}
<h2 id="s3">Module phụ thuộc nhau</h2>
<p>Chỉ <code>session.js</code> và <code>user.js</code> được gọi database.</p>
{fig("graphviz", "Graphviz", "login.js và admin.js dùng session.js; login.js dùng user.js; session.js và user.js dùng db.js.")}
<h2 id="s4">Bảng dữ liệu</h2>
<p>Một người dùng có nhiều phiên, mỗi thiết bị một phiên.</p>
{fig("plantuml", "PlantUML", "Một User có nhiều Session.")}
<h2 id="s5">Khi sơ đồ viết sai</h2>
<p>Hiện lỗi ngay tại chỗ, kèm code để sửa. Phần còn lại của tài liệu vẫn đọc bình thường.</p>
<figure class="fig"><div class="figbar" style="padding-bottom: 4px"><b>Mermaid</b><button onClick="{{{{noteError}}}}">Ghi chú cho AI</button></div><div class="figerr">Không vẽ được: dòng 2 có dấu ngoặc tròn trong nhãn. Đặt nhãn trong dấu ngoặc kép.</div>
<pre tabindex="0"><code>flowchart LR
  A --&gt;|<span class="bad">gọi (POST)</span>| B[API]</code></pre></figure>'''
FIGS = """      f: Object.fromEntries(Object.entries(%s).map(([k, ids]) => {
        const code = s.codes[k] ?? s.asCode, src = '/_blob/' + ids[dark ? 1 : 0];
        return [k, { code, pic: !code, src, label: code ? 'Xem hình' : 'Xem code', flip: () => this.setState((p) => ({ codes: { ...p.codes, [k]: !code } })), zoom: set({ zoom: k }) }];
      })),
      zoomed: Boolean(s.zoom), zoomSrc: s.zoom ? '/_blob/' + (%s)[s.zoom][dark ? 1 : 0] : '', zoomW: s.zoom ? (%s)[s.zoom] : 0, closeZoom: set({ zoom: '' }),
      noteError: () => this.setState({ pick: { quote: 'A -->|gọi (POST)| B[API]', sec: 'Khi sơ đồ viết sai' }, draft: 'Sơ đồ Mermaid này bị lỗi cú pháp ở dòng 2. Sửa lại giúp tôi.', insp: true, tab: 'notes', editing: null, sel: null }),
      asCodes: [[false, 'Hình'], [true, 'Code']].map(([v, label]) => ({ label, on: s.asCode === v, pick: set({ asCode: v, codes: {} }) })),
""" % (json.dumps(BLOB), json.dumps(BLOB), json.dumps({"mermaid": 1244, "graphviz": 722, "plantuml": 398}))
def diagrams(s):
    a, b = s.index('<h1>'), s.index("</article>")
    s = s[:a] + DOC + "\n" + s[b:]
    s = s.replace("ke-hoach-session.md", "kien-truc-dang-nhap.md")
    i = s.index('<sc-if value="{{mark}}"'); j = s.index("</sc-if>", i) + 8
    s = s[:i] + s[j:]
    s = re.sub(r"const heads = \[.*?\n    \];", """const heads = [
      ['s1', 2, '1', 'Kiểm tra phiên'], ['s3', 2, '2', 'Module phụ thuộc nhau'],
      ['s4', 2, '3', 'Bảng dữ liệu'], ['s5', 2, '4', 'Khi sơ đồ viết sai'],
    ];""", s, flags=re.S)
    s = s.replace("active = 's7'", "active = 's5'")
    raw = "# Kiến trúc đăng nhập\n\n## Kiểm tra phiên\n\n```mermaid\n" + SRC["mermaid"] + "\n```\n\n## Module phụ thuộc nhau\n\n```dot\n" + SRC["graphviz"] + "\n```\n"
    s = re.sub(r"      raw: \".*\",\n", lambda m: "      raw: " + json.dumps(raw, ensure_ascii=False) + ",\n", s)
    s = sub(s, "      dens: [[", FIGS + "      dens: [[")
    s = sub(s, "[['mark', 'Đánh dấu chỗ vừa đổi'], ", "[")
    s = sub(s, '<div><p class="lab">Dòng code dài</p>', '<div><p class="lab">Sơ đồ hiện dạng</p><div class="seg"><sc-for list="{{asCodes}}" as="o" hint-placeholder-count="2"><button aria-pressed="{{o.on}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div></div>\n<div><p class="lab">Dòng code dài</p>')
    k = s.index("</x-dc>"); k = s.rindex("</div>", 0, k)
    s = s[:k] + '<sc-if value="{{zoomed}}" hint-placeholder-val="{{ false }}"><section class="zoom" aria-label="Sơ đồ phóng to"><div class="bar"><b style="flex: 1; font-size: 14px">Sơ đồ phóng to</b><button class="sub-b" onClick="{{closeZoom}}">Đóng</button></div><div class="hold"><img src="{{zoomSrc}}" alt="Sơ đồ đang phóng to" width="{{zoomW}}"></div></section></sc-if>\n' + s[k:]
    return patch(s, {"asCode": False, "codes": {}, "zoom": "", "mark": False, "active": "s1"})
files = {f: prompts(colours(panels(density((out / f).read_text(encoding="utf-8"))))) for f in ("Main.dc.html", "A-dark.dc.html", "A-notes.dc.html")}
main = files["Main.dc.html"]
files["A-compact.dc.html"] = title(patch(main, {"den": "compact", "size": 14, "lh": 1.5, "width": 820, "insp": False}), "A · Compact")
files["A-diagrams.dc.html"] = title(diagrams(main), "A · Nhiều loại diagram")
EXTRA = [("A-slate.dc.html", 0, 3060, "A · Slate", dict(acc="slate"), "Main"), ("A-coffee.dc.html", 1360, 3060, "A · Coffee", dict(acc="coffee"), "Main"), ("A-catppuccin.dc.html", 2720, 3060, "A · Catppuccin, tối", dict(acc="catppuccin", mode="dark"), "Main"),
    ("A-rose.dc.html", 0, 4080, "A · Rosé Pine", dict(acc="rose"), "Main"), ("A-prompt.dc.html", 1360, 4080, "A · Cài đặt prompt cho AI", dict(setup=True, inspW=340), "A-notes")]
for f, x, y, t, p, base in EXTRA: files[f] = title(patch(files[base + ".dc.html"], p), t)
for f, t in files.items(): (out / f).write_text(t, encoding="utf-8")
idx = json.loads((out / "canvas.json").read_text(encoding="utf-8"))
for f, x, y, t in [("A-compact.dc.html", 1360, 2040, "A · Compact"), ("A-diagrams.dc.html", 2720, 2040, "A · Nhiều loại diagram")] + [e[:4] for e in EXTRA]:
    idx["boards"][f] = dict(x=x, y=y, w=1280, h=900, title=t, expand="fill", is_interactive=True)
    if f not in idx["order"]: idx["order"].append(f)
(out / "canvas.json").write_text(json.dumps(idx, ensure_ascii=False), encoding="utf-8")
print({f: len(t) for f, t in files.items()})
