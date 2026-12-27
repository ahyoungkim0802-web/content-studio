# 몬스터 참 2호 · 웹 플래셔 (charm-flasher)

Waveshare **ESP32-S3-Touch-AMOLED-1.75 / 1.75C** (ESP32-S3R8 · 16MB Flash · 8MB OPI PSRAM · CO5300 466×466 원형 AMOLED · CST9217 터치 · ES8311+NS4150B 오디오 · AXP2101 PMIC)
보드용 **MONSTER WORLD 단어 다마고치 참 2호 (v2.1.0)** 펌웨어와 ESP Web Tools 원클릭 설치 페이지입니다.

- 라이브: https://ahyoungkim0802-web.github.io/content-studio/charm-flasher/
- 사용: 크롬/엣지 → USB-C 연결 → **[몬스터 참 2호 설치하기]** → 포트 선택(`USB JTAG/serial debug unit`) → 완료 후 자동 재부팅
- 포트가 안 보이면 **BOOT 버튼을 누른 채 USB 연결 후 2초 뒤 떼기**

## 매니페스트 (`manifest.json`)

| 파트 | 파일 | 오프셋 |
| --- | --- | --- |
| bootloader | `firmware/bootloader.bin` | `0x0` (0) |
| partition table | `firmware/partitions.bin` | `0x8000` (32768) |
| boot_app0 | `firmware/boot_app0.bin` | `0xe000` (57344) |
| app | `firmware/firmware.bin` | `0x10000` (65536) |

- 빌드: Arduino-ESP32 core 3.3.10 · `esp32:esp32:esp32s3` · Flash 16MB(QIO) · Partition `app3M_fat9M_16MB` · PSRAM OPI · USB CDC On Boot
- 파티션: nvs 0x9000(20K) · otadata 0xe000(8K) · app0 0x10000(3MB) · app1 0x310000 · ffat 0x610000 · coredump 0xff0000
- 펌웨어 크기: **1,164,368 bytes** (app, 스케치 1,164,214 B / 37%) · bootloader 19,984 · partitions 3,072 · boot_app0 8,192
- SHA256: `firmware.bin` `90b113f55b8c45c64d368e8693db3a569f6031f21983a320470ad0855d80029e` · `bootloader.bin` `b41be55a…` · `partitions.bin` `ace02503…` · `boot_app0.bin` `f94c5d78…`

## v2.1.0 변경점

### 1) 내장 스피커 소리 수정 (최우선)
- 보드 우측에 **초소형 박스 스피커가 납땜 내장**되어 있음(`SP` 패드 → NS4150B 출력)을 실물 사진으로 확인.
- **I2C 원인 수정**: `es8311.c`가 `esp32-hal-i2c.h`의 `i2cWrite/i2cWriteReadNonStop`을 직접 호출하던 것을 **Arduino `Wire` 브리지**(`es8311_bus_write/read`: `Wire.beginTransmission` / `Wire.requestFrom`)로 교체 → CST9217 터치·AXP2101과 **같은 100 kHz `TwoWire` 버스**를 공유.
- **코덱 주소 자동 탐색**(0x18 CE-low / 0x19 CE-high) 후 초기화, `es8311_voice_mute(h,false)`로 DAC 뮤트 해제, **볼륨 95**(기존 78, 공식 예제 90).
- **효과음 강화**: 파형 `vol` 70~93(기존 24~54), 길이 연장, 릴리즈 페이드 + 재생 후 **60 ms 무음(0샘플) 플러시 패딩**, 마스터 게인 32000.
- **부팅 확인음**: 스플래시가 끝나 홈 화면에 들어올 때 `SFX_SELECT` 1회 재생 → 부팅 직후 바로 소리 동작 확인.
- 새 구매음 `SFX_BUY` 추가. 부팅 시 시리얼 로그로 `[audio] ES8311 probe 0x18=… 0x19=…` / `init ok: REG00=… REG31=… REG32=… (vol 95)` / `I2S ok (PA GPIO46=1)` 출력.
- AXP2101 전원 레일은 공식 `08_ES8311`·`factory` 예제 모두 별도 레일 활성화 없이 동작하므로 추가 제어 없음(초기화는 기존 충전 프로필만 설정).

