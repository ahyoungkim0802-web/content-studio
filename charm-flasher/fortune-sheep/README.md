# 🐑 한글 포춘 양 (Fortune Sheep 2027) v1.0.0 — 펌웨어 · 웹 플래셔

Waveshare **ESP32-S3-Touch-AMOLED-1.75C (Rev1.1)** 보드용 **한글 포춘 쿠키 다마고치 「한글 포춘 양 1호」** 펌웨어(v1.0.0)와 크롬 원클릭 설치 페이지입니다. 완전 오프라인 · 0 토큰.

- 라이브: https://ahyoungkim0802-web.github.io/content-studio/charm-flasher/fortune-sheep/
- 저장소: `ahyoungkim0802-web/content-studio` → `charm-flasher/fortune-sheep/` (기존 `charm-flasher/` Wordie·`passport/` 설치 페이지는 그대로 유지)
- `firmware/firmware.bin` SHA256 `aa8bfa7b54b3e6229adcea056f16cdd21dd6b7b89f19c175dd19766c6bc88fff` · `manifest.json` version `1.0.0`

## 설치 (3단계)

1. 맥·윈도우 **크롬(Chrome)** 또는 **엣지(Edge)**로 위 주소를 엽니다.
2. USB-C로 보드를 연결하고 **[한글 포춘 양 설치하기]** → 포트 선택(`USB JTAG/serial debug unit`) → **Erase device** 체크된 채로 진행.
3. 완료 후 자동 재부팅 → `FORTUNE SHEEP / 한글 포춘 양 / v1.0.0` 스플래시 → 메인 화면.

## 보드 · 핀 구성 (1.75C Rev1.1 전용)

| 항목 | 값 (1.75C) | 원래 1.75와 다른 점 |
| --- | --- | --- |
| MCU / 메모리 | ESP32-S3R8 · 32MB Flash · 8MB OPI PSRAM | 1.75는 16MB Flash |
| 디스플레이 | CO5300 466×466 QSPI AMOLED — CS 12, SCK 38, D0–D3 4–7, **RST 1** | 1.75 RST 39 |
| 터치 | CST9217 I2C 0x5A — SDA 15, SCL 14, INT 11, **RST 2** | 1.75 RST 40 |
| 전원 | AXP2101 I2C 0x34, **PWR 키 감지 GPIO3(누르면 HIGH)**, BOOT GPIO0(액티브 로우) | 1.75는 PMU PEK |
| IMU | QMI8658 I2C 0x6B (INT 21) — 흔들어서 쿠키 깨기 | — |
| 오디오 | ES8311 — **MCLK 16**, BCLK 9, WS 45, DOUT 8, DIN 10, PA 46 | 1.75 MCLK 42 |

출처: Waveshare 1.75C 공식 `pin_config.h`·회로도·Arduino 예제. (사용자 실물 PCB `IMG_4147` = `ESP32-S3-Touch-AMOLED-1.75C Rev1.1`)

## 배터리 (AXP2101) — USB-C를 뽑아도 켜져 있게

v1.0.0은 부팅 시 AXP2101을 **명시적으로** 설정하고 시리얼(115200)에 전/후 레지스터를 찍습니다:

| 레지스터 | 설정 | 의미 |
| --- | --- | --- |
| 0x12 bit3 = 1 | **BATFET enable** | 배터리만으로 시스템 유지(쉽 모드 해제). USB 제거 시 즉시 꺼지던 원인 후보 |
| 0x68 bit0 = 1 | 배터리 감지 ON | AXP2101이 셀 존재를 인식 |
| 0x18 bit0=0 / bit1=1 / bit3=1 | 워치독 OFF · **충전 ON** · 게이지 ON | 충전 허용 + 게이지 활성화 |
| 0x30 = 0x1D | ADC: 배터리·VBUS·SYS·다이온도 ON, TS OFF | 전압 읽기 |
| 0x61 = 2 | 사전충전 50mA | DTP502030 250mAh 기준 |
| 0x62 = 6 | **충전 전류 150mA** | 250mAh 0.6C (기본 400mA=1.6C에서 낮춤) |
| 0x63 = 1 | 종료 전류 25mA | 0.1C |
| 0x64 = 3 | 목표 전압 4.20V | |
| 0x1A = 0xA0 | 저전압 경고 15% · 종료 0% | 게이지가 0%로 튀어도 강제 종료 안 함 |

### 화면에서 진단하기

