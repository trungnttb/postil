"""Adds the notes-to-agent flow to the generated A boards and writes a third A board."""
import json, pathlib, re, subprocess, sys
here = pathlib.Path(__file__).parent
out = here.parent / "canvas" / "project"
subprocess.run([sys.executable, str(here / "upgrade.py")], check=True)
def sub(s, old, new):
    assert s.count(old) == 1, (s.count(old), old[:70])
    return s.replace(old, new)

CSS = """::highlight(notes){background-color:#ffe08a;color:#1d1d1f}
.panes>.addn{position:absolute;z-index:5;transform:translate(-50%,-100%);display:flex;align-items:center;gap:7px;padding:8px 13px;border-radius:9px;background:var(--accbg);color:#fff;font-weight:600;box-shadow:var(--sh);white-space:nowrap}
.ctx{position:absolute;z-index:6;min-width:172px;padding:5px;border-radius:9px;background:var(--pop);border:1px solid var(--line);box-shadow:var(--sh);display:flex;flex-direction:column}.ctx button{text-align:left;padding:6px 10px;border-radius:5px}.ctx button:hover,.ctx button:focus-visible{background:var(--accbg)!important;color:#fff!important}
.tabs button{padding:5px 4px!important}.card{padding:11px 12px;border-radius:9px;background:var(--bg);border:1px solid var(--line);display:flex;flex-direction:column;gap:7px}.q{text-align:left;padding:0;color:var(--mut)!important;font-size:12px!important;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.q:hover{color:var(--acc)!important}
.card p{margin:0;font-size:13.5px;line-height:1.45;overflow-wrap:anywhere}.acts{display:flex;gap:4px;margin:0 -8px -5px}.acts button{padding:5px 8px;border-radius:6px;color:var(--mut);font-size:12px}.acts button:hover{background:var(--fill);color:var(--tx)}
.main-b{padding:9px 12px!important;border-radius:8px;background:var(--accbg)!important;color:#fff!important;font-weight:600!important}.sub-b{padding:9px 12px!important;border-radius:8px;background:var(--fill)!important}.v .main-b:disabled{background:var(--fill)!important;color:var(--mut)!important;cursor:default}
"""
PANEL = """<sc-if value="{{tabNotes}}" hint-placeholder-val="{{ false }}">
<sc-if value="{{composing}}" hint-placeholder-val="{{ false }}"><div class="card"><div class="q" style="cursor: default">{{pickQuote}}</div>
<textarea class="css" style="font-family: var(--ui); font-size: 13.5px; height: 84px" aria-label="Nội dung ghi chú" placeholder="Bạn muốn AI sửa gì ở đoạn này?" ref="{{focusBox}}" value="{{draft}}" onInput="{{onDraft}}"></textarea>
<div style="display: flex; gap: 8px"><button class="main-b" style="flex: 1" onClick="{{saveNote}}">Lưu</button><button class="sub-b" onClick="{{cancelNote}}">Huỷ</button></div></div></sc-if>
<sc-if value="{{noNotes}}" hint-placeholder-val="{{ false }}"><p style="margin: 0; color: var(--mut); line-height: 1.5">Chưa có ghi chú. Bôi đen một đoạn rồi bấm Ghi chú cho AI, hoặc bấm chuột phải.</p></sc-if>
<sc-for list="{{noteList}}" as="n" hint-placeholder-count="2"><div class="card"><div style="font-weight: 600; font-size: 12px">{{n.sec}}</div><button class="q" aria-label="Tới đoạn được ghi chú" onClick="{{n.go}}">{{n.quote}}</button><p>{{n.text}}</p><div class="acts"><button style="color: var(--acc); font-weight: 600; margin-right: auto" onClick="{{n.copy}}">{{n.copyLabel}}</button><button onClick="{{n.edit}}">Sửa</button><button onClick="{{n.del}}">Xoá</button></div></div></sc-for>
<sc-if value="{{hasNotes}}" hint-placeholder-val="{{ true }}"><button class="main-b" onClick="{{copyPrompt}}">{{promptLabel}}</button></sc-if>
<sc-if value="{{showPrompt}}" hint-placeholder-val="{{ false }}"><label><span class="lab" style="display: block">Trình duyệt chặn sao chép. Chọn hết rồi chép bằng tay:</span><textarea class="css" style="height: 170px" readonly="{{ true }}" value="{{prompt}}"></textarea></label></sc-if>
</sc-if>
"""
JS = """      tabNotes: s.tab === 'notes', notLook: s.tab !== 'notes',
      noNotes: !s.list.length && !s.pick, hasNotes: s.list.length > 1, composing: Boolean(s.pick), pickQuote: s.pick ? s.pick.quote : '',
      focusBox: this.focusBox, onDraft: (e) => this.setState({ draft: e.target.value }),
      showAdd: Boolean(s.sel) && !s.menu && s.view === 'read', showMenu: Boolean(s.sel && s.menu), menuX: s.menu ? s.menu.x : 0, menuY: s.menu ? s.menu.y : 0,
      onMenu: (e) => {
        this.readSelection();
        if (!this.state.sel) return;
        e.preventDefault();
        const box = this.el.parentElement.getBoundingClientRect();
        this.setState({ menu: { x: Math.round(e.clientX - box.left), y: Math.round(e.clientY - box.top) } });
      },
      copySel: () => { const drop = () => this.setState({ menu: null, sel: null }); try { navigator.clipboard.writeText(s.sel.quote).then(drop, drop); } catch (err) { drop(); } }, selX: s.sel ? s.sel.x : 0, selY: s.sel ? s.sel.y : 0,
      onPick: (e) => { if (e.button === 2) return; setTimeout(() => this.readSelection(), 0); },
      startNote: () => { this.setState({ pick: s.sel, sel: null, menu: null, draft: '', insp: true, tab: 'notes', editing: null }); },
      cancelNote: set({ pick: null, draft: '', editing: null }),
      saveNote: () => this.setState((p) => {
        const text = p.draft.trim();
        if (!text) return {};
        const list = p.editing ? p.list.map((n) => (n.id === p.editing ? { ...n, text } : n)) : [...p.list, { id: Date.now(), quote: p.pick.quote, sec: p.pick.sec, text }];
        return { list, pick: null, draft: '', editing: null, showPrompt: false };
      }),
      noteList: s.list.filter((n) => n.id !== s.editing).map((n) => ({
        ...n,
        copy: () => this.copyNotes([n], n.id), copyLabel: s.copiedId === n.id ? s.promptMsg : 'Sao chép prompt',
        del: () => this.setState((p) => ({ list: p.list.filter((x) => x.id !== n.id), showPrompt: false })),
        edit: set({ pick: n, draft: n.text, editing: n.id }),
        go: () => this.setState({ view: 'read' }, () => {
          const r = this.locate(n.quote);
          if (r) this.el.scrollTop += r.getBoundingClientRect().top - this.el.getBoundingClientRect().top - 120;
        }),
      })),
      prompt: this.promptText(s.only ? s.list.filter((n) => n.id === s.only) : s.list), showPrompt: s.showPrompt,
      promptLabel: s.copiedId === 'all' ? s.promptMsg : 'Sao chép tất cả thành prompt',
      copyPrompt: () => this.copyNotes(s.list, 'all'),
"""
METHODS = """  promptText(list) {
    const many = list.length > 1;
    return 'Sửa file ke-hoach-session.md theo ' + (many ? 'các ' : '') + 'ghi chú sau. Phần không được nhắc tới thì giữ nguyên.\\n\\n' +
      list.map((n, i) => (many ? (i + 1) + '. ' : '') + 'Mục "' + n.sec + '"\\n> ' + n.quote.replace(/\\s*\\n\\s*/g, '\\n> ') + '\\n\\n' + n.text).join('\\n\\n');
  }
  copyNotes(list, id) {
    const done = (ok) => {
      this.setState({ copiedId: id, promptMsg: ok ? 'Đã chép' : 'Bị chặn', showPrompt: !ok, only: id === 'all' ? null : id });
      setTimeout(() => this.setState({ copiedId: null }), 1800);
    };
    try { navigator.clipboard.writeText(this.promptText(list)).then(() => done(true), () => done(false)); } catch (err) { done(false); }
  }
  // Notes are anchored by quoted text, so they survive a re-render or a file reload.
  locate(quote) {
    const doc = this.el && this.el.querySelector('.doc');
    if (!doc) return null;
    const map = []; let flat = '';
    const walk = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      if (node.parentElement.closest('.copy,.note,.foot')) continue;
      for (let i = 0; i < node.data.length; i++) if (/\\S/.test(node.data[i])) { flat += node.data[i]; map.push([node, i]); }
    }
    const want = quote.replace(/\\s+/g, ''), at = flat.indexOf(want);
    if (!want || at < 0) return null;
    const range = document.createRange();
    range.setStart(...map[at]);
    const [node, i] = map[at + want.length - 1];
    range.setEnd(node, i + 1);
    return range;
  }
  paintNotes() {
    if (!window.Highlight || !CSS.highlights) return;
    const quotes = this.state.list.map((n) => n.quote);
    if (this.state.pick) quotes.push(this.state.pick.quote);
    CSS.highlights.set('notes', new Highlight(...quotes.map((q) => this.locate(q)).filter(Boolean)));
  }
  readSelection() {
    const sel = window.getSelection(), quote = sel ? sel.toString().trim() : '';
    if (!quote || !this.el || !this.el.contains(sel.anchorNode) || !this.locate(quote)) { if (this.state.sel) this.setState({ sel: null, menu: null }); return; }
    const range = sel.getRangeAt(0), box = range.getBoundingClientRect(), base = this.el.parentElement.getBoundingClientRect();
    let sec = 'Đầu tài liệu';
    this.el.querySelectorAll('h2[id],h3[id]').forEach((h) => { if (range.comparePoint(h, 0) <= 0) sec = h.textContent.trim(); });
    this.setState({ menu: null, sel: { quote, sec, x: Math.round(box.left - base.left + box.width / 2), y: Math.max(44, Math.round(box.top - base.top - 8)) } });
  }
  componentDidUpdate() { this.paintNotes(); }
"""
SEED = [
    {"id": 1, "sec": "Đổi API đăng nhập", "quote": "Cookie có HttpOnly, nên JavaScript trên trang không đọc được.", "text": "Ghi thêm thời hạn của cookie và khi nào thì gia hạn."},
    {"id": 2, "sec": "Rủi ro", "quote": "Xoá phiên hết hạn mỗi đêm", "text": "Nói rõ chạy bằng cron hay job trong app."},
]
def build(src, title, patch):
    s = src
    s = sub(s, "@media(max-width:700px){.next .w", CSS + "@media(max-width:700px){.next .w")
    s = sub(s, '<div class="seg" role="group" aria-label="Nhóm tuỳ chỉnh">', '<div class="seg tabs" role="group" aria-label="Nhóm tuỳ chỉnh">')
    i = s.index('<button onClick="{{reset}}"'); j = s.index("</button>", i) + len("</button>")
    s = s[:i] + PANEL + '<sc-if value="{{notLook}}" hint-placeholder-val="{{ true }}">' + s[i:j] + "</sc-if>" + s[j:]
    s = sub(s, 'onScroll="{{onScroll}}">', 'onScroll="{{onScroll}}" onMouseUp="{{onPick}}" onKeyUp="{{onPick}}" onContextMenu="{{onMenu}}">')
    s = sub(s, '<sc-if value="{{showRail}}"', '<sc-if value="{{showAdd}}" hint-placeholder-val="{{ false }}"><button class="addn" style="left: {{selX}}px; top: {{selY}}px" onClick="{{startNote}}">Ghi chú cho AI</button></sc-if>\n<sc-if value="{{showMenu}}" hint-placeholder-val="{{ false }}"><div class="ctx" role="menu" aria-label="Menu đoạn đang chọn" style="left: {{menuX}}px; top: {{menuY}}px"><button role="menuitem" onClick="{{startNote}}">Ghi chú cho AI</button><button role="menuitem" onClick="{{copySel}}">Sao chép</button></div></sc-if>\n<sc-if value="{{showRail}}"')
    s = sub(s, "      tabs: opts('tab', [['look', 'Giao diện'], ['content', 'Nội dung']]),", JS + "      tabs: opts('tab', [['look', 'Giao diện'], ['content', 'Nội dung'], ['notes', s.list.length ? 'Ghi chú ' + s.list.length : 'Ghi chú']]),")
    s = sub(s, "  renderVals() {", METHODS + "  renderVals() {")
    s = sub(s, "this.redraw = () => this.forceUpdate();", "this.redraw = () => this.forceUpdate();\n    this.focusBox = (el) => { if (el) el.focus({ preventScroll: true }); };")
    s = sub(s, "    this.mq.addEventListener('change', this.redraw);", "    this.mq.addEventListener('change', this.redraw);\n    this.paintNotes();")
    s = sub(s, "      if (active !== this.state.active)", "      if (this.state.sel) this.setState({ sel: null, menu: null });\n      if (active !== this.state.active)")
    # Resetting the look must never delete the reader's notes.
    s = sub(s, "this.setState({ ...this.defaults, tab: s.tab })", "this.setState({ ...this.defaults, tab: s.tab, list: s.list })")
    m = re.search(r"this\.defaults = (\{.*\});", s)
    init = {**json.loads(m.group(1)), "list": [], "sel": None, "menu": None, "pick": None, "draft": "", "editing": None, "showPrompt": False, "promptMsg": "", "copiedId": None, "only": None, **patch}
    s = s[:m.start(1)] + json.dumps(init, ensure_ascii=False) + s[m.end(1):]
    return re.sub(r"<title>.*?</title>", f"<title>{title}</title>", s)
