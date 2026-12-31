# Title

<script>document.documentElement.dataset.hacked = 'script'</script>
<img src="x" onerror="document.documentElement.dataset.hacked='onerror'">

[click](javascript:alert(1)) <a href="javascript:document.documentElement.dataset.hacked='href'">raw</a>

<style>.bar { display: none !important }</style>

<div style="position:fixed;inset:0;background:red;z-index:99999">cover</div>

<details>
<summary>More</summary>

Inside **bold** text.

</details>

```dot
digraph { a [URL="javascript:alert(1)"]; a -> b }
```

```mermaid
flowchart LR
  A["<img src=x onerror=document.documentElement.dataset.hacked='mermaid'>"] --> B
```

After.