- **메인 화면 시계 아래**: 작은 배터리 아이콘 + `78%` (감지 안 되면 `BAT?`, 충전 중이면 번개).
  - 퍼센트는 AXP2101 게이지(0xA4)와 전압 추정(3.3–4.15V)을 비교해, 게이지가 35% 이상 벗어나면 전압 추정을 사용.
- **그 줄을 탭 → 배터리 진단 카드** (1초마다 갱신, 15초 뒤 또는 탭으로 닫힘):
  - `배터리 3.92V (78%)` / `배터리 감지 안 됨`
  - `USB 5.01V 충전중` · `방전중` · `완충` · `대기` / `USB 연결 안 됨`
  - `BATFET 켜짐  감지 켜짐`
  - `설정 150mA 4.20V`
  - 도움말 한 줄
- **시리얼 로그 예**: `[fs] AXP2101 0x4A found — dumping registers before init: ...` → `[fs] AXP2101 init done — registers after: r12=0x.. r18=0x.. r62=0x06 ...` → `[fs] PWR st1=.. st2=.. | BAT YES 3920mV 78% ... | VBUS IN 5010mV | CHARGING | BATFET OPEN det ON`

> ⚠️ 실기에서 만약 진단 카드가 **배터리 감지 안 됨 / 0V**로 나오면 펌웨어 문제가 아니라 AXP2101이 셀을 못 보는 것(커넥터 접촉, 보호회로 잠김, 배터리 불량)이라 다른 배터리로 교차 확인이 필요합니다. **BATFET 꺼짐**이면 `0x12` 쓰기가 반영되지 않은 것이니 재설치(Erase 체크)해 보세요.

## 무엇이 되나요

| 동작 | 방법 | 반응 |
| --- | --- | --- |
| **운세 보기** | 쿠키를 톡 / 보드 흔들기(QMI8658) / BOOT 키 짧게 | 쿠키 두 조각이 벌어지고 쪽지가 올라오며 **한글 포춘 1줄** 표시. 다시 탭하거나 12초 뒤 메인으로 |
| **쓰다듬기** | 양 머리(얼굴·털) 톡 | 눈웃음 `^ ^` + 볼터치 + 하트 3개 두둥실 + 살짝 콩. 애정 +7 |
| **건초 간식** | 아래 하트 3개 톡 | 건초가 나타나 냠냠(쿠키 치우고 건초), 애정 +34 (최대 100) |
| **하트(애정)** | — | 3개의 파스텔 하트: 20 / 55 / 90 이상에서 하나씩 켜짐. 12분마다 −1, NVS 저장 |
| **시계** | — | `11:24`에서 시작해 1분마다 흐름(밝은 코코아 픽셀 폰트). 자정이 지나면 ‘오늘의 운세’ 새로 시작 |
| **배터리 진단** | 시계 아래 배터리 줄 톡 | 위 진단 카드 |
| **화면 끄기** | PWR 키 짧게 | 밝기 0 ↔ 215, 아무 곳이나 탭해도 깨어남 |
| **소리** | — | 쿠키 깨짐 3음 차임, 쓰다듬기 2음, 냠냠 3음 (아주 작게). 오디오 초기화 실패해도 부팅·화면 정상 |

- **운세 135개**: 100% 자체 작성한 한국어 한 줄 위로/스토아·인문학 감성 메시지. 전부 **2줄 이내**(실측 최대 줄 폭 218px ≤ 220px)로 쪽지(252×96) 안에 넉넉히 들어갑니다.
- **폰트**: Galmuri11-Bold 11px 원본 픽셀 글리프(1bpp) 아틀라스 413자(ASCII + 사용된 한글 317자). 시계는 ×4(44px), 운세·진단은 ×2(22px) 정수 배율로 계단 없이 선명.
- **‘오늘의 운세’ 저장**: NVS `fsheep` — `aff`(애정), `lastF`·`today`(마지막/오늘 운세), `day`(일차), `n`(깬 횟수), `seen`(오늘 본 운세 135비트). 같은 날에는 본 운세를 피해 뽑고, 자정이 지나면 초기화.
- **오프라인**: Wi-Fi·NTP 없음(시계는 11:24에서 시작). NTP 동기화는 v1.1 선택 사항.

## 펌웨어 사양