light, dark = ((out / f).read_text(encoding="utf-8") for f in ("Main.dc.html", "A-dark.dc.html"))
for f, html in {
    "Main.dc.html": build(light, "A · Mặc định, tab Giao diện", {}),
    "A-dark.dc.html": build(dark, "A · Tối, tab Nội dung", {}),
    "A-notes.dc.html": build(light, "A · Ghi chú gửi lại cho AI", {"tab": "notes", "list": SEED}),
}.items():
    (out / f).write_text(html, encoding="utf-8")
idx = json.loads((out / "canvas.json").read_text(encoding="utf-8"))
idx["boards"]["A-notes.dc.html"] = dict(x=0, y=2040, w=1280, h=900, title="A · Ghi chú gửi lại cho AI", expand="fill", is_interactive=True)
if "A-notes.dc.html" not in idx["order"]: idx["order"].append("A-notes.dc.html")
(out / "canvas.json").write_text(json.dumps(idx, ensure_ascii=False), encoding="utf-8")
shim = (out / "support.js").read_text(encoding="utf-8")
if "componentDidUpdate" not in shim:
    shim = sub(shim, "    src.querySelector('.scroll').scrollTop = y;", "    src.querySelector('.scroll').scrollTop = y;\n    if (inst.mounted) inst.componentDidUpdate?.();")
    shim = sub(shim, "  inst.componentDidMount();", "  inst.mounted = true;\n  window.inst = inst;\n  inst.componentDidMount();")
    shim = sub(shim, "else el.setAttribute(name, v);", "else { el.setAttribute(name, v); if (name === 'value') el.value = v; }")
    (out / "support.js").write_text(shim, encoding="utf-8")
print("ok")
