# SPI 온도 센서 연결 가이드

Postil을 시험해 보기 위한 예제 문서입니다. 가상의 온도 센서 `TS-100`을 마이크로컨트롤러에 연결하고 값을 읽는 방법을 설명합니다.

> [!CAUTION]
> 센서는 3.3 V로만 동작합니다. 5 V를 연결하면 고장 날 수 있습니다.

## 핀 연결

| 센서 핀 | MCU 핀 | 방향 | 설명 |
|:---|:---|:---:|:---|
| `VCC` | 3V3 | — | 전원 3.3 V |
| `GND` | GND | — | 접지 |
| `SCLK` | PA5 | MCU → 센서 | 클록, 최대 10 MHz |
| `MOSI` | PA7 | MCU → 센서 | 명령 전송 |
| `MISO` | PA6 | 센서 → MCU | 데이터 수신 |
| `CS` | PA4 | MCU → 센서 | Low일 때 선택됨 |

```nomnoml
#direction: right
[MCU|PA4 CS;PA5 SCLK;PA6 MISO;PA7 MOSI]<->[TS-100|12비트 온도]
[MCU]->[LCD|현재 온도 표시]
```

## 통신 타이밍

SPI 모드 0을 사용합니다. 데이터는 클록이 올라가는 순간에 읽습니다. 아래는 명령 1바이트를 보내는 모습입니다.

```wavedrom
{
  "signal": [
    {"name": "CS", "wave": "10........1"},
    {"name": "SCLK", "wave": "0.n.......0"},
    {"name": "MOSI", "wave": "x.33333333x", "data": ["D7", "D6", "D5", "D4", "D3", "D2", "D1", "D0"]},
    {"name": "MISO", "wave": "z.........z"}
  ]
}
```

바이트 수를 $N$, 클록 주파수를 $f$라고 하면 전송 시간은 다음과 같습니다.

$$
t = \frac{8N}{f}
$$

$f = 1\ \text{MHz}$로 4바이트를 주고받으면 $t = 32\ \mu\text{s}$입니다.

## 온도 계산

센서는 12비트 2의 보수 값 $r$을 보냅니다. 한 단계는 0.0625 °C입니다.

$$
T = 0.0625 \times
\begin{cases}
r & (r < 2048) \\
r - 4096 & (r \ge 2048)
\end{cases}
$$

| 읽은 값 | 10진수 | 변환 후 | 온도 |
|:---:|---:|---:|---:|
| `0x190` | 400 | 400 | 25.0 °C |
| `0x001` | 1 | 1 | 0.0625 °C |
| `0xFFF` | 4095 | −1 | −0.0625 °C |
| `0xE70` | 3696 | −400 | −25.0 °C |

값이 흔들리면 지수 이동 평균으로 부드럽게 만듭니다. $\alpha$가 작을수록 더 부드럽지만 반응은 느려집니다.

$$
S_t = \alpha T_t + (1 - \alpha) S_{t-1}, \qquad 0 < \alpha \le 1
$$

## 코드

```c
#include <stdint.h>

#define CMD_READ_TEMP 0x03

float ts100_read(void) {
    uint8_t tx[3] = { CMD_READ_TEMP, 0, 0 };
    uint8_t rx[3];

    cs_low();
    spi_transfer(tx, rx, sizeof tx);
    cs_high();

    int16_t raw = ((rx[1] & 0x0F) << 8) | rx[2];
    if (raw >= 2048) raw -= 4096;  /* 음수 처리 */
    return raw * 0.0625f;
}
```

## 동작 상태

```mermaid
stateDiagram-v2
  [*] --> 절전
  절전 --> 측정: 1분마다
  측정 --> 전송: 성공
  측정 --> 재시도: 응답 없음
  재시도 --> 측정: 3회까지
  재시도 --> 오류: 3회 초과
  전송 --> 절전
  오류 --> [*]
```

```plantuml
@startuml
participant MCU
participant "TS-100" as S
MCU -> S : CS Low
MCU -> S : 0x03
S --> MCU : 상위 바이트
S --> MCU : 하위 바이트
MCU -> S : CS High
@enduml
```

## 배터리 수명

60초마다 50 ms 동안 8 mA를 쓰고, 나머지 시간에는 10 µA를 쓴다고 가정합니다.[^1]

$$
I_{avg} = \frac{8 \times 0.05 + 0.01 \times 59.95}{60} \approx 0.0167\ \text{mA}
$$

1000 mAh 배터리라면 약 60,000시간, 즉 약 6.8년입니다.

> [!NOTE]
> 측정 주기를 60초에서 10초로 줄이면 평균 전류는 약 0.05 mA로 늘어나고, 수명은 약 2.3년으로 줄어듭니다.

## 점검 목록

- [x] 전원 전압 확인
- [x] SPI 모드 0 설정
- [ ] 0 °C 이하에서 음수 값 확인
- [ ] 센서를 뽑았을 때 오류 상태로 바뀌는지 확인

[^1]: 배터리 자체 방전과 온도의 영향은 계산에 넣지 않았습니다. 실제 수명은 이보다 짧습니다.
