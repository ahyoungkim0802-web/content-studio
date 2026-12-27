# 몬스터 참 3호 · Vocabulary Workshop · 웹 플래셔 (charm-flasher)

Waveshare **ESP32-S3-Touch-AMOLED-1.75 / 1.75C** (ESP32-S3R8 · 16MB Flash · 8MB OPI PSRAM · CO5300 466×466 원형 AMOLED · CST9217 터치 · ES8311+NS4150B 오디오 · AXP2101 PMIC)
보드용 **MONSTER WORLD 단어 다마고치 참 3호 — Vocabulary Workshop (v3.0.0)** 펌웨어와 ESP Web Tools 원클릭 설치 페이지입니다.

- 라이브: https://ahyoungkim0802-web.github.io/content-studio/charm-flasher/
- 사용: 크롬/엣지 → USB-C 연결 → **[몬스터 참 3호 설치하기]** → 포트 선택(`USB JTAG/serial debug unit`) → 완료 후 자동 재부팅
- 포트가 안 보이면 **BOOT 버튼을 누른 채 USB 연결 후 2초 뒤 떼기**
- 공식 스피커 테스트 페이지: `speaker-test/` (v2와 동일, 그대로 유지)

## 매니페스트 (`manifest.json`)

| 파트 | 파일 | 오프셋 |
| --- | --- | --- |
| bootloader | `firmware/bootloader.bin` | `0x0` (0) |
| partition table | `firmware/partitions.bin` | `0x8000` (32768) |
| boot_app0 | `firmware/boot_app0.bin` | `0xe000` (57344) |
| app | `firmware/firmware.bin` | `0x10000` (65536) |

- 버전: **3.0.0** · 이름: `몬스터 참 3호 Vocabulary Workshop (MONSTER WORLD Word Charm)`
- 빌드: Arduino-ESP32 core 3.3.10 · `esp32:esp32:esp32s3` · Flash 16MB(QIO) · Partition `app3M_fat9M_16MB` · PSRAM OPI · USB CDC On Boot
- 펌웨어 크기: **1,201,504 bytes** (app, 스케치 1,201,358 B / 38%) · bootloader 19,984 · partitions 3,072 · boot_app0 8,192
- SHA256: `firmware.bin` `f9ee11739e673973ae88a97c0e886a4fd6cb221c0d34a79acf11005316f8808e` · `bootloader.bin` `b41be55a…` · `partitions.bin` `ace02503…` · `boot_app0.bin` `f94c5d78…`

## v3.0.0 변경점

### 1) Vocabulary Workshop 영영 어휘 모드 (기본)
- **1~10단계 × 6단어 = 60단어** 자체 작성 커리큘럼(영유~초1 AR 2점대 → 초등 고학년 심화).
- 단어마다 **`[DEF]` 영영 정의 · `[CONTEXT]` 문맥 빈칸 · `[SYN]` 유의어** 3지선다 문제 데이터를 모두 보유.
- 한 단계 = 6문제(단어마다 1문제). 유형은 `(단어번호 + 시도) % 3`으로 돌아가 [DEF]/[CONTEXT]/[SYN]이 **각 2문제씩** 나오고, 다시 하면 다른 유형으로 바뀜.
- 문제 화면: 상단 유형 배지 필(`[DEF]` 민트 / `[CONTEXT]` 노랑 / `[SYN]` 분홍) · `1/6` 카운터 · 큰 단어(48px 자동 맞춤) 또는 2줄 문맥 문장(28px→22px 자동, 빈칸 `_____` 노랑) · 프롬프트/피드백 줄 · **선택지 3개**(정의는 20px 2줄, 단어는 34/28/22px) · 하단 작은 몬스터 마스코트(점프·하트·흔들기).
- 보상·경제는 v2.1과 동일: 첫 정답 **+10 코인·+10 XP**, 재도전 정답 **+5 코인·+5 XP**, 클리어 **+30 코인·+20 XP**.

### 2) VW ↔ 한글 모드 토글 칩 (홈)
- 홈 화면 「다음 진화까지 N XP」 오른쪽에 `[VW]`(민트)/`[한글]`(라일락) 칩. 누르면 **한글 모드**(v2의 뜻 고르기 10단계×10단어 100개, 2지선다)와 토글. 기본값 VW, NVS `mod`에 저장.

### 3) 살아 움직이는 다마고치
- 홈 몬스터: 숨쉬듯 ±4px 부유(그림자 폭 연동) · 깜빡임(가끔 두 번) · **윙크** · 가끔 **콩콩 두 번 점프** · 반짝 가루.
- 톡톡: 하트 눈(`love`) + 점프 + 하트·스파클이 계속 팡팡.
- 먹이: 새 `munch` 표정 + 간식이 입가로 오르내리며 냠냠 + 하트·별(케이크 하트 12 + 별 8).
- 스프라이트 표정 7→9종(`wink`, `munch` 추가), 영문 전용 20px 폰트 얼굴 추가.

### 4) 유지
- 터치: `charm_touch.cpp`·100 kHz 공유 I2C·25 ms 폴링(v2.0.2) **변경 없음**.
- 상점 4종(사과 10 · 딸기 케이크 25 · 별 모자 50 · 황금 왕관 100), 1~10단계 순차 해금, 4단계 진화(LV.1 EGG→LV.4 LEGEND), NVS(`charm3`), 시리얼 프로토콜(`MW?` 등).
- 소리: v2.1.2 그대로(이 보드 내장 스피커는 무음 확인 → 화면 피드백 중심).

## 디렉터리

- `index.html` — 한국어 안내 페이지 (ESP Web Tools 로컬 번들 `esp-web-tools/` v10.5.2)
- `manifest.json` — ESP Web Tools 매니페스트 (version 3.0.0)
- `firmware/` — 4개 바이너리 (firmware.bin만 v3.0.0으로 교체, bootloader/partitions/boot_app0는 동일)
- `img/` — 화면 미리보기(동일 레이아웃·폰트 목업 렌더): screen-home / screen-hat / screen-quiz / screen-syn / screen-def / screen-word / screen-correct / screen-reveal / screen-wink / screen-pet / screen-munch / screen-ko / screen-shop / screen-shop-wear / screen-steps / screen-clear / screen-levelup / screen-egg / screen-legend / screen-cake / screen-feed / og.png
- 펌웨어 소스·툴: `deliverables/monster-charm-3/` (`src/monster_charm_3/`, `tools/`)

## 크레딧

- 폰트: Pretendard Bold (SIL OFL 1.1)
- 라이브러리: GFX Library for Arduino 1.6.4 · SensorLib 0.3.1 · Waveshare board_config (핀맵) · ESP_I2S · ES8311 driver (Espressif, Apache-2.0, Wire 브리지 수정)
- 설치 도구: ESP Web Tools 10.5.2 (Apache-2.0)
