# @ahyoung.notes 콘텐츠 스튜디오 (카드뉴스 · 무드 릴스 빌더)

아영 님(@ahyoung.notes)이 인스타그램 카드뉴스 6장과 무드 릴스 영상을 **열자마자 1분 안에** 반복 생성·다운로드할 수 있는 정적 웹 빌더입니다. 백엔드 없이 HTML/CSS/JS만으로 동작하며 GitHub Pages(`ahyoungkim0802-web`)에 폴더째 올리면 바로 배포됩니다.

- 위치: `deliverables/ahyoung-content-studio/`
- 진입점: `index.html`
- 외부 의존성: 없음 (폰트·기본 이미지는 로컬 동봉, 인터넷 연결 불필요)

---

## v2 업데이트 — 🎬 드림팀 작업실 관제 대시보드 (2026-12-22)

첫 화면(기본 탭)이 **입력 폼 없는 1화면 관제 대시보드**로 바뀌었습니다. 「🎬 AI 4인방 드림팀 작업실 세팅 가이드」의 흐름을 @ahyoung.notes 버전으로 옮긴 구조입니다. (기존 `카드뉴스 6` · `무드 릴스` 탭과 기능은 그대로 유지)

- **상단 관제**: 전체 진행률(%) 게이지 + 단계 레일 `발주 → 릴레이 → AUTO G1 → AUTO G2 → 완료` + 상태(RUNNING/DONE/IDLE)
- **2×2 인형 4명**: 도츠(GPT·Dots, 트렌드·리서치) / 클로드(Claude, 대본·화면·9:16 썸네일) / 뮤즈(Muse, 자막·편집) / 피클(Pickle 지휘관, G1·G2 최종 검수·드라이브 납품) — 둥실둥실 CSS 애니메이션, 상태·상세·개별 진행률
- **원스톱 납품 세트 4종**: ① 완성 릴스 영상(웹 미리보기 mp4, 원본은 드라이브) ② 9:16 썸네일(1080×1920 PNG) ③ 공유용 가이드 요약(`guide.html`) ④ 인스타 캡션 · 스레드 본문 초안(원클릭 복사)
- **최근 납품 이력**: `xmas-gift-v1` · `weekend-vlog-v5` · `auto-20261221`(카드뉴스) · `naesin-builder-tutorial-reel` · `mood-reels-2027-trend-v2` — 누르면 위 납품 세트 뷰가 그 세트로 바뀝니다
- **실시간 폴링**: `data/dashboard.json` 을 읽어 `job.status === 'RUNNING'` 이면 **3초마다** 다시 불러와 새로고침 없이 갱신(완료 상태면 15초마다). 「지금 다시 불러오기」 버튼도 있음
- **구글 드라이브 연동**: `00_orders`(발주서함) · `02_ready_to_post`(납품함) 폴더를 만들고 세트별 하위 폴더에 영상·썸네일·캡션·가이드를 올려 두었습니다 (대시보드의 드라이브 카드·「드라이브에서 열기 ↗」로 연결)
  - `00_orders`: https://drive.google.com/drive/folders/1sStb_F2Uo4JLTNnavJqD-QpVZI5GYu0X
  - `02_ready_to_post`: https://drive.google.com/drive/folders/1r9KzpjChIVqYFnlZzilP0gANINhxn3JD
- **작업 상태 바꾸기**: `data/dashboard.json` 의 `job.status` · `progress` · `stage_index` · `roles[].progress` 를 고치고 `deploy/content-studio` 에 반영해 push 하면 열려 있는 대시보드가 자동으로 따라옵니다 (`work/content-studio-v2/make_dashboard.py` 로 생성).
- **가이드 페이지**: `guide.html` — 작업 흐름·4인방·드라이브 폴더·세트별 제작 가이드 요약·원문(노션) 링크

