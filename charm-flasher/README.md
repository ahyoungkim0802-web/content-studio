# 몬스터 참 2호 · 웹 플래셔 (charm-flasher)

Waveshare **ESP32-S3-Touch-AMOLED-1.75** (ESP32-S3R8 · 16MB Flash · 8MB OPI PSRAM · CO5300 466×466 원형 AMOLED · CST9217 터치 · ES8311+NS4150B 오디오 · AXP2101 PMIC)
보드용 **MONSTER WORLD 단어 다마고치 참 2호 (v2.0.0)** 펌웨어와 ESP Web Tools 원클릭 설치 페이지입니다.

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
- 펌웨어 크기: **1,141,760 bytes** (app, 스케치 1,141,610 B / 36%) · bootloader 19,984 · partitions 3,072 · boot_app0 8,192
- SHA256: `firmware.bin` `bfef88084f21c11c658a48fe696cc961896558926cd189a23bade7f0469fac1f` · `bootloader.bin` `b41be55a…` · `partitions.bin` `ace02503…` · `boot_app0.bin` `f94c5d78…`

## v2.0.0 기능

- **고딕 안티앨리어싱 폰트**: Pretendard Bold(4bpp 알파) — 영단어 58/48/40/34px, 한글 보기 40/34/28/22px, 라벨. 1.75인치 화면에서도 또렷하게 읽힘
- **다마고치 육성 루프**:
  - 홈 상단 `LV.x` + XP 게이지(다음 진화까지 남은 XP 표시), 그 아래 **사과(포만감) · 하트(기분)** 게이지
  - 단어 정답 → XP + **간식(열매)** 획득(+2 / 재도전 +1), 포만감·기분 상승
  - `[밥 주기 (간식 n)]` 버튼 → 간식 소비, 포만감 +28 · 기분 +15, 냠냠 애니메이션 + 대사("냠냠! 맛있어!", "고마워~!")
  - 몬스터 쓰다듬기 → 점프·하트·기분 +8 + 대사("기분 좋아!", "한 판 더 할래?", "또 놀아줘~")
  - 상태에 따라 표정 변화: 배고픔(울상·"배고파~"), 심심(졸림·"심심해~"), 신남(웃음)
  - **4단계 진화**: LV.1 EGG → LV.2 BABY (80 XP) → LV.3 FLAMY (220 XP) → LV.4 LEGEND (480 XP)
- **심플 단어학습기 (1~10단계 × 10단어 = 100단어 내장)**:
  - 홈 `[단어 학습]` → `단계 선택` 10타일. **1단계만 열려 있고**, 클리어하면 다음 단계 해금. 클리어한 단계는 금테·별 표시로 언제든 재도전
  - 각 단계 10문제 2지선다(뜻 고르기). 정답 +10 XP·간식 +2, 재도전 +5 XP·간식 +1
  - 10문제를 모두 맞히면 `STAGE CLEAR!` 연출 + 별(첫 시도 정답 수) + **보너스 +20 XP · 간식 +5**
  - AI CHAT 제거. 홈은 몬스터 + 상태 게이지 + 버튼 2개(`단어 학습` / `밥 주기`)만 남긴 심플 구성
- **터치 개선**: CST9217을 8ms 고정 주기로 항상 폴링(IRQ 즉시 반응) → 릴리즈 누락으로 "안 눌림"이 생기지 않게 수정, 히트박스 확대(버튼 ±4~8px, 보기 행 분할, 타일 ±4px), 누르는 순간 70ms 눌림 표현(색/위치) 후 동작
- **소리 (ES8311 + I2S + NS4150B PA GPIO46)**: 터치음·선택음·정답 딩동댕·오답음·먹이/쓰다듬기·클리어/레벨업 팡파르 (보드 내장 스피커 없음 → MX1.25 2P SPK 단자에 외장 스피커 필요)
- **저장**: XP · 간식 · 포만감 · 기분 · 현재 단계 · 클리어 단계 비트마스크 · 별점을 NVS(`charm2`)에 저장. 상단 레벨 배지 3번 톡톡 → 초기화
- **몬스터월드 연동 기반**: USB 시리얼(Web Serial) 프로토콜 `MW?` / `MW:XP <n>` / `MW:SNACKS <n>` / `MW:STEP <n>` / `MW:WORD <step> <idx> <en>|<ko>|<wrong>` / `MW:CLEARWORDS` / `MW:RESET`
  (단어 행은 `mw_words`의 book=step, unit, no, en, ko 구조에 대응. 실제 학원 단어장은 서버 함수 전용이라 기본 100단어는 내장 목록 사용)

## 디렉터리

- `index.html` — 한국어 안내 페이지 (ESP Web Tools 로컬 번들 사용: `esp-web-tools/` v10.5.2)
- `manifest.json` — ESP Web Tools 매니페스트 (version 2.0.0)
- `firmware/` — 4개 바이너리
- `img/` — 화면 미리보기 (실기 화면이 아니라 동일 레이아웃·폰트의 목업 렌더)
- 펌웨어 소스: `deliverables/monster-charm-2/src/monster_charm_2/`

## 크레딧

- 폰트: Pretendard Bold (SIL OFL 1.1)
- 라이브러리: GFX Library for Arduino 1.6.4 · SensorLib 0.3.1 · Waveshare board_config (핀맵) · ESP_I2S · ES8311 driver (Espressif, Apache-2.0)
- 설치 도구: ESP Web Tools 10.5.2 (Apache-2.0)