| 항목 | 값 |
| --- | --- |
| 보드 | Waveshare ESP32-S3-Touch-AMOLED-1.75C Rev1.1 (ESP32-S3R8 · 32MB Flash · 8MB OPI PSRAM) |
| 디스플레이 | CO5300 466×466 QSPI AMOLED (offsets 6/0/0/0, `Arduino_ESP32QSPI`) |
| 터치 | CST9217 0x5A, 25ms 폴링 + INT(11) FALLING, RST 2 리셋 펄스 |
| IMU | QMI8658 0x6B, ACC 4G / 250Hz, 25Hz 샘플링, `abs(\|a\|-1g) ≥ 0.62g` + 1.6초 쿨다운 |
| 전원 | AXP2101 0x34 — 위 표 참고. I2C 100kHz 공유 버스 |
| 오디오 | ES8311 0x18 (Wire 브리지), 16kHz, 볼륨 78 / DAC 0xCC, PA 46 |
| 툴체인 | arduino-cli 1.6.1 · esp32:esp32 **3.3.13** |
| FQBN | `esp32:esp32:esp32s3:FlashSize=16M,PartitionScheme=app3M_fat9M_16MB,PSRAM=opi,CDCOnBoot=cdc,USBMode=hwcdc,UploadMode=default,FlashMode=qio` |
| 앱 크기 | **515,558 B** (16% of 3MB, 여유 2.63MB) · bootloader 20,000 · partitions 3,072 · boot_app0 8,192 |
| RAM | 정적 27,892 B · PSRAM 프레임버퍼 434KB + 스테이징 434KB |
| 파티션 오프셋 | bootloader `0x0` · partitions `0x8000` · boot_app0 `0xE000` · app `0x10000` |
| SHA256 | firmware `aa8bfa7b…88fff` · bootloader `f3a3b23b…64ba` · partitions `ace02503…6da9` · boot_app0 `f94c5d78…17f0` · merged16MB `f4e67a5a…7f` |

> FlashSize는 16M로 빌드했습니다(파티션은 앞 16MB만 사용). 32MB Flash 보드에서도 그대로 동작합니다.

## 검증 (이 환경에서 실제로 돌린 것)

- `tools/validate.py` → **ERRORS: none**
  - 운세 135개(중복 0) 모두 2줄 이내, 최대 줄 폭 218px ≤ 220px, 누락 글리프 0.
  - 466×466 원형 안전원(r ≤ 228) 검사: 메인(시계 183·배터리줄 126·양 199·하트 208·반짝임 138), 운세(쿠키 196·쪽지 142·쪽지시트 226→수정 후 220·부스러기 144), 진단 카드 223, 스플래시 — 전부 통과.
  - UI 문자열·진단 행 폭 검사(카드 안쪽 321px 이내).
  - 핀 정의(LCD_RESET 1, TP_RST 2, I2S_MCK_IO 16, PWR_SENSE 3, BOOT_BTN 0 …) 확인.
- `tools/mock.py` → 466×466 실제 픽셀 미리보기 14장 생성(펌웨어와 **같은** 글리프 아틀라스·스프라이트·좌표로 렌더) → 눈으로 확인: 한글 또렷, 잘림 없음.
- 펌웨어 컴파일: `arduino-cli compile` 오류 0, 경고 없음. 바이너리 안에 운세 135/135·UI 문자열·`[fs] AXP2101 init done` 포함 확인.
- 라이브: GitHub Pages 반영 후 `manifest.json`·`firmware.bin`·`index.html` HTTP 200 및 SHA256 로컬 일치 확인(아래 "라이브 검증" 참고).

## 아직 실기로 확인하지 못한 것 (플래싱 후 확인 필요)

1. **실제 보드 동작**: 이 환경에 USB로 연결된 1.75C가 없어 실기 부팅·터치 좌표·화면 밝기·스플래시 전환은 컴파일·목업 검증까지만 했습니다. (특히 1.75C의 `setMirrorXY(true,true)`·`setMaxCoordinates(465,465)`는 Waveshare 1.75C 예제 기준이며, 원래 1.75와 동일한 설정입니다.)
2. **배터리**: `0x12 bit3`(BATFET)·`0x68`(감지)·`0x18`(충전) 설정이 실제 DTP502030 셀에서 USB 제거 후 유지되는지 **실기 확인 필요**. 진단 카드의 `BATFET 켜짐`, `배터리 3.xxV`가 보이면 소프트웨어 설정은 적용된 것. 여전히 감지 안 됨이면 하드웨어(접촉·보호회로·셀) 문제로 봐야 합니다.
3. **게이지 vs 전압 추정**: 250mAh 셀에서 AXP2101 게이지(0xA4)가 정확한지는 실측이 필요합니다. UI는 게이지와 전압 추정이 35% 이상 다르면 전압 추정(3.3–4.15V 선형)을 사용합니다.
4. **흔들기 민감도**: `SHAKE_THRESHOLD 0.62g`(1g 대비 편차) — 실기에서 너무 민감/둔하면 `fs_config.h` 상수 조정 후 재빌드.
5. **소리 크기**: ES8311 볼륨 78/DAC 0xCC, 마스터 0.72 — 실기 스피커 음량·음질은 들려보고 조정 필요.
6. **PWR 키(화면 꺼짐)**: GPIO3 HIGH 감지 기준(1.75C 회로도). 4초 누름은 AXP2101 하드웨어 전원 차단(정상 동작)이라 짧게만 누르세요.

