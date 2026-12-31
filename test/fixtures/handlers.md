# Handlers

<img src="x" onerror="document.documentElement.dataset.hacked='img'">

Inline <img src="x" ONERROR="document.documentElement.dataset.hacked='inline'"> image.

<a id="link" href="#handlers" onclick="document.documentElement.dataset.hacked='click'" onfocus="document.documentElement.dataset.hacked='focus'" onmouseover="document.documentElement.dataset.hacked='over'">link</a>

<details open ontoggle="document.documentElement.dataset.hacked='toggle'"><summary>More</summary>text</details>

<video src="x" onerror="document.documentElement.dataset.hacked='video'"></video>

<svg onload="document.documentElement.dataset.hacked='svg'"><image href="x" onerror="document.documentElement.dataset.hacked='svg image'"/></svg>

<div style="animation: spin 1s" onanimationstart="document.documentElement.dataset.hacked='animation'">box</div>

```mermaid
flowchart LR
  A["<img src=x onerror=document.documentElement.dataset.hacked='mermaid'>"] --> B
```

```vega-lite
{"data": {"values": [{"a": "<img src=x onerror=document.documentElement.dataset.hacked='vega'>"}]}, "mark": "text", "encoding": {"text": {"field": "a"}}}
```