### 2) 코인 & 상점 (다마고치 보상 루프)
- 기존 '간식 개수'를 **코인**으로 통일:
  - 첫 시도 정답 **+10 코인**(+10 XP), 재도전 정답 **+5 코인**(+5 XP), 스테이지 클리어 보너스 **+30 코인**(+20 XP)
- **홈 화면**: 맨 위 **코인 배지(금화 아이콘 + 보유 수)**, 그 아래 LV 알약·XP 게이지, 사과/하트 게이지, 몬스터(스케일 5), 하단 `[단어 학습]` `[상점]` 버튼 2개.
- **상점 화면** (큼직한 4줄, 466×466 원형 `r ≤ 199` 준수):
  1. **사과 (10 코인)** — 즉시 구매 → 홈으로 돌아와 몬스터가 냠냠 (포만감 +30, 기분 +15)
  2. **딸기 케이크 (25 코인)** — 즉시 구매 → 냠냠 + 하트 폭죽 (포만감 +60, 기분 +35)
  3. **별 모자 (50 코인)** — 1회 구매로 영구 해금, 구매 시 자동 착용. 다시 누르면 **착용/벗기 토글**. 착용 시 홈·퀴즈·클리어·레벨업 화면 몬스터 머리 위에 **픽셀 별 모자** 표시
  4. **황금 왕관 (100 코인)** — 1회 구매로 영구 해금, **착용/벗기 토글**. 착용 시 **반짝이는 황금 왕관**(양옆 스파클이 260 ms마다 반짝) 표시
- 코인이 모자라면 가격 칩이 어둡게 표시 + `코인이 부족해~`, 배부르면(포만감 ≥95) `배불러~` 안내.
- **NVS 저장(`charm21`)**: XP · 코인 · 보유 아이템 비트마스크 · 현재 착용 액세서리 · 포만감 · 기분 · 단계 · 클리어 비트마스크 · 별점 → 재부팅 후 유지. 레벨 배지 3번 탭 → 전체 초기화.
- **시리얼 연동**: `MW?`(상태에 coins 포함) / `MW:COINS <n>` (`MW:SNACKS` 별칭 유지) / `MW:XP` / `MW:STEP` / `MW:WORD` / `MW:RESET`.

### 3) 유지 항목
- 터치: v2.0.2의 `charm_touch.cpp` 그대로 (25 ms 폴링 + `TP_INT`, `firePress()`에서 `g_pressId` 보존, 100 kHz 공유 I2C).
- 고딕 안티앨리어싱 폰트(Pretendard Bold 4bpp), 1~10단계 × 10단어=100단어, 순차 해금, 4단계 진화.

## 디렉터리

- `index.html` — 한국어 안내 페이지 (ESP Web Tools 로컬 번들 사용: `esp-web-tools/` v10.5.2)
- `manifest.json` — ESP Web Tools 매니페스트 (version 2.1.0)
- `firmware/` — 4개 바이너리
- `img/` — 화면 미리보기 (실기 화면이 아니라 동일 레이아웃·폰트의 목업 렌더): screen-home / screen-hat / screen-shop / screen-shop-wear / screen-quiz / screen-quiz-crown / screen-steps / screen-clear / screen-cake / screen-feed / screen-egg / screen-legend / og.png
- 펌웨어 소스: `deliverables/monster-charm-2/src/monster_charm_2/`

## 크레딧

- 폰트: Pretendard Bold (SIL OFL 1.1)
- 라이브러리: GFX Library for Arduino 1.6.4 · SensorLib 0.3.1 · Waveshare board_config (핀맵) · ESP_I2S · ES8311 driver (Espressif, Apache-2.0, Wire 브리지 수정)
- 설치 도구: ESP Web Tools 10.5.2 (Apache-2.0)