## 폴더

```
charm-flasher/fortune-sheep/
├── index.html            설치 페이지 (버터크림·라일락 톤)
├── manifest.json         ESP Web Tools 매니페스트 (v1.0.0, 4파트 오프셋)
├── firmware/
│   ├── bootloader.bin    @ 0x0
│   ├── partitions.bin    @ 0x8000
│   ├── boot_app0.bin     @ 0xE000
│   ├── firmware.bin      @ 0x10000   (515,712 B)
│   └── fortune-sheep-16MB-merged.bin   (esptool용 16MB 병합 이미지)
├── img/                  실제 픽셀 미리보기 14장 + og.png
├── esp-web-tools/        ESP Web Tools 10.5.2 로컬 번들
└── README.md
```

작업 폴더(소스·도구): `/workspace/work/fortune-sheep/`

```
src/fortune_sheep/
├── fortune_sheep.ino     상태기계(스플래시·메인·운세·진단), 터치/키/흔들기, NVS, 애니메이션
├── fs_pins.h             1.75C 핀 맵
├── fs_config.h           팔레트·레이아웃·타이밍·애정 상수
├── fs_canvas.*           PSRAM 프레임버퍼 → CO5300
├── fs_gfx.*              픽셀 텍스트(×2/×4), 줄바꿈, 도형, 링, 반짝임, 하트, 배터리 아이콘, 블렌드
├── fs_power.*            AXP2101 초기화(BATFET·감지·충전 150mA) + 진단 상태
├── fs_touch.*            CST9217 (RST 2)
├── fs_imu.*              QMI8658 흔들기
├── fs_audio.* + es8311.* ES8311 차임
└── 생성 헤더: fs_fonts.h(413 글리프) · fs_sprites.h(11 스프라이트) · fs_fortunes.h(135 운세 + 24 UI 문구)
tools/
├── content.py            운세 135 + UI 문구
├── artkit.py / art_sheep.py / art_cookie.py / art_open.py   픽셀 아트 생성(벡터→픽셀 다운샘플)
├── gen_assets.py         헤더 생성
├── mock.py               미리보기 렌더(펌웨어와 동일 아틀라스·좌표)
├── validate.py           레이아웃·내용·안전원·핀 검사
└── gen_og.py             OG 이미지
```

## 다시 빌드하기

```bash
cd /workspace/work/fortune-sheep/tools
python3 gen_assets.py      # 폰트·스프라이트·운세 헤더 재생성
python3 validate.py        # ERRORS: none
python3 mock.py            # ../preview/*.png 466×466 재렌더
python3 gen_og.py          # ../preview/og.png

cd /workspace/work/fortune-sheep
export ARDUINO_DIRECTORIES_DATA=/workspace/work/monster-charm/arduino-data
export ARDUINO_DIRECTORIES_DOWNLOADS=/workspace/work/monster-charm/arduino-dl
export ARDUINO_DIRECTORIES_USER=/workspace/work/monster-charm/arduino-user
/workspace/work/monster-charm/tools/arduino-cli compile \
  -b "esp32:esp32:esp32s3:FlashSize=16M,PartitionScheme=app3M_fat9M_16MB,PSRAM=opi,CDCOnBoot=cdc,USBMode=hwcdc,UploadMode=default,FlashMode=qio" \
  --build-path build --output-dir out src/fortune_sheep
```

(폰트: Galmuri11-Bold, SIL OFL 1.1 · 라이브러리: GFX Library for Arduino, SensorLib 0.3.1, XPowersLib 미사용(직접 I2C), 웹: ESP Web Tools 10.5.2)
