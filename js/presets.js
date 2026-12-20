/* @ahyoung.notes 콘텐츠 스튜디오 — 프리셋·템플릿·캡션 생성 */
(function () {
  'use strict';

  const SHOT_TEACHER = 'assets/img/shot_teacher_shop.png';
  const SHOT_MONSTER = 'assets/img/shot_monster_rewards.png';

  function defaultProducts() {
    return [
      { emoji: '📐', name: '원장 메이커', badge: '무료', tone: 'green', desc: '14년 차 노하우 미션으로 내 학원 성장시키기' },
      { emoji: '👾', name: '몬스터월드', badge: '오픈특가 월 19,000원', tone: 'terra', desc: '14일 무료 체험으로 바로 도입' },
      { emoji: '📝', name: '내신 변형문제 빌더', badge: '39,000원', tone: 'ink', desc: '지문만 붙이면 1분 만에 내신 변형문제 시험지' }
    ];
  }

  function defaultImages() {
    return [
      { src: SHOT_TEACHER, label: '원장 메이커 · 원장 전용 상점' },
      { src: SHOT_MONSTER, label: '몬스터월드 · 학생 보상 상점' }
    ];
  }

  const BASE_TAGS = '#영어원장 #학원운영 #학원시스템 #학원자동화 #원장노트 #영어학원 #원장님 #학원경영 #교육사업 #원장메이커 #몬스터월드 #ahyoungnotes';

  /* ───────────────────────── 템플릿 1 · 1탄 기본 ───────────────────────── */
  const TPL_EP1 = {
    brand: '@ahyoung.notes',
    vol: '01',
    seriesLine: '14년 버틴 원장은 이건 절대 안 해요 · 1탄',
    captionSaveLine: '나중에 학원 점검할 때 꺼내 보시라고 저장해 둬요 📌',
    hashtags: BASE_TAGS,
    cover: {
      tag: '@ahyoung.notes · 14년 차 원장의 운영 노트',
      title: '14년 버틴 영어원장은\n이건 절대 안 해요',
      ep: '(1탄)',
      sub: '혼자 시작해 2개 캠퍼스를 운영하며\n버린 3가지 습관',
      quote: '“좋은 방법보다 중요한 건,\n방법을 선택하는 나의 판단.”',
      ghost: '14',
      keywords: ['숙제 잔소리', '알림장 타이핑', '무료 체험 모집']
    },
    cards: [
      {
        en: 'HABIT 01', ko: '숙제 관리',
        title: '숙제 안 해온 아이에게\n잔소리하고 남기기',
        body: '선생님은 감정 소모하고, 아이는 학원이 싫어집니다. 숙제는 잔소리가 아니라 **보상 구조**로 움직여야 합니다.',
        point: '몬스터 진화 + 기프티콘 보상 상점으로 아이가 먼저 숙제를 해오게 만드세요.'
      },
      {
        en: 'HABIT 02', ko: '행정 자동화',
        title: '밤마다 알림장·상담 문구\n직접 타이핑하기',
        body: '원장이 복붙과 행정에 하루 2시간씩 쓰면 정작 **수업과 모집**에 쓸 에너지가 남지 않습니다.',
        point: '출결·진도·숙제 체크 3번으로 10초 만에 끝나는 자동화 시스템을 돌리세요.'
      },
      {
        en: 'HABIT 03', ko: '모집과 가격',
        title: "'무료 체험·저렴한 가격'으로\n신규 모집하기",
        body: '가격만 보고 들어온 학부모는 조금만 아쉬워도 떠납니다. 원장의 시간과 전문성에는 **처음부터 값**을 매겨야 합니다.',
        point: '레벨테스트부터 유료로 받고, 상담의 격을 세워야 오래 남는 학원이 됩니다.'
      }
    ],
    conclusion: {
      tag: '실제 앱 화면',
      title: '원장이 혼자 다 잘하려 하면\n학원은 거기서 멈춥니다.',
      sub: '14년 차 원장이 직접 만들어 돌리는 학원 OS & 몬스터월드',
      images: defaultImages()
    },
    cta: {
      title: '우리 학원 시스템,\n지금 바로 점검해 보세요',
      products: defaultProducts(),
      button: '프로필 링크(@ahyoung.notes)에서 바로 시작하기',
      url: 'litt.ly/eplenglish'
    }
  };

  /* ───────────────────────── 템플릿 2 · 학원 관리 체크리스트 ───────────────────────── */
  const TPL_CHECKLIST = {
    brand: '@ahyoung.notes',
    vol: '02',
    seriesLine: '매달 5분, 학원 관리 체크리스트',
    captionSaveLine: '매달 초에 꺼내 보시라고 저장해 둬요 📌',
    hashtags: BASE_TAGS,
    cover: {
      tag: '@ahyoung.notes · 원장의 월간 운영 체크리스트',
      title: '학원이 오래가는지\n매달 이 3가지만 봅니다',
      ep: '',
      sub: '원장이 직접 만든\n월간 학원 관리 체크리스트',
      quote: '“작은 확인을 매달 반복하면\n학원은 알아서 안정됩니다.”',
      ghost: '12',
      keywords: ['원생 수', '퇴원율', '현금 흐름']
    },
    cards: [
      {
        en: 'CHECK 01', ko: '원생·출결',
        title: '원생 수만 세고\n출결표는 안 보기',
        body: '원생이 유지돼도 **중간에 결석·지각이 쌓이면** 학부모 신뢰가 먼저 무너집니다. 매주 출결과 진도율을 같은 표로 봐야 합니다.',
        point: '출결·진도·숙제 체크 3번으로 이번 주 이상 신호만 10초 만에 뽑으세요.'
      },
      {
        en: 'CHECK 02', ko: '학부모 응대',
        title: '학부모 문의를\n기억에 맡기기',
        body: '같은 질문에도 답이 매번 달라지면 학원의 기준이 없는 것과 같습니다. 자주 오는 문의일수록 **표준 문구**로 답해야 합니다.',
        point: '자주 묻는 질문 10개를 미리 문장으로 만들어 두면, 밤 11시 문의도 30초에 끝납니다.'
      },
      {
        en: 'CHECK 03', ko: '재무·가격',
        title: '통장 잔고만 보고\n다음 달을 계획하기',
        body: '이번 달 통장에 남은 돈은 결과일 뿐입니다. **고정비와 원생 수 변화**를 먼저 읽어야 다음 달을 예측할 수 있습니다.',
        point: '월초에 고정비·원생 수·퇴원 예정 3가지만 적으면 3개월 뒤가 보입니다.'
      }
    ],
    conclusion: {
      tag: '실제 앱 화면',
      title: '매달 5분 확인이\n원장의 밤을 지켜줍니다.',
      sub: '14년 차 원장이 매달 돌리는 학원 OS & 몬스터월드',
      images: defaultImages()
    },
    cta: {
      title: '우리 학원도\n이번 달부터 점검해 보세요',
      products: defaultProducts(),
      button: '프로필 링크(@ahyoung.notes)에서 바로 시작하기',
      url: 'litt.ly/eplenglish'
    }
  };

  /* ───────────────────────── 템플릿 3 · 학부모 상담 기준 ───────────────────────── */
  const TPL_CONSULT = {
    brand: '@ahyoung.notes',
    vol: '03',
    seriesLine: '학부모 상담, 이 기준 하나로 끝냅니다',
    captionSaveLine: '상담 전에 한 번 더 보고 싶으실 때 저장해 둬요 📌',
    hashtags: BASE_TAGS,
    cover: {
      tag: '@ahyoung.notes · 원장의 학부모 상담 기준',
      title: '학부모 상담,\n이 기준 하나로 끝냅니다',
      ep: '',
      sub: '14년 차 원장이 절대\n양보하지 않는 3가지',
      quote: '“상담은 설득이 아니라,\n우리 학원의 기준을 보여주는 자리입니다.”',
      ghost: '',
      keywords: ['상담 원칙', '레테 기준', '등록 기준']
    },
    cards: [
      {
        en: 'COUNSEL 01', ko: '상담 태도',
        title: '학부모 앞에서\n가격부터 낮추기',
        body: '먼저 가격을 낮추면 학부모는 학원의 기준 대신 가격을 먼저 잡습니다. **가르치는 것**을 먼저 보여주고, 그다음에 조건을 이야기하세요.',
        point: '레벨테스트 결과와 6개월 수업 목표를 종이 한 장으로 설명하세요.'
      },
      {
        en: 'COUNSEL 02', ko: '선발 기준',
        title: '등록하고 싶은 마음에\n기준을 흔드는 상담',
        body: '이번 달이 아쉬워 모든 아이를 받으면, 다음 달 반에서 **수준 차이**가 먼저 보입니다. 받지 않는 기준을 말할 수 있어야 합니다.',
        point: '우리 아이와 맞지 않는다는 말을 정중하게 건네는 것이 가장 좋은 상담입니다.'
      },
      {
        en: 'COUNSEL 03', ko: '기록·후속',
        title: '상담하고 나서\n기록을 남기지 않기',
        body: '같은 상담을 두 번 하게 되면 학부모는 원장이 아이를 **기억하지 못한다**고 느낍니다. 상담 뒤 3줄만 남기세요.',
        point: '상담일지 3줄 — 학년, 목표, 다음 약속. 그것만 남기면 됩니다.'
      }
    ],
    conclusion: {
      tag: '실제 앱 화면',
      title: '기준을 지키는 상담이\n오래 남는 학부모를 만듭니다.',
      sub: '상담 기록부터 등록까지, 학원 OS & 몬스터월드와 함께 정리해 보세요',
      images: defaultImages()
    },
    cta: {
      title: '다음 상담 준비,\n이 도구로 함께 정리해 보세요',
      products: defaultProducts(),
      button: '프로필 링크(@ahyoung.notes)에서 바로 시작하기',
      url: 'litt.ly/eplenglish'
    }
  };

  /* ───────────────────────── 템플릿 4 · 새 글 비우기 ───────────────────────── */
  const TPL_BLANK = {
    brand: '@ahyoung.notes',
    vol: '01',
    seriesLine: '새 카드뉴스',
    captionSaveLine: '필요할 때 다시 보시라고 저장해 둬요 📌',
    hashtags: BASE_TAGS,
    cover: {
      tag: '@ahyoung.notes · 원장의 운영 노트',
      title: '새 카드뉴스 제목',
      ep: '',
      sub: '서브 카피를 적어보세요',
      quote: '',
      ghost: '',
      keywords: ['키워드 01', '키워드 02', '키워드 03']
    },
    cards: [
      { en: 'HABIT 01', ko: '카테고리', title: '첫 번째 제목을 적어보세요', body: '본문을 적어보세요. **강조할 문장**은 별표 두 개로 감쌉니다.', point: '핵심 문구를 적어보세요.' },
      { en: 'HABIT 02', ko: '카테고리', title: '두 번째 제목을 적어보세요', body: '본문을 적어보세요. **강조할 문장**은 별표 두 개로 감쌉니다.', point: '핵심 문구를 적어보세요.' },
      { en: 'HABIT 03', ko: '카테고리', title: '세 번째 제목을 적어보세요', body: '본문을 적어보세요. **강조할 문장**은 별표 두 개로 감쌉니다.', point: '핵심 문구를 적어보세요.' }
    ],
    conclusion: {
      tag: '',
      title: '결론 제목을 적어보세요',
      sub: '서브 문구를 적어보세요',
      images: []
    },
    cta: {
      title: '여기에 CTA 제목을 적어보세요',
      products: defaultProducts(),
      button: '프로필 링크(@ahyoung.notes)에서 바로 시작하기',
      url: 'litt.ly/eplenglish'
    }
  };

  const TEMPLATES = [
    { id: 'ep1', label: '1탄 · 절대 안 하는 3가지', hint: '기본', data: TPL_EP1 },
    { id: 'checklist', label: '학원 관리 체크리스트', hint: '', data: TPL_CHECKLIST },
    { id: 'consult', label: '학부모 상담 기준', hint: '', data: TPL_CONSULT },
    { id: 'blank', label: '새 글 비우기', hint: '', data: TPL_BLANK }
  ];

  /* ───────────────────────── 릴스 프리셋 ───────────────────────── */
  const REEL_PRESETS = [
    {
      id: 'trend', label: '1안 · 학원 트렌드형',
      title: '2027년 살아남는 영어학원 기준 6가지',
      items: [
        '30평대 이하 소형·고수익 구조',
        '원장 혼자 수업해도 적자 안 나는 고정비',
        '당장 원생 수보다 퇴원율 낮추는 관리',
        '전단지 X, 동네 키워드·릴스 유입',
        '알림장·숙제·보상 시스템 자동화',
        "원장 1인이 아닌 '브랜드'로 남는 학원"
      ]
    },
    {
      id: 'principle', label: '2안 · 14년 차 원칙형',
      title: '14년 차 영어원장이 절대 안 하는 6가지',
      items: [
        '테스트비 무료로 퍼주기',
        '학부모한테 구걸하듯 상담하기',
        '숙제 안 해온 애한테 감정 소모하기',
        '종이 달란트 수기로 일일이 챙기기',
        '원장 혼자 밤새 변형문제 만들기',
        '시스템 없이 감으로 학원 돌리기'
      ]
    }
  ];

  const REEL_BG_PRESETS = [
    { id: 'green', label: '딥 그린' },
    { id: 'charcoal', label: '차콜' },
    { id: 'warm', label: '웜 브라운' }
  ];

  /* 핀터 감성 무드 사진 배경 3종 (내장 · 천천히 줌인) */
  const REEL_BG_PHOTOS = [
    { id: 'study-lamp', label: '서재 스탠드', src: 'assets/bg/bg-study-lamp.jpg' },
    { id: 'cafe-morning', label: '모던 카페', src: 'assets/bg/bg-cafe-morning.jpg' },
    { id: 'library-mood', label: '클래식 서재', src: 'assets/bg/bg-library-mood.jpg' }
  ];

  const REEL_DEFAULT = {
    style: 'mood',
    bgKind: 'photo',
    bgPhoto: 'study-lamp',
    bgPreset: 'green',
    bgImage: null,
    bgImageName: '',
    bgVideoName: '',
    title: REEL_PRESETS[0].title,
    items: REEL_PRESETS[0].items.slice(),
    duration: 8,
    reveal: 'seq',
    watermark: '@ahyoung.notes'
  };

  /* ───────────────────────── 캡션 자동 생성 ───────────────────────── */
  function cleanLines(s) {
    return String(s == null ? '' : s).replace(/\*\*/g, '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function buildCaption(d) {
    const L = [];
    const cover = d.cover || {};
    const title = cleanLines(cover.title).join(' ');
    const ep = (cover.ep || '').trim();
    L.push((title + (ep ? ' ' + ep : '')).trim());
    const sub = cleanLines(cover.sub);
    if (sub.length) { L.push(''); L.push.apply(L, sub); }

    (d.cards || []).forEach(function (c, i) {
      const ct = cleanLines(c.title).join(' ');
      const cb = cleanLines(c.body);
      const cp = cleanLines(c.point).join(' ');
      L.push('');
      L.push(String(i + 1).padStart(2, '0') + '. ' + ct);
      if (cb.length) L.push(cb.join(' '));
      if (cp) L.push('→ ' + cp);
    });

    const concl = d.conclusion || {};
    const cnt = cleanLines(concl.title).join(' ');
    const cns = cleanLines(concl.sub).join(' ');
    if (cnt) { L.push(''); L.push(cnt); if (cns) L.push(cns); }

    if (d.captionSaveLine && d.captionSaveLine.trim()) { L.push(''); L.push(d.captionSaveLine.trim()); }

    const prods = ((d.cta && d.cta.products) || []).filter(function (p) { return p && (p.name || p.badge); });
    if (prods.length) {
      L.push('');
      prods.forEach(function (p) {
        const badge = p.badge ? ' (' + p.badge + ')' : '';
        L.push('▸ ' + (p.name || '') + badge + (p.desc ? ' — ' + p.desc : ''));
      });
    }

    const url = ((d.cta && d.cta.url) || '').trim();
    const handle = (d.brand || '').trim() || '@ahyoung.notes';
    L.push('');
    L.push('프로필 링크(' + handle + ')에서 바로 시작할 수 있어요.');
    if (url) L.push('🔗 ' + url);

    if (d.hashtags && d.hashtags.trim()) { L.push(''); L.push(d.hashtags.trim()); }

    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  window.StudioPresets = {
    TEMPLATES: TEMPLATES,
    REEL_PRESETS: REEL_PRESETS,
    REEL_BG_PRESETS: REEL_BG_PRESETS,
    REEL_BG_PHOTOS: REEL_BG_PHOTOS,
    REEL_DEFAULT: REEL_DEFAULT,
    buildCaption: buildCaption,
    defaultProducts: defaultProducts,
    defaultImages: defaultImages
  };
})();