### v2 파일 추가
- `js/dashboard.js` — 관제 대시보드 렌더 · 3초 폴링 · 복사 · 이력 전환
- `data/dashboard.json` — 현재 작업·4인방·납품 세트 5종·드라이브 링크 데이터
- `guide.html` — 드림팀 작업실 사용 가이드
- `exports/previews/*.mp4` — 웹 미리보기용 540×960 (원본 1080×1920은 `exports/` 및 드라이브)
- `exports/thumbs/*.png` — 9:16 썸네일 1080×1920 PNG
- `_test/verify_v2.py` — v2 대시보드 검증(폴링·복사·이력·가이드·모바일)

---

## 바로 쓰기

1. 폴더에서 로컬 서버를 띄워 엽니다 (폰트 로드 때문에 `file://` 대신 http 권장).
   ```bash
   cd deliverables/ahyoung-content-studio
   python3 -m http.server 8000
   # 브라우저에서 http://localhost:8000/index.html
   ```
2. 열면 **1탄: 14년 버틴 영어원장은 이건 절대 안 해요** 프리셋이 6장 미리보기로 바로 떠 있습니다.
   - 오른쪽(모바일은 아래)에서 문구를 고치면 미리보기에 즉시 반영됩니다.
   - `6장 PNG 한 번에 저장` → 6장 PNG를 ZIP 하나로 다운로드
   - `이 장 PNG 저장` → 현재 장을 1080×1350 PNG로 다운로드
   - `캡션 복사` → 카드 내용으로 자동 생성된 인스타 캡션을 클립보드로 복사
3. 상단에서 `무드 릴스` 로 전환하면 1080×1920 세로 릴스 빌더가 나옵니다.
   - `릴스 영상 생성` → 브라우저에서 실제 MP4(H.264, 1080×1920, 30fps)로 녹화 → `<video>` 미리보기 → `영상 다운로드`
4. 편집 내용은 이 브라우저의 `localStorage`에 자동 저장됩니다. 우측 상단(모바일은 편집 패널 하단) `처음 상태로` 로 초기화할 수 있습니다.

## 모드 A · 에디토리얼 카드뉴스 빌더 (1080×1350, 6장)

`deliverables/instagram-cards-14yr-ep1/_src/index.html` 의 핀터 에디토리얼 디자인(오프화이트 `#F7F5F0` · 딥 차콜 `#18181B` · 딥그린 `#2E4A3B` · 테라코타 `#BE5236`, Pretendard + Fraunces + NanumMyeongjo + Inter)을 **Canvas 2D 엔진**으로 그대로 옮겨 미리보기와 PNG 저장 결과가 100% 동일합니다.

- **6장 구성**: 표지 → 01 → 02 → 03 → 결론(다크) → CTA
- **편집 탭**: 표지 / 01 / 02 / 03 / 결론 / CTA / 캡션
  - 표지: 시리즈 태그, 제목(회차 표시·고스트 숫자), 서브 카피, 인용구, 하단 인덱스 키워드 3개 + 공통 표기(브랜드·VOL·하단 문구)
  - 01·02·03: 영문 라벨(HABIT 01 등), 카테고리, 제목, 본문(`**굵게**` 지원), 포인트 박스 문구
  - 결론: 우상단 태그, 제목, 서브 문구, **첨부 이미지 최대 2장 업로드**(브라우저에서 리사이즈·압축 후 로컬 처리, 제거 가능)
  - CTA: 제목, **상품 카드 2~3개**(아이콘·이름·배지 문구·배지 색·설명, 추가/빼기), 하단 버튼 문구, 하단 링크
  - 캡션: 카드 내용으로 자동 생성되는 인스타 캡션 편집·복사, `지금 내용으로 자동 생성`
- **긴 문구 자동 맞춤**: 제목·본문·포인트·CTA 카드가 길어지면 글자 크기와 줄 수를 자동으로 줄여 레이아웃이 깨지지 않습니다.
- **템플릿 4종 원클릭 전환** (기본값: 1탄)
  1. `1탄 · 절대 안 하는 3가지` — 14년 버틴 영어원장은 이건 절대 안 해요 (기본 내장)
  2. `학원 관리 체크리스트` — 학원이 오래가는지 매달 이 3가지만 봅니다
  3. `학부모 상담 기준` — 학부모 상담, 이 기준 하나로 끝냅니다
  4. `새 글 비우기` — 빈 템플릿에서 새로 쓰기
