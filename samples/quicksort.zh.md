# 快速排序详解

这是一篇用来试用 Postil 的示例文档，讲解快速排序的原理、复杂度和实现。

## 基本思想

1. 从数组中选一个元素作为**基准**（pivot）。
2. 把比基准小的元素移到左边，其余的留在右边。
3. 对左右两部分重复以上步骤，直到每部分只剩一个元素或为空。

```mermaid
flowchart TD
  A[输入数组] --> B{长度小于 2?}
  B -->|是| C[直接返回]
  B -->|否| D[选择基准]
  D --> E[划分为左右两部分]
  E --> F[排序左半部分]
  E --> G[排序右半部分]
  F --> H[得到有序数组]
  G --> H
```

## 一个例子

对 `[5, 2, 8, 1, 9, 3]` 排序，每次选最后一个元素作基准：

| 步骤 | 处理的部分 | 基准 | 划分结果 |
|:---:|:---|:---:|:---|
| 1 | `5 2 8 1 9 3` | 3 | `2 1` · **3** · `5 9 8` |
| 2 | `2 1` | 1 | **1** · `2` |
| 3 | `5 9 8` | 8 | `5` · **8** · `9` |

把每次的基准连起来，就得到一棵二叉搜索树：

```graphviz
digraph {
  node [shape=circle, fontsize=14]
  3 -> 1
  3 -> 8
  1 -> 2
  8 -> 5
  8 -> 9
}
```

## 复杂度

如果每次都恰好平分，则有：

$$
T(n) = 2\,T\!\left(\frac{n}{2}\right) + \Theta(n) \implies T(n) = \Theta(n \log n)
$$

如果每次都选到最大或最小的元素，比较次数为：

$$
\sum_{k=1}^{n-1} k = \frac{n(n-1)}{2} = \Theta(n^2)
$$

基准随机选取时，平均比较次数约为 $2n \ln n \approx 1.39\, n \log_2 n$。[^1]

| $n$ | 平均约 $2n \ln n$ | 最坏 $n(n-1)/2$ | 相差倍数 |
|---:|---:|---:|---:|
| 1,000 | 13,816 | 499,500 | 约 36 |
| 1,000,000 | 27,631,021 | 499,999,500,000 | 约 18,096 |

> [!WARNING]
> 数组已经有序时，固定选最后一个元素作基准会出现最坏情况。请随机选取基准。

## 实现

```python
import random

def quicksort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    while lo < hi:
        r = random.randint(lo, hi)
        a[r], a[hi] = a[hi], a[r]
        p = partition(a, lo, hi)
        # 只递归较短的一边，栈深度不超过 O(log n)。
        if p - lo < hi - p:
            quicksort(a, lo, p - 1)
            lo = p + 1
        else:
            quicksort(a, p + 1, hi)
            hi = p - 1

def partition(a, lo, hi):
    pivot, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    return i
```

划分过程中，数组分为四段：

```text
 lo          i           j          hi
 +-----------+-----------+----------+-------+
 |  < pivot  | >= pivot  |  unseen  | pivot |
 +-----------+-----------+----------+-------+
```

## 与其他算法比较

| 算法 | 平均 | 最坏 | 额外空间 | 稳定 |
|:---|:---:|:---:|:---:|:---:|
| 快速排序 | $O(n \log n)$ | $O(n^2)$ | $O(\log n)$ | 否 |
| 归并排序 | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ | 是 |
| 堆排序 | $O(n \log n)$ | $O(n \log n)$ | $O(1)$ | 否 |
| 插入排序 | $O(n^2)$ | $O(n^2)$ | $O(1)$ | 是 |

> [!TIP]
> 元素很少时（例如少于 16 个），插入排序往往更快，所以很多标准库会把两者结合使用。

## 类设计

```plantuml
@startuml
interface Sorter {
  +sort(items)
}
class QuickSorter {
  -threshold: int
  +sort(items)
}
class InsertionSorter {
  +sort(items)
}
Sorter <|.. QuickSorter
Sorter <|.. InsertionSorter
QuickSorter --> InsertionSorter : 少量元素
@enduml
```

## 练习

- [x] 手动排序 `[5, 2, 8, 1, 9, 3]`
- [ ] 数组中有大量重复元素时，上面的实现会怎样？
- [ ] 改写成三路划分

[^1]: 换底公式给出 $\ln n = \ln 2 \cdot \log_2 n$，所以系数是 $2 \ln 2 \approx 1.386$。
