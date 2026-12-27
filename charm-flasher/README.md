# Wordie (워디) — 가방에 달고 다니는 영영 단어 친구 · 웹 플래셔 (charm-flasher)

Waveshare **ESP32-S3-Touch-AMOLED-1.75 / 1.75C** (ESP32-S3R8 · 16MB Flash · 8MB OPI PSRAM · CO5300 466×466 원형 AMOLED · CST9217 터치 · ES8311+NS4150B 오디오 · AXP2101 PMIC)
보드용 **MONSTER WORLD 영영 어휘 다마고치 「Wordie (워디)」 v3.0.1** 펌웨어와 ESP Web Tools 원클릭 설치 페이지입니다.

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

- 버전: **3.0.1** · 이름: `Wordie — 영영 어휘 다마고치 (MONSTER WORLD Edition)`
- 빌드: Arduino-ESP32 core 3.3.10 · `esp32:esp32:esp32s3` · Flash 16MB(QIO) · Partition `app3M_fat9M_16MB` · PSRAM OPI · USB CDC On Boot
- 펌웨어 크기: **1,206,912 bytes** (app, 스케치 1,206,762 B / 38%) · bootloader 19,984 · partitions 3,072 · boot_app0 8,192
- SHA256: `firmware.bin` `7f8d54fa560856b3a8d704c9b6adcec31583bbf4fef07a3e580a7c099e840856` · `bootloader.bin` `b41be55a…` · `partitions.bin` `ace02503…` · `boot_app0.bin` `f94c5d78…`

## v3.0.1 변경점

### 1) 오답 시 정답 스포일러 제거 + 단계 맨 뒤 오답 복습 큐 (Review Queue)
- 오답 보기만 분홍으로 표시하고 **정답은 초록색으로 하이라이트하지 않음**. 피드백 줄은 ENG-ENG 모드 **`Not quite! Try again later`**, 한글 모드 **`아쉬워요! 이따 다시 풀어요`** → 650 ms 뒤 **`다음 문제 >`**(단계 마지막 문제면 **`복습 가기 >`** / **`결과 보기 >`**).
- 정규 문제(ENG-ENG 6문제, 한글 10문제)를 마치면 바로 CLEAR가 아니라, 틀린 문제가 있으면 **복습 라운드**로 진입. 상단 카운터 금색 **`R 1/2`**.
- 복습에서 또 틀리면 정답을 보여주지 않고 큐 맨 뒤로 다시 넣어 **스스로 맞힐 때까지** 반복. 큐를 모두 비우면 STAGE CLEAR!
- 점수/별점은 **첫 시도 정답 개수** 기준(예: `5/6`, 만점 3★·80% 이상 2★). 첫 정답 +10 코인·+10 XP, 복습 정답 **+3 코인·+3 XP**, 클리어 +30 코인·+20 XP.

### 2) Wordie (워디) 브랜딩 · 상표 안전한 명칭
- 스플래시: `WORDIE` / `ENG-ENG VOCAB CHARM` / `AI CHARM v3.0.1` / `워디 · 영영 단어 친구`.
- 홈 토글 칩: **`[영영]`**(민트) ↔ **`[한글]`**(라일락). 말풍선 `영영 퀴즈 모드!` / `한글 뜻 모드!`.
- 페이지·manifest·이미지의 `Vocabulary Workshop`·`몬스터 참 3호` 표기는 모두 제거했습니다.

### 3) v3.0.0에서 유지
- **ENG-ENG VOCAB 1~10단계 × 6단어 = 60단어** 자체 작성 커리큘럼, 단어마다 `[DEF]` 영영 정의 · `[CONTEXT]` 문맥 빈칸 · `[SYN]` 유의어 3지선다.
- 한 단계 = 6문제(단어마다 1문제), 유형은 `(단어번호 + 시도) % 3`으로 돌아가 [DEF]/[CONTEXT]/[SYN] 각 2문제씩, 다시 하면 다른 유형.
- 살아 움직이는 다마고치(부유·깜빡임·윙크·점프·스파클·쓰다듬기·냠냠), 상점 4종(사과 10·딸기 케이크 25·별 모자 50·황금 왕관 100), 1~10단계 순차 해금, 4단계 진화(LV.1 EGG→LV.4 LEGEND), NVS(`charm3`), 시리얼 프로토콜(`MW?` 등).
- 터치: `charm_touch.cpp`·100 kHz 공유 I2C·25 ms 폴링(v2.0.2) **변경 없음**.
- 소리: v2.1.2 그대로(이 보드 내장 스피커는 무음 확인 → 화면 피드백 중심).

## 디렉터리

- `index.html` — 한국어 안내 페이지 (ESP Web Tools 로컬 번들 `esp-web-tools/` v10.5.2)
- `manifest.json` — ESP Web Tools 매니페스트 (version 3.0.1)
- `firmware/` — 4개 바이너리 (firmware.bin만 v3.0.1으로 교체, bootloader/partitions/boot_app0는 동일)
- `img/` — 화면 미리보기(동일 레이아웃·폰트 목업 렌더): screen-splash / screen-home / screen-home-hop / screen-def / screen-quiz / screen-syn / screen-word / screen-correct / screen-wrong / screen-wrong-next / screen-review-go / screen-review / screen-review-correct / screen-review-wrong / screen-ko-review / screen-wink / screen-pet / screen-munch / screen-ko / screen-shop / screen-clear / screen-clear-review / screen-steps / screen-levelup / screen-egg / screen-legend / screen-hat / screen-cake / screen-feed / screen-quiz-crown / screen-shop-wear / og.png
- 펌웨어 소스·툴: `deliverables/monster-charm-3/` (`src/monster_charm_3/`, `tools/`, `screens/`)

## 크레딧

- 폰트: Pretendard Bold (SIL OFL 1.1)
- 라이브러리: GFX Library for Arduino 1.6.4 · SensorLib 0.3.1 · Waveshare board_config (핀맵) · ESP_I2S · ES8311 driver (Espressif, Apache-2.0, Wire 브리지 수정)
- 설치 도구: ESP Web Tools 10.5.2 (Apache-2.0)