- **기본 CTA 상품 3종**: 원장 메이커(무료) · 몬스터월드(오픈특가 월 19,000원) · 내신 변형문제 빌더(39,000원)
- **내보내기**: `이 장 PNG 저장`(1080×1350 PNG) / `6장 PNG 한 번에 저장`(무압축 ZIP, 외부 라이브러리 없이 자체 구현) / `캡션 복사`

## 모드 B · 무드 릴스 빌더 (1080×1920)

### 스타일 1 · 무드 리스트 (mkt_root 레퍼런스)
- 어두운 무드 배경 위에 **상단 흰 박스 제목** + **1~6번 번호 리스트**가 차례대로 또는 한 번에 뜨는 6·8·10초 릴스
- 배경: **핀터 무드 사진 3종**(서재 스탠드 · 모던 카페 · 클래식 서재, 내장 1080×1920 사진·천천히 줌인 — 기본값은 `서재 스탠드`) / **단색 그라데이션 3종**(딥 그린 / 차콜 / 웜 브라운, Canvas 그라데이션·빛줄기·비네트·그레인) / **내 사진**(천천히 줌인) / **내 영상**(cover 재생·루프)
- 문구 프리셋 2종: `1안 · 학원 트렌드형`(2027년 살아남는 영어학원 기준 6가지) / `2안 · 14년 차 원칙형`(14년 차 영어원장이 절대 안 하는 6가지) — 문구는 자유 편집 가능
- 리스트 등장 방식: 순차 등장 / 한 번에 · 하단 워터마크(선택)

### 스타일 2 · 카드 슬라이드쇼
- 카드뉴스 모드에서 만든 6장이 어두운 배경 위에 둥근 카드로 떠서 부드럽게 넘어가는 슬라이드쇼 릴스
- 배경(내장 3종 / 사진 / 영상)을 그대로 깔고 위에 어두운 레이어를 얹어 카드가 돋보이게 처리
- 상단 브랜드 핸들, 하단 6개 진행 점·워터마크

### 영상 생성 · 다운로드
- `HTMLCanvasElement.captureStream(30)` + `MediaRecorder` 로 실시간 녹화 (10 Mbps)
- 브라우저가 지원하는 형식을 자동 선택: **MP4(H.264)** 우선, 미지원 시 **WebM** 으로 저장하고 안내 문구 표시
  - 테스트한 Chromium에서는 `video/mp4;codecs=avc1.42E01E` 지원 → H.264 1080×1920 30fps MP4 생성 확인
  - iOS Safari 등에서는 브라우저 지원 여부에 따라 MP4 저장, 미지원 환경에서는 안내와 함께 **프레임 이미지 ZIP(12장 JPG, 1080×1920)** 대체 저장 제공
- 생성 후 결과 카드에서 `<video>` 재생 미리보기 + `영상 다운로드`(`ahyoungnotes_reel_<길이>s.mp4|webm`)
- 녹화 중에는 미리보기 좌상단 `REC` 배지와 진행률이 표시됩니다.

## 프라이버시 · 저장
- 업로드한 이미지·영상과 만든 결과물은 **브라우저 안에서만** 처리되며 서버로 보내지 않습니다 (백엔드 없음).
- 카드뉴스 문구·이미지, 캡션, 릴스 설정은 `localStorage`(`ahyoung-content-studio-v1`)에 자동 저장됩니다.
  - 업로드 이미지는 최대 1000~1440px JPEG로 압축해 저장합니다.
  - **배경 영상**은 용량이 커서 저장되지 않으므로 새로고침 시 다시 선택해야 합니다 (화면에 안내 표시).
- 공개 기본 프리셋에는 학원 실명·지역명·타사 서비스명을 넣지 않았습니다.

