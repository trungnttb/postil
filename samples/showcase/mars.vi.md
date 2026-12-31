# Đường tới Sao Hỏa

Tàu vũ trụ không bay thẳng tới Sao Hỏa. Nó rời Trái Đất theo một đường cong rộng quanh Mặt Trời và gặp Sao Hỏa sau 259 ngày, ở phía bên kia Mặt Trời.

![Trái Đất, Sao Hỏa và đường cong nối hai hành tinh](orbit.svg)

> [!TIP]
> Các con số ở đây coi hai quỹ đạo là hình tròn và cùng nằm trên một mặt phẳng. Chuyến bay thật phải tính thêm cả hai điều này.

## Đường bay

Đường tốn ít nhiên liệu nhất tiếp xúc với cả quỹ đạo Trái Đất và quỹ đạo Sao Hỏa. Nó có tên là **quỹ đạo chuyển tiếp Hohmann**, theo tên kỹ sư mô tả nó năm 1925.

```mermaid
flowchart LR
  A([Quanh Trái Đất]) -->|3,6 km/s| B[Quỹ đạo chuyển tiếp]
  B -->|259 ngày| C{{Tới Sao Hỏa}}
  C --> D([Hạ cánh])
  classDef blue fill:#3b8df0,stroke:#3b8df0,color:#fff
  classDef violet fill:#7c5cd6,stroke:#7c5cd6,color:#fff
  classDef red fill:#d4552e,stroke:#d4552e,color:#fff
  class A blue
  class B,C violet
  class D red
```

- Tăng tốc một lần 3,6 km/s để rời quỹ đạo Trái Đất.
- Gần như cả chuyến đi, động cơ tắt.
- Khí quyển Sao Hỏa làm tàu giảm phần lớn tốc độ.

## Khi nào xuất phát

Lúc tàu tới nơi, Sao Hỏa phải ở đúng chỗ. Vì vậy cứ khoảng 26 tháng mới có một đợt phóng được.

```vega-lite
{
  "width": 560,
  "height": 210,
  "data": {
    "values": [{"t":"2026-01-01","d":361},{"t":"2026-01-31","d":356},{"t":"2026-03-02","d":350},{"t":"2026-04-01","d":343},{"t":"2026-05-01","d":336},{"t":"2026-05-31","d":327},{"t":"2026-06-30","d":315},{"t":"2026-07-30","d":300},{"t":"2026-08-29","d":279},{"t":"2026-09-28","d":252},{"t":"2026-10-28","d":219},{"t":"2026-11-27","d":181},{"t":"2026-12-27","d":142},{"t":"2027-01-26","d":111},{"t":"2027-02-25","d":102},{"t":"2027-03-27","d":120},{"t":"2027-04-26","d":155},{"t":"2027-05-26","d":192},{"t":"2027-06-25","d":228},{"t":"2027-07-25","d":259},{"t":"2027-08-24","d":285},{"t":"2027-09-23","d":306},{"t":"2027-10-23","d":321},{"t":"2027-11-22","d":333},{"t":"2027-12-22","d":341},{"t":"2028-01-21","d":348},{"t":"2028-02-20","d":353},{"t":"2028-03-21","d":357},{"t":"2028-04-20","d":360},{"t":"2028-05-20","d":361},{"t":"2028-06-19","d":358},{"t":"2028-07-19","d":350},{"t":"2028-08-18","d":335},{"t":"2028-09-17","d":314},{"t":"2028-10-17","d":285},{"t":"2028-11-16","d":249},{"t":"2028-12-16","d":207},{"t":"2029-01-15","d":164},{"t":"2029-02-14","d":124},{"t":"2029-03-16","d":100},{"t":"2029-04-15","d":101},{"t":"2029-05-15","d":125},{"t":"2029-06-14","d":156},{"t":"2029-07-14","d":187},{"t":"2029-08-13","d":216},{"t":"2029-09-12","d":241},{"t":"2029-10-12","d":263},{"t":"2029-11-11","d":282},{"t":"2029-12-11","d":300},{"t":"2030-01-10","d":316},{"t":"2030-02-09","d":333},{"t":"2030-03-11","d":348},{"t":"2030-04-10","d":362},{"t":"2030-05-10","d":373},{"t":"2030-06-09","d":379},{"t":"2030-07-09","d":380},{"t":"2030-08-08","d":374},{"t":"2030-09-07","d":361},{"t":"2030-10-07","d":339},{"t":"2030-11-06","d":308},{"t":"2030-12-06","d":270},{"t":"2031-01-05","d":227},{"t":"2031-02-04","d":181},{"t":"2031-03-06","d":137},{"t":"2031-04-05","d":101},{"t":"2031-05-05","d":83},{"t":"2031-06-04","d":90},{"t":"2031-07-04","d":111},{"t":"2031-08-03","d":137},{"t":"2031-09-02","d":163},{"t":"2031-10-02","d":188},{"t":"2031-11-01","d":213},{"t":"2031-12-01","d":239}]
  },
  "mark": {
    "type": "area",
    "line": {
      "color": "#e0633a",
      "strokeWidth": 2.5
    },
    "color": {
      "x1": 1,
      "y1": 1,
      "x2": 1,
      "y2": 0,
      "gradient": "linear",
      "stops": [
        {
          "offset": 0,
          "color": "#e0633a08"
        },
        {
          "offset": 1,
          "color": "#e0633a99"
        }
      ]
    }
  },
  "encoding": {
    "x": {
      "field": "t",
      "type": "temporal",
      "title": null,
      "axis": {
        "format": "%Y",
        "tickCount": "year",
        "grid": false
      }
    },
    "y": {
      "field": "d",
      "type": "quantitative",
      "title": "Khoảng cách tới Sao Hỏa (triệu km)"
    }
  }
}
```

| Lúc gần nhất | Khoảng cách | Nên phóng vào |
|---|--:|---|
| Tháng 2/2027 | 101 triệu km | cuối 2026 |
| Tháng 3/2029 | 97 triệu km | cuối 2028 |
| Tháng 5/2031 | 83 triệu km | đầu 2031 |

## Cần bao nhiêu nhiên liệu

Phương trình tên lửa cho biết tốc độ tăng thêm $\Delta v$ theo khối lượng trước và sau khi đốt nhiên liệu:

$$\Delta v = v_e \ln \frac{m_0}{m_1}$$

Động cơ dùng hydro có $v_e = 4{,}41$ km/s. Với $\Delta v = 3{,}6$ km/s:

$$\frac{m_0}{m_1} = e^{3{,}6 / 4{,}41} \approx 2{,}26$$

Nghĩa là trước khi rời quỹ đạo Trái Đất, **56% khối lượng** của tàu là nhiên liệu dùng cho lần tăng tốc đầu tiên.

## Trước khi phóng

- [x] Chọn đường bay
- [x] Tính lần tăng tốc đầu
- [ ] Chọn nơi hạ cánh
- [ ] Lên kế hoạch quay về
