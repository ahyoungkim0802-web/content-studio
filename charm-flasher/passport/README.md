# Wordie Passport (워디 패스포트) — FoloToy AI Passport용 웹 플래셔 (charm-flasher/passport)

**FoloToy AI Passport** (ESP32-C3 · 8 MB Flash · PSRAM 없음 · ST7789P3 240×320 세로 TFT · 물리 3버튼 UP/DOWN/OK · ES8311 오디오)
보드용 **MONSTER WORLD 영영 어휘 다마고치 「Wordie Passport」 v3.1.0** 펌웨어와 ESP Web Tools 원클릭 설치 페이지입니다.
원형 보드(Waveshare 466×466)용 `charm-flasher/` 와는 **별도 경로·별도 기기**입니다.

- 라이브: https://ahyoungkim0802-web.github.io/content-studio/charm-flasher/passport/
- 사용: 크롬/엣지 → USB-C 연결 → **[Wordie Passport 설치하기]** → 포트 선택(`USB JTAG/serial debug unit`) → **Erase device 체크** → 완료 후 자동 재부팅
- ESP32-C3는 내장 USB Serial/JTAG를 쓰므로 BOOT 버튼이 필요 없습니다.

## 매니페스트 (`manifest.json`)

| 파트 | 파일 | 오프셋 |
| --- | --- | --- |
| bootloader | `firmware/bootloader.bin` | `0x0` (0) |
| partition table | `firmware/partitions.bin` | `0x8000` (32768) |
| boot_app0 | `firmware/boot_app0.bin` | `0xe000` (57344) |
| app | `firmware/firmware.bin` | `0x10000` (65536) |

- 버전: **3.1.0** · `chipFamily: ESP32-C3` · 이름 `Wordie Passport — 영영 어휘 다마고치 (FoloToy AI Passport)`
- 빌드: arduino-cli 1.6.1 · esp32:esp32 **3.3.13** · `esp32:esp32:esp32c3:FlashSize=8M,PartitionScheme=default_8MB,CDCOnBoot=cdc,FlashMode=dio,FlashFreq=80,UploadSpeed=921600`
- 펌웨어 크기: **923,408 B** (스케치 923,254 B / 앱 파티션 3.1 MB의 27 %) · bootloader 18,944 · partitions 3,072 · boot_app0 8,192
- RAM: 정적 31,508 B (밴드 버퍼 240×20×2 = 9,600 B 포함) → 힙 여유 296,172 B (PSRAM 없음)
- SHA256: `firmware.bin` `baba5b4d137a1e93e76ee8c55147636d71cd9782dfc1d00c23c05981984ffd05` · `bootloader.bin` `bbfb7ed0…` · `partitions.bin` `1d9cca96…` · `boot_app0.bin` `f94c5d78…`
- 8 MB 전체 이미지(단일 파일 다운로드용): `firmware/wordie-passport-8MB-merged.bin` (`41e693f8…`), 오프셋 0x0

## v3.1.0 (원형 보드 Wordie와 동일한 규칙)

- **1,000단어 커리큘럼** 10단계 × 100단어 (초등 기초 → 초등 심화 → 중등 → 고등 → 수능), 중복 0건
- `[DEF]` 영영 정의 · `[CONTEXT]` 문맥 빈칸 · `[SYN]` 유의어 3지선다 — 한 판 10문제, 미마스터 단어 우선
- 첫 시도 **8/10** 통과(통과한 단어만 마스터) · 100단어 중 **80** 마스터 → `CLEAR` + 다음 단계 해금
- 오답은 정답을 안 알려주고 복습 라운드(`R 1/2`)로 — 맞힐 때까지 반복
- 다마고치 4단 진화(EGG/BABY/FLAMY/LEGEND) · 포만감·기분 · 상점(사과 10 · 딸기 케이크 25 · 별 모자 50 · 황금 왕관 100) · 영영↔한글 모드 · NVS `charm3` 저장 · `MW` 시리얼 프로토콜
- Passport 추가: **3버튼 포커스 UI**(UP/DOWN 이동, OK 실행, 노란 2 px 테두리), OK 0.7 s 길게 = 뒤로(퀴즈·클리어 → 단계 목록 / 목록·상점 → 홈), 홈 레벨 배지에서 OK 길게 = 초기화, ES8311 효과음 11종, 30초 유휴 시 백라이트 15 % 디밍(아무 버튼으로 복귀)
- **PSRAM 없음 대응**: 풀 프레임버퍼 대신 240×20 밴드 버퍼(9,600 B) 16회 플러시, 홈 유휴는 몬스터 주변 7밴드만 부분 갱신
- **240×320·r=30 코너**: 1,000단어×3유형 3,000문제 전수 레이아웃 검사 `ERRORS: none` (`tools/validate_layout.py`), 목업 51장

전체 문서·소스·검증 기록: `deliverables/monster-charm-passport/README.md`

## 폴더

- `index.html` — 설치 페이지 (ESP Web Tools 10.5.2 로컬 번들 `esp-web-tools/`)
- `manifest.json` — ESP Web Tools 매니페스트 (ESP32-C3, 4 파트)
- `firmware/` — `bootloader.bin`, `partitions.bin`, `boot_app0.bin`, `firmware.bin`, `wordie-passport-8MB-merged.bin`
- `img/` — 240×320 목업 39장 + `og.png`
- `esp-web-tools/` — esp-web-tools 10.5.2 (`../esp-web-tools` 와 동일 복사본)