## 파일 구조
```
ahyoung-content-studio/
├─ index.html            # SPA 진입점 (헤더 · 카드 모드 · 릴스 모드)
├─ css/studio.css        # 에디토리얼 UI 스타일 (모바일·데스크톱 반응형)
├─ js/presets.js         # 템플릿 4종 · 릴스 프리셋 · 캡션 자동 생성
├─ js/renderer.js        # 카드뉴스 Canvas 렌더러 (1080×1350, 리치 텍스트 줄바꿈·자동 맞춤)
├─ js/reels.js           # 릴스 Canvas 렌더러 + MediaRecorder 녹화 (1080×1920)
├─ js/app.js             # 상태 관리 · 편집 폼 · localStorage · ZIP · PNG · 캡션 복사
├─ assets/fonts/         # Pretendard 5종 · Fraunces · NanumMyeongjo 2종 · Inter 2종
├─ assets/img/           # 결론 장 기본 실제 앱 화면 2장 (에피1에서 승계)
├─ assets/bg/            # 핀터 무드 사진 배경 3종 (bg-study-lamp / bg-cafe-morning / bg-library-mood, 1080×1920)
└─ _test/
   ├─ verify.py          # Playwright 전 기능 검증 스크립트
   ├─ verify_report.json # 최종 검증 결과 (폰트·가로스크롤·콘솔·ffprobe)
   └─ screenshots/       # mobile-cards.png · mobile-reels.png · desktop-studio.png (+ desktop-reels.png)
```

## 검증 결과 (2026-12-20, Playwright Chromium)

실행:
```bash
cd deliverables/ahyoung-content-studio
LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu \
PLAYWRIGHT_BROWSERS_PATH=/workspace/browsers \
python3 _test/verify.py
```

- **모바일 390×844 (DSF 2)** — 전 항목 통과
  - 폰트 10종 스타일 로드 확인, 콘솔 에러 0건 · 경고 0건
  - 카드 모드 / 릴스 모드 가로 스크롤 0 (`scrollWidth 390 = innerWidth 390`)
  - 기본 프리셋 내장 · 템플릿 전환 · 텍스트 수정 즉시 미리보기 반영 · 카드 01 편집 반영
  - `localStorage` 자동 저장(리로드 후 데이터·캡션·활성 탭 유지)
  - 캡션 자동 생성(816자) · 클립보드 복사 일치 · 직접 수정 dirty 처리 · 재자동 생성
  - PNG 1장 다운로드: `1080×1350` · 126KB · 수정 텍스트 반영 확인
  - 6장 ZIP 다운로드: 6개 PNG 모두 `1080×1350`, zip 무결성 통과
  - 릴스 제목/리스트 입력 → 미리보기 반영 · 프리셋 전환 · 6초 선택
  - 릴스 MP4 생성: `<video>` 미리보기 `1080×1920` · `duration 6.13s` · 다운로드 파일 ffprobe `h264 1080×1920 6.13s` 513KB
  - 카드 슬라이드쇼 스타일 미리보기 전환 확인
- **데스크톱 1280×800** — 전 항목 통과 + 추가 검증
  - 위 모바일 항목 전체 동일 통과 (MP4 6.15s · 623KB)
  - 슬라이드쇼 릴스 영상 생성 `h264 1080×1920 6.08s` MP4
  - 프레임 이미지 ZIP 대체 저장: 12장 JPG 모두 `1080×1920`
  - 배경 사진 업로드 → 미리보기 반영 → 내장 배경 복귀
  - 결론 이미지 업로드(2장 유지) · 이미지 빼기(1장) · 기본 템플릿 복원
- 검증 스크린샷을 직접 열어 레이아웃·여백·가독성 육안 확인 완료
  - `_test/screenshots/mobile-cards.png`
  - `_test/screenshots/mobile-reels.png`
  - `_test/screenshots/desktop-studio.png`
  - `_test/screenshots/desktop-reels.png`

## GitHub Pages 배포 메모 (추후)
- 이 폴더를 `ahyoungkim0802-web` 저장소의 하위 폴더(예: `content-studio/`) 또는 `docs/`에 그대로 올리고 Pages를 활성화하면 됩니다. 상대 경로만 사용하므로 별도 빌드·설정이 필요 없습니다.
- HTTPS 환경에서만 `navigator.clipboard` 직접 복사가 동작하며, 아니면 `execCommand` 폴백이 사용됩니다.
