# Outside

```vega-lite
{"data": {"values": [{"u": "https://evil.test/vega-image"}]}, "mark": {"type": "image", "width": 20, "height": 20}, "encoding": {"url": {"field": "u"}}}
```

```vega-lite
{"data": {"url": "https://evil.test/vega-data.json"}, "mark": "bar"}
```

```mermaid
flowchart LR
  A@{ img: "https://evil.test/mermaid-shape", label: "a", w: 60, h: 60 } --> B
```

```mermaid
flowchart LR
  A["<img src='https://evil.test/mermaid-label'> a"] --> B
```

```mermaid
flowchart LR
  A["<span style='background:url(https://evil.test/mermaid-span)'>a</span>"] --> B
```

```mermaid
flowchart LR
  A --> B
  style A fill:url(https://evil.test/mermaid-style),background:url(https://evil.test/mermaid-background)
```

```mermaid
flowchart LR
  A["<style>.bar{display:none!important}</style>a"] --> B
```

```mermaid
---
config:
  themeCSS: ".node { background: url(https://evil.test/mermaid-theme) } } .bar { display: none !important"
---
flowchart LR
  A --> B
```

```wavedrom
{"signal": [{"name": ["tspan", ["image", {"href": "https://evil.test/wavedrom"}], ["style", ".bar{display:none!important}"]], "wave": "p.."}]}
```

```plantuml
!theme cerulean
A -> B : <:smile:>
```

```plantuml
A -> B : <img:https://evil.test/plantuml.png>
```

```dot
digraph { a [image="https://evil.test/graphviz.png"]; b [label=<<table><tr><td><img src="https://evil.test/graphviz-html.png"/></td></tr></table>>]; a -> b }
```

```nomnoml
[<img>https://evil.test/nomnoml] -> [b]
```

After.
