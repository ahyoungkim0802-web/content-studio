# Wordie (워디) — 초등~수능 1,000단어 완전판 · 웹 플래셔 (charm-flasher)

> 🐑 **다른 설치 페이지**: [`fortune-sheep/`](fortune-sheep/) — 한글 포춘 양(Fortune Sheep 2027) v1.0.0 · ESP32-S3-Touch-AMOLED-1.75C(Rev1.1) 전용 · [라이브](https://ahyoungkim0802-web.github.io/content-studio/charm-flasher/fortune-sheep/)


Waveshare **ESP32-S3-Touch-AMOLED-1.75 / 1.75C** (ESP32-S3R8 · 16MB Flash · 8MB OPI PSRAM · CO5300 466×466 원형 AMOLED · CST9217 터치 · ES8311+NS4150B 오디오 · AXP2101 PMIC)
보드용 **MONSTER WORLD 영영 어휘 다마고치 「Wordie (워디)」 v3.1.0** 펌웨어와 ESP Web Tools 원클릭 설치 페이지입니다.

- 라이브: https://ahyoungkim0802-web.github.io/content-studio/charm-flasher/
- 사용: 크롬/엣지 → USB-C 연결 → **[Wordie 설치하기]** → 포트 선택(`USB JTAG/serial debug unit`) → 완료 후 자동 재부팅
- 포트가 안 보이면 **BOOT 버튼을 누른 채 USB 연결 후 2초 뒤 떼기**
- 공식 스피커 테스트 페이지: `speaker-test/` (v2와 동일, 그대로 유지)

## 매니페스트 (`manifest.json`)

| 파트 | 파일 | 오프셋 |
| --- | --- | --- |
| bootloader | `firmware/bootloader.bin` | `0x0` (0) |
| partition table | `firmware/partitions.bin` | `0x8000` (32768) |
| boot_app0 | `firmware/boot_app0.bin` | `0xe000` (57344) |
| app | `firmware/firmware.bin` | `0x10000` (65536) |

- 버전: **3.1.0** · 이름: `Wordie — 영영 어휘 다마고치 (MONSTER WORLD Edition)`
- 빌드: Arduino-ESP32 core 3.3.10 · `esp32:esp32:esp32s3` · Flash 16MB(QIO) · Partition `app3M_fat9M_16MB` · PSRAM OPI · USB CDC On Boot
- 펌웨어 크기: **1,329,072 bytes** (app, 스케치 1,328,930 B / 42%) · bootloader 19,984 · partitions 3,072 · boot_app0 8,192 — 3MB 앱 파티션 여유 약 1.82 MB (58%)
- SHA256: `firmware.bin` `056109944263e7dd86cfded7f422f46e8c766bbf3422378be5f0208079af7967` · `bootloader.bin` `b41be55a…` · `partitions.bin` `ace02503…` · `boot_app0.bin` `f94c5d78…`

## v3.1.0 변경점 (초등~수능 1,000단어 완전판)

### 1) 1,000단어 커리큘럼 (단계당 100단어 × 10단계, 중복 0건)
- **STEP 1~2 (200단어)**: AR 2점대 ~ 미국 초등 저학년 필수 어휘
- **STEP 3~4 (200단어)**: 미국 초등 고학년 · 리딩 핵심 어휘
- **STEP 5~6 (200단어)**: 중등 필수 · 심화 어휘
- **STEP 7~8 (200단어)**: 고등 내신 · 모의고사 핵심 어휘
- **STEP 9~10 (200단어)**: 수능 · 최상위 빈출 영단어
- 모든 1,000단어 각각에 자체 작성 `[DEF]` 영영 정의 3지선다 · `[CONTEXT]` 문맥 빈칸(`_____`) 3지선다 · `[SYN]` 유의어 3지선다. `PROGMEM`/`const` 문자열 테이블(`VW_TABLE[10][100]`)로 저장.

### 2) 한 판 = 10문제 · 첫 시도 8/10 통과 · 80/100 해금
- 한 판(세션)을 시작하면 그 단계 100단어에서 **10문제**를 뽑아요 — **아직 마스터하지 않은 단어를 우선** 출제하고, 남은 자리는 마스터한 단어로 채워요.
- 문제 유형은 `(단어번호 + 시도) % 3`으로 [DEF] / [CONTEXT] / [SYN]을 돌리고, 정답 위치도 결정적.
- 오답 처리는 v3.0.1 그대로: 정답 색 스포일러 없이 **`Not quite! Try again later`** → 650 ms 뒤 **`다음 문제 >`**, 판 맨 뒤 **오답 복습 큐**(`R 1/2`)에서 스스로 맞힐 때까지 반복.
- **통과 기준**: 한 판 10문제 중 **첫 시도 8개 이상**. 통과하면 첫 시도에 맞힌 단어가 **마스터**로 저장돼요(+30 코인 · +20 XP). 8개 미만이면 복습까지 마쳐도 클리어 화면에 **`아쉽다! 첫 시도 8/10 이상이어야 통과예요`** 와 점수(`6/10`), **`다시 도전`** 버튼이 뜨고 아무것도 저장·해금되지 않아요.
- **다음 단계 해금**: 그 단계의 **100단어 중 80단어 이상**을 마스터하면 **CLEAR** + 다음 단계가 열려요. 통과했지만 아직 80/100이 아니면 클리어 버튼이 **`한 판 더`**.
- **단계 선택 타일 캡션**에 진척도(`30/100` 또는 `CLEAR`)가 표시돼요(타일 번호 40px baseline 32, 캡션 FACE_20 baseline 56).
- **저장**: 단계별 100비트 마스터 비트맵(`g_mastered[10][13]`, 130 B)을 NVS `charm3`의 blob **`mst`** 로 저장. XP·코인·아이템·모드 등 기존 키는 그대로.
- 클리어 화면 상단 오른쪽에 그 단계 진척도(`30/100` / `CLEAR`) 표시.
- 한글 모드(100단어) 토글 `[영영]` ↔ `[한글]` 유지 — 한글 모드는 기존 규칙(10단어·10문제·단계 클리어 시 다음 단계) 그대로.

### 3) 유지
- Wordie (워디) 브랜딩, `Vocabulary Workshop` 상표명 미노출, `charm_touch.cpp`(25 ms 폴링, 100 kHz 공유 I2C) **변경 없음**(md5 `307c90ee…` 동일).
- 다마고치 애니메이션·상점 4종·4단계 진화·시리얼 프로토콜(`MW?` 등)·한글 모드.

## 디렉터리

- `index.html` — 한국어 안내 페이지 (ESP Web Tools 로컬 번들 `esp-web-tools/` v10.5.2)
- `manifest.json` — ESP Web Tools 매니페스트 (version 3.1.0)
- `firmware/` — 4개 바이너리 (firmware.bin만 v3.1.0으로 교체, bootloader/partitions/boot_app0는 동일)
- `img/` — 화면 미리보기(동일 레이아웃·폰트 목업 렌더): screen-splash / screen-home / screen-home-hop / screen-def / screen-def-hard / screen-quiz / screen-ctx-long / screen-syn / screen-syn-hard / screen-word / screen-correct / screen-wrong / screen-wrong-next / screen-review-go / screen-review / screen-review-correct / screen-review-wrong / screen-ko-review / screen-wink / screen-pet / screen-munch / screen-ko / screen-shop / screen-shop-wear / screen-steps / screen-steps-basic / screen-clear / screen-clear-review / screen-fail / screen-levelup / screen-egg / screen-legend / screen-hat / screen-cake / screen-feed / screen-quiz-crown / og.png
- 펌웨어 소스·툴: `deliverables/monster-charm-3/` (`src/monster_charm_3/`, `tools/`, `screens/`, `mock/`, `firmware/`)

## 크레딧

- 폰트: Pretendard Bold (SIL OFL 1.1)
- 라이브러리: GFX Library for Arduino 1.6.4 · SensorLib 0.3.1 · Waveshare board_config (핀맵) · ESP_I2S · ES8311 driver (Espressif, Apache-2.0, Wire 브리지 수정)
- 설치 도구: ESP Web Tools 10.5.2 (Apache-2.0)
