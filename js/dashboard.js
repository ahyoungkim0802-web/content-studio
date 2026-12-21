/* @ahyoung.notes 콘텐츠 스튜디오 — 드림팀 작업실 관제 대시보드
   data/dashboard.json 을 읽어 한 화면 관제(진행률·4인방·납품 세트·이력·드라이브)를 그린다.
   job.status === 'RUNNING' 이면 3초마다 다시 불러와 새로고침 없이 갱신한다. */
(function () {
  'use strict';

  const DATA_URL = 'data/dashboard.json';
  const GUIDE_URL_DEFAULT = 'https://flash-whale-c71.notion.site/AI-4-feat-43cda3d320df811f9ecedfc2e3a398e0';

  let data = null;
  let selectedId = null;
  let deliverySig = '';
  let historySig = '';
  let pollTimer = null;
  let pollMs = 3000;
  let fetching = false;
  let capTab = 'instagram';
  let started = false;

  const $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function fmtDateTime(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    function p(n) { return String(n).padStart(2, '0'); }
    return (d.getMonth() + 1) + '.' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function fmtClock() {
    const d = new Date();
    function p(n) { return String(n).padStart(2, '0'); }
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  /* ─────────── 4인방 캐릭터 (심플 모던 SVG) ─────────── */
  function dollArt(id) {
    if (id === 'dots') {
      return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
        '<circle cx="24" cy="22" r="5" fill="#BE5236"/>' +
        '<circle cx="42" cy="12" r="3.4" fill="#2E4A3B"/>' +
        '<circle cx="100" cy="26" r="4" fill="#D9B24A"/>' +
        '<rect x="22" y="32" width="76" height="66" rx="27" fill="#DCE9DB" stroke="#18181B" stroke-width="3.5"/>' +
        '<path d="M60 32 V20" stroke="#18181B" stroke-width="3.5" stroke-linecap="round"/>' +
        '<circle cx="60" cy="17" r="4.6" fill="#2E4A3B"/>' +
        '<circle cx="45" cy="62" r="5" fill="#18181B"/><circle cx="75" cy="62" r="5" fill="#18181B"/>' +
        '<path d="M52 78 q8 7 16 0" fill="none" stroke="#18181B" stroke-width="3.5" stroke-linecap="round"/>' +
        '</svg>';
    }
    if (id === 'claude') {
      return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
        '<path d="M98 10 l4.2 9.3 9.3 4.2 -9.3 4.2 -4.2 9.3 -4.2 -9.3 -9.3 -4.2 9.3 -4.2z" fill="#BE5236"/>' +
        '<rect x="20" y="34" width="80" height="64" rx="28" fill="#F3D3C4" stroke="#18181B" stroke-width="3.5"/>' +
        '<path d="M38 60 q8 -9 16 0" fill="none" stroke="#18181B" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M66 60 q8 -9 16 0" fill="none" stroke="#18181B" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M52 77 q8 7 16 0" fill="none" stroke="#18181B" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M30 46 q10 -6 20 -2" fill="none" stroke="#18181B" stroke-width="3" stroke-linecap="round" opacity=".35"/>' +
        '</svg>';
    }
    if (id === 'muse') {
      return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
        '<path d="M28 64 a32 32 0 0 1 64 0" fill="none" stroke="#18181B" stroke-width="4.5" stroke-linecap="round"/>' +
        '<circle cx="60" cy="68" r="30" fill="#F4E3B8" stroke="#18181B" stroke-width="3.5"/>' +
        '<rect x="16" y="56" width="17" height="30" rx="8.5" fill="#E7C97F" stroke="#18181B" stroke-width="3.5"/>' +
        '<rect x="87" y="56" width="17" height="30" rx="8.5" fill="#E7C97F" stroke="#18181B" stroke-width="3.5"/>' +
        '<circle cx="49" cy="66" r="4.6" fill="#18181B"/><circle cx="71" cy="66" r="4.6" fill="#18181B"/>' +
        '<path d="M52 80 q8 6 16 0" fill="none" stroke="#18181B" stroke-width="3.5" stroke-linecap="round"/>' +
        '<circle cx="104" cy="24" r="5" fill="#BE5236"/><path d="M107 24 V8" stroke="#BE5236" stroke-width="3.4" stroke-linecap="round"/>' +
        '</svg>';
    }
    /* pickle — 지휘관 */
    return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<path d="M97 22 V82" stroke="#18181B" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M97 24 l17 5.5 -17 8z" fill="#BE5236"/>' +
      '<path d="M60 30 q-6 -11 4 -19 q6 9 -4 19z" fill="#2E4A3B"/>' +
      '<rect x="31" y="28" width="54" height="78" rx="27" fill="#C9DDB4" stroke="#18181B" stroke-width="3.5"/>' +
      '<circle cx="43" cy="48" r="2.8" fill="#9FBC83"/><circle cx="74" cy="44" r="2.6" fill="#9FBC83"/>' +
      '<circle cx="76" cy="68" r="2.8" fill="#9FBC83"/><circle cx="41" cy="72" r="2.6" fill="#9FBC83"/>' +
      '<circle cx="48" cy="64" r="4.6" fill="#18181B"/><circle cx="68" cy="64" r="4.6" fill="#18181B"/>' +
      '<path d="M51 78 q7 6 14 0" fill="none" stroke="#18181B" stroke-width="3.5" stroke-linecap="round"/>' +
      '</svg>';
  }

  /* ─────────── 관제 헤드 ─────────── */
  function renderConsole(d) {
    const job = d.job || {};
    const status = String(job.status || 'DONE').toUpperCase();
    const root = $('studioLayout');
    if (root) root.dataset.status = status;

    const pill = $('jobStatusPill');
    const txt = $('jobStatusText');
    if (txt) txt.textContent = status === 'RUNNING' ? '작업 중 · RUNNING' : status === 'DONE' ? '납품 완료 · DONE' : '대기 · IDLE';
    if (pill) pill.dataset.status = status;

    if ($('jobTitle')) $('jobTitle').textContent = job.title || '드림팀 작업실';
    if ($('jobBrief')) $('jobBrief').textContent = job.brief || '';
    if ($('jobProgress')) $('jobProgress').textContent = String(Math.max(0, Math.min(100, Number(job.progress) || 0)));
    const ring = $('gaugeRing');
    if (ring) ring.style.setProperty('--p', String(Math.max(0, Math.min(100, Number(job.progress) || 0))));
    const gauge = $('consoleGauge');
    if (gauge) gauge.setAttribute('aria-label', '전체 진행률 ' + (Number(job.progress) || 0) + '%');

    // 단계 레일
    const rail = $('stageRail');
    if (rail) {
      const stages = job.stages || ['발주', '릴레이', 'AUTO G1', 'AUTO G2', '완료'];
      let idx = Number(job.stage_index);
      if (!isNaN(idx)) idx = Math.max(0, Math.min(stages.length - 1, idx));
      else idx = 0;
      if (status === 'DONE') idx = stages.length - 1;
      rail.innerHTML = stages.map(function (name, i) {
        let cls = 'stage-step';
        if (i < idx) cls += ' is-done';
        else if (i === idx) cls += (status === 'DONE' ? ' is-current is-final' : ' is-current');
        const mark = i < idx ? '✓' : String(i + 1);
        return '<li class="' + cls + '"><span class="step-dot" aria-hidden="true">' + mark + '</span>' +
          '<span class="step-name">' + esc(name) + '</span></li>';
      }).join('<span class="stage-arrow" aria-hidden="true">→</span>');
    }

    const updated = $('jobUpdated');
    if (updated) {
      updated.textContent = '데이터 ' + (fmtDateTime(d.updated_at) || job.updated_label || '—') + ' · 확인 ' + fmtClock();
    }
    const badge = $('pollBadge');
    if (badge) {
      badge.textContent = status === 'RUNNING'
        ? Math.round(pollMs / 1000) + '초마다 자동 갱신 중'
        : Math.round(pollMs / 1000) + '초마다 자동 확인';
    }
  }

  /* ─────────── 2×2 인형 4명 ─────────── */
  function renderTeam(d) {
    const grid = $('teamGrid');
    if (!grid) return;
    const roles = (d.job && d.job.roles) || [];
    const LABEL = { working: '작업 중', done: '완료', idle: '대기', queued: '대기' };
    grid.innerHTML = roles.map(function (r) {
      const st = (r.status === 'working' || r.status === 'done') ? r.status : 'idle';
      const pct = Math.max(0, Math.min(100, Number(r.progress) || 0));
      return '<article class="doll-card" data-status="' + st + '" data-role="' + esc(r.id) + '">' +
        '<div class="doll-art">' + dollArt(r.id) + '</div>' +
        '<div class="doll-info">' +
          '<div class="doll-topline"><span class="doll-step">' + esc(r.step) + '</span>' +
            '<span class="doll-status"><i aria-hidden="true"></i>' + (LABEL[st] || '대기') + '</span>' +
            '<span class="doll-engine">' + esc(r.engine || '') + '</span></div>' +
          '<h3 class="doll-name">' + esc(r.name) + ' <span class="doll-role">' + esc(r.role) + '</span></h3>' +
          '<p class="doll-detail">' + esc(r.detail || '') + '</p>' +
          '<div class="doll-bar-row"><div class="doll-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(r.name) + ' 진행률">' +
              '<span style="width:' + pct + '%"></span></div>' +
            '<span class="doll-pct">' + pct + '%</span></div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  /* ─────────── 납품 세트 ─────────── */
  function currentSet(d) {
    const sets = d.sets || [];
    if (!sets.length) return null;
    let s = sets.filter(function (x) { return x.id === selectedId; })[0];
    if (!s) {
      s = sets.filter(function (x) { return x.id === d.featured; })[0] || sets[0];
      selectedId = s.id;
    }
    return s;
  }

  function cardHead(no, name) {
    return '<div class="d-card-head"><span class="d-no">' + no + '</span><h3 class="d-name">' + esc(name) + '</h3></div>';
  }

  function renderDelivery(d, force) {
    const grid = $('deliveryGrid');
    if (!grid) return;
    const s = currentSet(d);
    if (!s) { grid.innerHTML = ''; return; }

    const sig = s.id + '|' + JSON.stringify(s) + '|' + capTab + '|' + (d.guide_url || '');
    if (!force && sig === deliverySig) return;
    deliverySig = sig;

    const sub = $('deliverySub');
    if (sub) sub.textContent = s.title + ' · ' + s.date + ' · ' + s.type_label;
    const dl = $('deliveryDriveLink');
    if (dl) {
      const href = s.drive_url || (d.drive && d.drive.ready && d.drive.ready.url) || '#';
      dl.href = href;
      dl.textContent = s.drive_url ? '드라이브에서 열기 ↗' : '02_ready_to_post 열기 ↗';
    }

    let html = '';

    /* ① 완성 영상(또는 카드뉴스) */
    if (s.type === 'cards' && Array.isArray(s.slides) && s.slides.length) {
      html += '<article class="d-card d-video">' + cardHead('01', '카드뉴스 ' + s.slides.length + '장') +
        '<div class="d-media d-media-slides"><img src="' + esc(s.slides[0]) + '" alt="' + esc(s.title) + ' 표지" loading="lazy"></div>' +
        '<div class="d-slide-strip">' + s.slides.map(function (src, i) {
          return '<a href="' + esc(src) + '" target="_blank" rel="noopener" title="' + (i + 1) + '장 열기"><img src="' + esc(src) + '" alt="" loading="lazy"></a>';
        }).join('') + '</div>' +
        '<p class="d-meta">1080×1350 PNG 6장</p>' +
        '<a class="d-link" href="' + esc(s.slides[0]) + '" target="_blank" rel="noopener">1장 크게 열기 ↗</a>' +
        '</article>';
    } else if (s.video) {
      const origHref = s.drive_url || (d.drive && d.drive.ready && d.drive.ready.url) || s.video.src;
      html += '<article class="d-card d-video">' + cardHead('01', '완성 릴스 영상') +
        '<div class="d-media"><video controls playsinline preload="metadata" poster="' + esc(s.video.poster || (s.thumb && s.thumb.src) || '') + '" src="' + esc(s.video.src) + '"></video></div>' +
        '<p class="d-meta">' + esc(s.video.duration || '') + ' · ' + esc(s.video.spec || '') + '</p>' +
        '<a class="d-link" href="' + esc(origHref) + '" target="_blank" rel="noopener">원본 MP4 드라이브에서 열기 ↗</a>' +
        '</article>';
    }

    /* ② 9:16 썸네일 */
    if (s.thumb) {
      const ratio = String(s.thumb.label || '').indexOf('1920') > -1 ? '9 / 16' : '4 / 5';
      html += '<article class="d-card d-thumb">' + cardHead('02', '9:16 릴스 썸네일') +
        '<div class="d-media d-media-thumb" style="aspect-ratio:' + ratio + '"><img src="' + esc(s.thumb.src) + '" alt="' + esc(s.title) + ' 썸네일" loading="lazy"></div>' +
        '<p class="d-meta">' + esc(s.thumb.label || '') + ' · ' + (ratio === '9 / 16' ? '세로 9:16' : '4:5') + '</p>' +
        '<a class="d-link" href="' + esc(s.thumb.src) + '" target="_blank" rel="noopener">썸네일 원본 열기 ↗</a>' +
        '</article>';
    }

    /* ③ 가이드 요약 */
    const g = s.guide || {};
    const notion = d.guide_url || GUIDE_URL_DEFAULT;
    html += '<article class="d-card d-guide">' + cardHead('03', '공유용 가이드 요약') +
      '<p class="d-summary">' + esc(g.summary || '') + '</p>' +
      (Array.isArray(g.points) && g.points.length
        ? '<ul class="d-points">' + g.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>'
        : '') +
      '<div class="d-guide-links">' +
        (g.href ? '<a class="d-link" href="' + esc(g.href) + '">제작 가이드 열기 ↗</a>' : '') +
        '<a class="d-link" href="' + esc(notion) + '" target="_blank" rel="noopener">원문 가이드(노션) ↗</a>' +
      '</div>' +
      '</article>';

    /* ④ 캡션 · 스레드 */
    const caps = s.captions || {};
    const hasThread = !!(caps.thread && String(caps.thread).trim());
    if (capTab === 'thread' && !hasThread) capTab = 'instagram';
    const capText = capTab === 'thread' ? caps.thread : caps.instagram;
    html += '<article class="d-card d-caption">' + cardHead('04', '캡션 · 스레드 초안') +
      '<div class="cap-tabs" role="tablist" aria-label="복사할 문안">' +
        '<button type="button" class="cap-tab' + (capTab === 'instagram' ? ' is-active' : '') + '" data-captab="instagram" role="tab" aria-selected="' + (capTab === 'instagram') + '">인스타 캡션</button>' +
        '<button type="button" class="cap-tab' + (capTab === 'thread' ? ' is-active' : '') + '" data-captab="thread" role="tab" aria-selected="' + (capTab === 'thread') + '"' + (hasThread ? '' : ' disabled') + '>스레드 본문</button>' +
      '</div>' +
      '<pre class="cap-pre" id="capPre" tabindex="0">' + esc(capText || '') + '</pre>' +
      '<div class="cap-actions">' +
        '<button type="button" class="btn btn-small btn-primary" id="btnCopyCaption" data-captab="' + capTab + '">' + (capTab === 'thread' ? '스레드 본문 복사' : '인스타 캡션 복사') + '</button>' +
        '<span class="cap-flag" id="capFlag" role="status" aria-live="polite"></span>' +
      '</div>' +
      '</article>';

    grid.innerHTML = html;

    const flag = $('capFlag');
    if (flag) flag.textContent = '';
  }

  /* ─────────── 최근 납품 이력 ─────────── */
  function renderHistory(d, force) {
    const list = $('historyList');
    if (!list) return;
    const sets = d.sets || [];
    const sig = selectedId + '|' + JSON.stringify(sets.map(function (s) { return [s.id, s.status_label, s.title, s.thumb && s.thumb.src]; }));
    if (!force && sig === historySig) return;
    historySig = sig;
    list.innerHTML = sets.map(function (s) {
      const on = s.id === selectedId;
      return '<li class="history-item' + (on ? ' is-active' : '') + '">' +
        '<button type="button" class="history-btn" data-set="' + esc(s.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="history-thumb"><img src="' + esc((s.thumb && s.thumb.src) || '') + '" alt="" loading="lazy"></span>' +
          '<span class="history-body">' +
            '<span class="history-top"><span class="history-type">' + esc(s.type_label) + '</span><span class="history-date">' + esc(s.date) + '</span></span>' +
            '<span class="history-title">' + esc(s.title) + '</span>' +
          '</span>' +
          '<span class="history-state" data-st="' + esc(s.status || 'done') + '">' + esc(s.status_label || '완료') + '</span>' +
        '</button>' +
      '</li>';
    }).join('');
  }

  /* ─────────── 드라이브 링크 ─────────── */
  function folderIcon() {
    return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 9.5A3.5 3.5 0 0 1 7.5 6h5.2l2.6 3H24.5A3.5 3.5 0 0 1 28 12.5v10A3.5 3.5 0 0 1 24.5 26h-17A3.5 3.5 0 0 1 4 22.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  }
  function renderDrive(d) {
    const wrap = $('driveLinks');
    if (!wrap) return;
    const dr = d.drive || {};
    const items = [dr.orders, dr.ready].filter(Boolean);
    wrap.innerHTML = items.map(function (f, i) {
      return '<a class="drive-card" href="' + esc(f.url || '#') + '" target="_blank" rel="noopener">' +
        '<span class="drive-ico' + (i === 1 ? ' is-terra' : '') + '">' + folderIcon() + '</span>' +
        '<span class="drive-body"><span class="drive-name">' + esc(f.name) + ' <em>' + esc(f.label) + '</em></span>' +
        '<span class="drive-desc">' + esc(f.desc || '') + '</span></span>' +
        '<span class="drive-go" aria-hidden="true">↗</span></a>';
    }).join('');
  }

  /* ─────────── 복사 ─────────── */
  function copyText(text, onDone) {
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); onDone(); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(onDone).catch(fallback);
    } else {
      fallback();
    }
  }

  /* ─────────── 적용 · 폴링 ─────────── */
  function applyData(json, force) {
    data = json;
    if (!selectedId) selectedId = json.featured || null;
    renderConsole(json);
    renderTeam(json);
    renderDelivery(json, force);
    renderHistory(json, force);
    renderDrive(json);
    schedulePoll();
  }

  function schedulePoll() {
    if (pollTimer) clearTimeout(pollTimer);
    const running = data && data.job && String(data.job.status).toUpperCase() === 'RUNNING';
    pollMs = running ? (Number(data.poll_ms) || 3000) : (Number(data.idle_poll_ms) || 15000);
    if (data) renderConsole(data);
    pollTimer = setTimeout(tick, pollMs);
  }

  function tick() {
    if (document.hidden) { schedulePoll(); return; }
    refresh(false);
  }

  function refresh(manual) {
    if (fetching) return;
    fetching = true;
    fetch(DATA_URL + '?_=' + Date.now(), { cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (json) { applyData(json, manual); })
      .catch(function () {
        const u = $('jobUpdated');
        if (u) u.textContent = '작업 데이터를 불러오지 못했어요 — 잠시 후 다시 시도합니다';
        if (pollTimer) clearTimeout(pollTimer);
        pollTimer = setTimeout(tick, 5000);
      })
      .then(function () { fetching = false; });
  }

  /* ─────────── 이벤트 ─────────── */
  function bind() {
    const grid = $('deliveryGrid');
    if (grid) {
      grid.addEventListener('click', function (e) {
        const tab = e.target.closest('.cap-tab');
        if (tab) {
          if (tab.disabled) return;
          const t = tab.dataset.captab;
          if (t && t !== capTab) { capTab = t; if (data) renderDelivery(data, true); }
          return;
        }
        const copyBtn = e.target.closest('#btnCopyCaption');
        if (copyBtn) {
          const s = currentSet(data || {});
          if (!s) return;
          const caps = s.captions || {};
          const key = copyBtn.dataset.captab === 'thread' ? 'thread' : 'instagram';
          const text = key === 'thread' ? (caps.thread || '') : (caps.instagram || '');
          if (!text) return;
          copyText(text, function () {
            const flag = $('capFlag');
            if (flag) flag.textContent = (key === 'thread' ? '스레드 본문' : '인스타 캡션') + ' 복사됨 ✓';
            const old = copyBtn.textContent;
            copyBtn.textContent = '복사됨 ✓';
            setTimeout(function () { if (copyBtn.isConnected) copyBtn.textContent = old; }, 1600);
          });
        }
      });
    }

    const list = $('historyList');
    if (list) {
      list.addEventListener('click', function (e) {
        const btn = e.target.closest('.history-btn');
        if (!btn) return;
        const id = btn.dataset.set;
        if (!id || id === selectedId) return;
        selectedId = id;
        capTab = 'instagram';
        if (data) {
          renderDelivery(data, true);
          renderHistory(data, true);
        }
        const sec = document.querySelector('.delivery');
        if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    const refreshBtn = $('btnDashboardRefresh');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { refresh(true); });
  }

  function initDashboard() {
    if (started) return;
    started = true;
    bind();
    refresh(true);
  }

  window.StudioDashboard = {
    refresh: function () { refresh(true); },
    getData: function () { return data; },
    select: function (id) { selectedId = id; if (data) { renderDelivery(data, true); renderHistory(data, true); } },
    getSelectedId: function () { return selectedId; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDashboard);
  else initDashboard();
})();
