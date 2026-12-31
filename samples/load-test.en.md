# Load test report: checkout API

A sample document for trying Postil; the numbers are made up. One service instance was tested with a growing number of users to find where it stops keeping up.

> [!NOTE]
> Each step ran for ten minutes after a two-minute warm-up.

## Summary

1. The service holds its target up to **200 requests per second** :white_check_mark:
2. Beyond that, waiting time grows much faster than traffic.
3. The database connection pool is the first thing to run out.

## Results

| Users | Requests/s | p50 (ms) | p95 (ms) | p99 (ms) | Errors |
|---:|---:|---:|---:|---:|---:|
| 50 | 52 | 21 | 38 | 61 | 0.00% |
| 100 | 104 | 23 | 44 | 79 | 0.00% |
| 200 | 201 | 31 | 72 | 140 | 0.02% |
| 400 | 312 | 88 | 410 | 1,250 | 1.80% |

```vega-lite
{
  "width": 420,
  "height": 220,
  "data": {
    "values": [
      {"users": 50, "ms": 21, "line": "p50"}, {"users": 100, "ms": 23, "line": "p50"},
      {"users": 200, "ms": 31, "line": "p50"}, {"users": 400, "ms": 88, "line": "p50"},
      {"users": 50, "ms": 38, "line": "p95"}, {"users": 100, "ms": 44, "line": "p95"},
      {"users": 200, "ms": 72, "line": "p95"}, {"users": 400, "ms": 410, "line": "p95"}
    ]
  },
  "mark": {"type": "line", "point": true},
  "encoding": {
    "x": {"field": "users", "type": "quantitative", "title": "Users"},
    "y": {"field": "ms", "type": "quantitative", "title": "Response time (ms)"},
    "color": {"field": "line", "type": "nominal", "title": null}
  }
}
```

## Why it slows down so suddenly

Little's law links the requests in progress $L$, the arrival rate $\lambda$ and the average time $W$:

$$
L = \lambda W
$$

At 200 requests per second and an average of 45 ms, $L = 200 \times 0.045 = 9$ requests are in progress. For a single queue with service rate $\mu$, the average time is[^model]

$$
W = \frac{1}{\mu - \lambda}, \qquad \lambda < \mu
$$

With $\mu = 400$ requests per second:

| $\lambda$ | Load $\rho = \lambda / \mu$ | $W$ |
|---:|---:|---:|
| 200 | 50.0% | 5 ms |
| 360 | 90.0% | 25 ms |
| 390 | 97.5% | 100 ms |

Going from 90% to 97.5% load makes requests take four times as long.

## Setup

```nomnoml
#direction: right
[Load generator|k6]->[Checkout API|1 instance]
[Checkout API]->[<database>Postgres]
[Checkout API]->[Payment stub]
```

```js
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 200 },
    { duration: '10m', target: 200 },
  ],
  thresholds: { http_req_duration: ['p(95)<100'] },
};

export default function () {
  const response = http.post('http://localhost:8080/checkout', JSON.stringify({ cart: 'demo' }));
  check(response, { 'status is 201': (r) => r.status === 201 });
}
```

The pool setting that matters:

```diff
 pool:
-  max: 10
+  max: 25
   idle_timeout: 30s
```

## Next steps

```mermaid
gantt
  title Fixes
  dateFormat YYYY-MM-DD
  axisFormat %d %b
  section Database
    Raise pool size      :done, a1, 2027-01-04, 1d
    Add missing index    :active, a2, after a1, 2d
  section Service
    Cache prices         :b1, after a2, 3d
    Repeat the load test :b2, after b1, 1d
```

- [x] Raise the connection pool to 25
- [ ] Add an index on `orders.cart_id`
- [ ] Repeat the test with two instances

> [!WARNING]
> Do not raise the pool above 80. Postgres allows 100 connections in total, and other services share them.

<details>
<summary>Raw output of the last run</summary>

```text
http_req_duration..: avg=164.2ms  p(50)=88ms  p(95)=410ms  p(99)=1250ms
http_req_failed....: 1.80%
http_reqs..........: 187200  312/s
```

</details>

[^model]: This is the M/M/1 model: random arrivals, random service times, one server. A real service has several workers, so treat the result as the shape of the curve and not as a forecast.
