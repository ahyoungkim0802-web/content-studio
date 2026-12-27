# 몬스터 참 1호 · 웹 플래셔 (charm-flasher)

Waveshare **ESP32-S3-Touch-AMOLED-1.75** (ESP32-S3R8 · 16MB Flash · 8MB OPI PSRAM · CO5300 466×466 원형 AMOLED · CST9217 터치 · AXP2101 PMIC)
보드용 **MONSTER WORLD AI 영어 다마고치 참 시제품 1호** 펌웨어와 ESP Web Tools 원클릭 설치 페이지입니다.

- 라이브: https://ahyoungkim0802-web.github.io/content-studio/charm-flasher/
- 사용: 크롬/엣지 → USB-C 연결 → **[몬스터 참 1호 설치하기]** → 포트 선택(`USB JTAG/serial debug unit`) → 완료 후 자동 재부팅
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
- 펌웨어 크기: 539,614 bytes (app) / bootloader 19,984 / partitions 3,072 / boot_app0 8,192

## 시제품 1호 기능 (오프라인)

- **홈**: 픽셀 몬스터 다마고치(눈 깜빡임·둥실 숨쉬기·터치하면 하트/표정), 상단 LV/XP 게이지, 하단 `[WORD QUIZ]` `[AI CHAT]`
- **WORD QUIZ**: 핵심 영어 단어·표현 25개, 2개 보기(한국어 뜻) → 정답 시 점프·하트·+15 XP(재도전 +8 XP), 오답 시 정답 링 표시
- **AI CHAT**: 화면을 톡 → 몬스터의 오늘의 영어 한마디 → 2개 답변 선택 → 반응(한국어 힌트 포함) 6턴
- **진화**: LV.1 EGG (0~39 XP) → LV.2 FLAMY (40~129) → LV.3 LEGEND (130~200), 레벨업 전용 연출
- 진행도는 NVS에 저장. 홈 상단 레벨 배지를 3번 톡톡 누르면 초기화

## 디렉터리

- `index.html` — 한국어 안내 페이지 (ESP Web Tools 로컬 번들 사용: `esp-web-tools/` v10.5.2)
- `manifest.json` — ESP Web Tools 매니페스트
- `firmware/` — 4개 바이너리
- `img/` — 화면 미리보기 (실기 화면이 아니라 동일 레이아웃의 목업 렌더)
- 펌웨어 소스: `deliverables/monster-charm-1/src/monster_charm_1/`

## 크레딧

- 폰트: Galmuri11 (quiple, OFL) — 영문 GFXfont / 한글 비트맵 (22px)
- 라이브러리: GFX Library for Arduino 1.6.4 · SensorLib 0.3.1 · Waveshare board_config (핀맵)
- 설치 도구: ESP Web Tools 10.5.2 (Apache-2.0)
