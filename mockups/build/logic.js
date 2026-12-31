class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.defaults = @@INIT@@;
    this.state = { ...this.defaults, active: 's1', q: '' };
    this.setPane = (el) => { this.el = el; };
    this.redraw = () => this.forceUpdate();
  }
  componentDidMount() {
    this.mq = window.matchMedia('(prefers-color-scheme: dark)');
    this.mq.addEventListener('change', this.redraw);
  }
  componentWillUnmount() { if (this.mq) this.mq.removeEventListener('change', this.redraw); }
  renderVals() {
    const s = this.state;
    const set = (patch) => () => this.setState(patch);
    const flag = (key) => () => this.setState((p) => ({ [key]: !p[key] }));
    const opts = (key, rows) => rows.map(([value, label, extra]) => ({ label, on: s[key] === value, pick: set({ [key]: value }), ...extra }));
    const num = (key) => (e) => this.setState({ [key]: Number(e.target.value) });
    const theme = s.mode === 'auto' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : s.mode;
    const heads = [
      ['s1', 2, '1', 'Mở file trên máy'], ['s2', 3, '1.1', 'Tự tải lại khi file thay đổi'],
      ['s3', 2, '2', 'Cho phép từng trang web'], ['s4', 3, '2.1', 'Mẫu nào được dùng trước'],
      ['s5', 2, '3', 'Nhận diện file Markdown'], ['s6', 2, '4', 'Dùng trên máy khác'],
    ];
    const jump = (id) => {
      const el = this.el && this.el.querySelector('#' + id);
      if (!el) return;
      this.el.scrollTop += el.getBoundingClientRect().top - this.el.getBoundingClientRect().top - 28;
      this.setState({ active: id });
    };
    const go = (id) => () => this.setState({ view: 'read', active: id, toc: false }, () => jump(id));
    const items = heads.filter((h) => h[3].toLowerCase().includes(s.q.trim().toLowerCase()))
      .map(([id, l, n, t]) => ({ l: String(l), n, t, on: s.active === id, go: go(id) }));
    const current = heads.find((h) => h[0] === s.active);
    const onScroll = () => {
      const el = this.el;
      if (!el) return;
      const top = el.getBoundingClientRect().top + 120;
      let active = 's1';
      el.querySelectorAll('h2[id],h3[id]').forEach((h) => { if (h.getBoundingClientRect().top <= top) active = h.id; });
      if (el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 4) active = 's6';
      if (active !== this.state.active) this.setState({ active });
    };
    const dark = theme === 'dark';
    const order = ['book', 'sans', 'serif'];
    return {
      ...s, theme, items, none: items.length === 0, pane: this.setPane, onScroll,
      here: (s.num ? current[2] + '  ' : '') + current[3],
      rendered: s.view !== 'raw', isRaw: s.view === 'raw',
      tocAttr: s.toc ? 'true' : 'false', numAttr: s.num ? 'on' : 'off', notesAttr: s.notes ? 'on' : 'off',
      flip: set({ mode: dark ? 'light' : 'dark' }), reset: set(this.defaults),
      toggleSide: flag('side'), toggleInsp: flag('insp'), toggleToc: flag('toc'), togglePop: flag('pop'), toggleNum: flag('num'), toggleNotes: flag('notes'),
      nextFont: () => this.setState((p) => ({ font: order[(order.indexOf(p.font) + 1) % order.length] })),
      onQ: (e) => this.setState({ q: e.target.value }), onSize: num('size'), onWidth: num('width'), onLh: num('lh'),
      smaller: () => this.setState((p) => ({ size: Math.max(14, p.size - 1) })), bigger: () => this.setState((p) => ({ size: Math.min(26, p.size + 1) })),
      views: opts('view', [['read', 'Đọc'], ['raw', 'Nguồn']]),
      themes: opts('mode', [['auto', 'Tự động'], ['light', 'Sáng'], ['dark', 'Tối']]),
      papers: opts('mode', [['auto', 'Tự động', { b: 'linear-gradient(90deg,#fff 50%,#1e1e20 50%)', f: '#7a7a82' }], ['light', 'Trắng', { b: '#ffffff', f: '#1d1d1f' }], ['sepia', 'Ngà', { b: '#f6efdf', f: '#33291c' }], ['dark', 'Tối', { b: '#1e1e20', f: '#e8e8eb' }]]),
      fonts: opts('font', [['sans', 'Sans'], ['serif', 'Serif'], ['mono', 'Mono']]),
      widths: opts('width', [[560, 'Hẹp'], [680, 'Vừa'], [840, 'Rộng']]),
      accs: opts('acc', [['blue', 'Xanh dương', { c: '#0a64d6' }], ['purple', 'Tím', { c: '#7d38b5' }], ['green', 'Xanh lá', { c: '#1b7340' }], ['graphite', 'Xám', { c: '#6a6a72' }]]),
      raw: @@RAW@@,
    };
  }
}
