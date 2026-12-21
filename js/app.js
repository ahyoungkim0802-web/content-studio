/* @ahyoung.notes 콘텐츠 스튜디오 — 앱 로직 */
(function () {
  'use strict';

  const R = window.StudioRenderer;
  const P = window.StudioPresets;
  const Reels = window.StudioReels;
  const LS_KEY = 'ahyoung-content-studio-v1';

  const SLIDE_LABELS = ['표지', '01', '02', '03', '결론', 'CTA'];
  const TAB_LABELS = ['표지', '01', '02', '03', '결론', 'CTA', '캡션'];

  const state = {
    mode: 'studio',
    activeSlide: 0,
    activeTab: 0,
    templateId: 'ep1',
    data: null,
    captionDirty: false,
    captionText: '',
    reel: null,
    reelPresetId: 'trend'
  };

  /* ───────────── 작은 유틸 ───────────── */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function getByPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }
  function setByPath(obj, path, val) {
    const parts = path.split('.');
    let o = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (o[k] == null) o[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      o = o[k];
    }
    o[parts[parts.length - 1]] = val;
  }
  function deepMerge(base, over) {
    if (Array.isArray(base)) return Array.isArray(over) ? clone(over) : clone(base);
    if (base && typeof base === 'object') {
      const out = {};
      Object.keys(base).forEach(function (k) {
        out[k] = (over && typeof over === 'object' && k in over) ? deepMerge(base[k], over[k]) : clone(base[k]);
      });
      if (over && typeof over === 'object') Object.keys(over).forEach(function (k) { if (!(k in out)) out[k] = clone(over[k]); });
      return out;
    }
    return over === undefined ? base : over;
  }

  /* ───────────── 토스트 · 저장 표시 ───────────── */
  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2400);
  }
  function setSaveFlag(text) {
    const el = document.getElementById('saveFlag');
    if (el) el.textContent = text;
  }

  /* ───────────── 이미지 캐시 ───────────── */
  const imgCache = new Map();
  function getImage(src) {
    if (!src) return null;
    let rec = imgCache.get(src);
    if (!rec) {
      const img = new Image();
      rec = { img: img, loaded: false };
      img.onload = function () { rec.loaded = true; invalidateSlideCache(); requestRender(); };
      img.onerror = function () { rec.loaded = false; };
      img.src = src;
      imgCache.set(src, rec);
    }
    return rec.loaded ? rec.img : null;
  }
  function waitForImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve();
      const rec = imgCache.get(src);
      if (rec && rec.loaded) return resolve();
      const img = rec ? rec.img : (getImage(src), imgCache.get(src).img);
      let done = false;
      const finish = function () { if (done) return; done = true; resolve(); };
      img.addEventListener('load', finish, { once: true });
      img.addEventListener('error', finish, { once: true });
      setTimeout(finish, 2500);
    });
  }
  function getReelPhoto(id) {
    return P.REEL_BG_PHOTOS.find(function (x) { return x.id === id; }) || P.REEL_BG_PHOTOS[0];
  }
  function preloadImages() {
    const srcs = [];
    ((state.data && state.data.conclusion && state.data.conclusion.images) || []).forEach(function (im) { if (im && im.src) srcs.push(im.src); });
    if (state.reel && state.reel.bgKind === 'image' && state.reel.bgImage) srcs.push(state.reel.bgImage);
    if (state.reel && state.reel.bgKind === 'photo') {
      const ph = getReelPhoto(state.reel.bgPhoto);
      if (ph && ph.src) srcs.push(ph.src);
    }
    srcs.forEach(getImage);
    return Promise.all(srcs.map(waitForImage));
  }

  const fontsReady = (function () {
    const specs = [
      '400 40px Pretendard', '500 40px Pretendard', '600 40px Pretendard', '700 40px Pretendard', '800 40px Pretendard',
      '600 40px Fraunces', '400 40px NanumMyeongjo', '700 40px NanumMyeongjo', '400 40px Inter', '500 40px Inter'
    ];
    try {
      return Promise.all(specs.map(function (s) { return document.fonts.load(s, '가나다 ABC 123'); }))
        .then(function () { return document.fonts.ready; })
        .then(function () { return true; })
        .catch(function () { return true; });
    } catch (e) { return Promise.resolve(true); }
  })();

  /* ───────────── ZIP (store, 무압축) ───────────── */
  const CRC_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function makeZip(entries) {
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    const now = new Date();
    const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
    const dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
    entries.forEach(function (en) {
      const nameBytes = enc.encode(en.name);
      const data = en.data;
      const crc = crc32(data);
      const lh = new Uint8Array(30 + nameBytes.length);
      const dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, dosTime, true);
      dv.setUint16(12, dosDate, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true);
      dv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);
      parts.push(lh, data);
      const cd = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cd.set(nameBytes, 46);
      central.push(cd);
      offset += lh.length + data.length;
    });
    let cdSize = 0;
    central.forEach(function (c) { cdSize += c.length; });
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);
    return new Blob(parts.concat(central, [eocd]), { type: 'application/zip' });
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  /* ───────────── 카드 렌더링 ───────────── */
  let renderPending = false;
  let thumbTimer = null;
  let slideCache = null;

  function invalidateSlideCache() { slideCache = null; }

  function getSlideCanvas(i) {
    if (!slideCache) {
      slideCache = [];
      for (let k = 0; k < 6; k++) {
        const c = document.createElement('canvas');
        c.width = 1080; c.height = 1350;
        R.drawSlide(c, k, state.data, getImage, 1);
        slideCache.push(c);
      }
    }
    return slideCache[i];
  }

  function drawCurrentCard() {
    const cv = document.getElementById('cardCanvas');
    R.drawSlide(cv, state.activeSlide, state.data, getImage, 1);
  }
  function drawThumbs() {
    document.querySelectorAll('#thumbStrip .thumb-canvas').forEach(function (cv, i) {
      R.drawSlide(cv, i, state.data, getImage, 0.2);
    });
  }
  function requestRender() {
    if (state.mode === 'cards') {
      if (renderPending) return;
      renderPending = true;
      requestAnimationFrame(function () {
        renderPending = false;
        drawCurrentCard();
        clearTimeout(thumbTimer);
        thumbTimer = setTimeout(drawThumbs, 70);
      });
    } else {
      reelNeedsDraw = true;
    }
  }
  function updateThumbActive() {
    document.querySelectorAll('#thumbStrip .thumb').forEach(function (b, i) {
      b.classList.toggle('is-active', i === state.activeSlide);
      b.setAttribute('aria-selected', i === state.activeSlide ? 'true' : 'false');
    });
  }

  /* ───────────── 상태 저장 ───────────── */
  let saveTimer = null;
  function scheduleSave() {
    setSaveFlag('저장 중…');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(doSave, 350);
  }
  function doSave() {
    try {
      const payload = {
        v: 2, savedAt: Date.now(), mode: state.mode, activeSlide: state.activeSlide, activeTab: state.activeTab,
        templateId: state.templateId, data: state.data, captionDirty: state.captionDirty, captionText: state.captionText,
        reel: Object.assign({}, state.reel, {
          bgKind: state.reel.bgKind === 'video' ? 'preset' : state.reel.bgKind,
          bgVideoName: ''
        }),
        reelPresetId: state.reelPresetId
      };
      localStorage.setItem(LS_KEY, JSON.stringify(payload));
      setSaveFlag('자동 저장됨');
    } catch (err) {
      setSaveFlag('저장 공간 부족');
    }
  }

  /* ───────────── 기본값 · 불러오기 ───────────── */
  function normalizeCardData(d) {
    d.brand = typeof d.brand === 'string' ? d.brand : '@ahyoung.notes';
    d.vol = typeof d.vol === 'string' ? d.vol : '01';
    d.seriesLine = typeof d.seriesLine === 'string' ? d.seriesLine : '';
    d.captionSaveLine = typeof d.captionSaveLine === 'string' ? d.captionSaveLine : '';
    d.hashtags = typeof d.hashtags === 'string' ? d.hashtags : '';
    d.cover = d.cover || {};
    ['tag', 'title', 'ep', 'sub', 'quote', 'ghost'].forEach(function (k) { if (typeof d.cover[k] !== 'string') d.cover[k] = ''; });
    if (!Array.isArray(d.cover.keywords)) d.cover.keywords = [];
    while (d.cover.keywords.length < 3) d.cover.keywords.push('');
    d.cover.keywords = d.cover.keywords.slice(0, 3);
    if (!Array.isArray(d.cards)) d.cards = [];
    while (d.cards.length < 3) d.cards.push({ en: '', ko: '', title: '', body: '', point: '' });
    d.cards = d.cards.slice(0, 3).map(function (c) {
      c = c || {};
      ['en', 'ko', 'title', 'body', 'point'].forEach(function (k) { if (typeof c[k] !== 'string') c[k] = ''; });
      return c;
    });
    d.conclusion = d.conclusion || {};
    ['tag', 'title', 'sub'].forEach(function (k) { if (typeof d.conclusion[k] !== 'string') d.conclusion[k] = ''; });
    if (!Array.isArray(d.conclusion.images)) d.conclusion.images = [];
    d.conclusion.images = d.conclusion.images.filter(function (im) { return im && im.src; }).slice(0, 2).map(function (im) {
      return { src: String(im.src), label: typeof im.label === 'string' ? im.label : '' };
    });
    d.cta = d.cta || {};
    if (typeof d.cta.title !== 'string') d.cta.title = '';
    if (typeof d.cta.button !== 'string') d.cta.button = '';
    if (typeof d.cta.url !== 'string') d.cta.url = '';
    if (!Array.isArray(d.cta.products) || !d.cta.products.length) d.cta.products = P.defaultProducts();
    d.cta.products = d.cta.products.slice(0, 3).map(function (p) {
      p = p || {};
      ['emoji', 'name', 'badge', 'desc'].forEach(function (k) { if (typeof p[k] !== 'string') p[k] = ''; });
      if (['green', 'terra', 'ink'].indexOf(p.tone) === -1) p.tone = 'green';
      return p;
    });
    return d;
  }

  function defaultState() {
    const d = {
      mode: 'studio', activeSlide: 0, activeTab: 0, templateId: P.TEMPLATES[0].id,
      data: normalizeCardData(clone(P.TEMPLATES[0].data)),
      captionDirty: false, captionText: P.buildCaption(P.TEMPLATES[0].data),
      reel: clone(P.REEL_DEFAULT), reelPresetId: 'trend'
    };
    return d;
  }

  function loadState() {
    const d = defaultState();
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { saved = null; }
    if (saved && typeof saved === 'object') {
      if (saved.mode === 'reels' || saved.mode === 'cards' || saved.mode === 'studio') d.mode = saved.mode;
      // v1(드림팀 작업실 이전) 저장본으로 돌아온 분은 첫 화면을 관제 대시보드로 보여준다
      if (saved.v !== 2) d.mode = 'studio';
      if (Number.isInteger(saved.activeSlide)) d.activeSlide = Math.max(0, Math.min(5, saved.activeSlide));
      if (Number.isInteger(saved.activeTab)) d.activeTab = Math.max(0, Math.min(6, saved.activeTab));
      if (typeof saved.templateId === 'string') d.templateId = saved.templateId;
      if (saved.data) d.data = normalizeCardData(deepMerge(clone(P.TEMPLATES[0].data), saved.data));
      if (typeof saved.captionDirty === 'boolean') d.captionDirty = saved.captionDirty;
      if (typeof saved.captionText === 'string') d.captionText = saved.captionText;
      if (!d.captionDirty || !d.captionText) {
        if (!saved.captionText || !d.captionDirty) d.captionText = P.buildCaption(d.data);
      }
      if (saved.reel) {
        const r = deepMerge(clone(P.REEL_DEFAULT), saved.reel);
        // 예전 기본값(딥 그린 그라데이션)으로 저장된 상태는 새 기본값인 핀터 무드 사진(서재 스탠드)으로 이어준다
        if (!('bgPhoto' in saved.reel) && r.bgKind === 'preset' && r.bgPreset === 'green') {
          r.bgKind = 'photo';
          r.bgPhoto = P.REEL_DEFAULT.bgPhoto;
        }
        if (r.bgKind === 'video' || (r.bgKind === 'image' && !r.bgImage)) { r.bgKind = 'photo'; r.bgPhoto = P.REEL_DEFAULT.bgPhoto; r.bgImageName = ''; r.bgVideoName = ''; }
        if (r.bgKind === 'photo' && !P.REEL_BG_PHOTOS.some(function (x) { return x.id === r.bgPhoto; })) r.bgPhoto = P.REEL_DEFAULT.bgPhoto;
        if (['photo', 'preset', 'image', 'video'].indexOf(r.bgKind) === -1) { r.bgKind = 'photo'; r.bgPhoto = P.REEL_DEFAULT.bgPhoto; }
        if (!Array.isArray(r.items)) r.items = [];
        r.items = r.items.slice(0, 6).map(function (x) { return String(x == null ? '' : x); });
        while (r.items.length < 6) r.items.push('');
        r.duration = [6, 8, 10].indexOf(Number(r.duration)) > -1 ? Number(r.duration) : 8;
        if (r.style !== 'slides') r.style = 'mood';
        if (r.reveal !== 'all') r.reveal = 'seq';
        if (['green', 'charcoal', 'warm'].indexOf(r.bgPreset) === -1) r.bgPreset = 'green';
        d.reel = r;
      }
      if (typeof saved.reelPresetId === 'string') d.reelPresetId = saved.reelPresetId;
    }
    Object.assign(state, d);
  }

  /* ───────────── 템플릿 ───────────── */
  function buildTemplateRail() {
    const rail = document.getElementById('templateRail');
    rail.innerHTML = '';
    P.TEMPLATES.forEach(function (t) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.template = t.id;
      b.textContent = t.label;
      b.addEventListener('click', function () { applyTemplate(t.id); });
      rail.appendChild(b);
    });
    updateTemplateRail();
  }
  function updateTemplateRail() {
    document.querySelectorAll('#templateRail .chip').forEach(function (c) {
      c.classList.toggle('is-active', c.dataset.template === state.templateId);
    });
  }
  function applyTemplate(id, silent) {
    const tpl = P.TEMPLATES.find(function (t) { return t.id === id; });
    if (!tpl) return;
    state.templateId = id;
    state.data = normalizeCardData(clone(tpl.data));
    state.captionDirty = false;
    state.captionText = P.buildCaption(state.data);
    state.activeSlide = 0; state.activeTab = 0;
    invalidateSlideCache();
    updateTemplateRail();
    renderTabsState();
    renderForm();
    updateThumbActive();
    requestRender();
    drawThumbs();
    scheduleSave();
    if (!silent) toast('‘' + tpl.label + '’ 템플릿을 불러왔어요');
  }

  /* ───────────── 탭 · 썸네일 ───────────── */
  function buildThumbs() {
    const strip = document.getElementById('thumbStrip');
    strip.innerHTML = '';
    for (let i = 0; i < 6; i++) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'thumb'; btn.dataset.slide = String(i);
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-label', (i + 1) + '장 ' + SLIDE_LABELS[i]);
      const cv = document.createElement('canvas');
      cv.className = 'thumb-canvas'; cv.width = 216; cv.height = 270;
      btn.appendChild(cv);
      const cap = document.createElement('span');
      cap.className = 'thumb-cap';
      cap.textContent = String(i + 1).padStart(2, '0');
      btn.appendChild(cap);
      btn.addEventListener('click', function () { selectSlide(i, true); });
      strip.appendChild(btn);
    }
  }
  function buildTabs() {
    const wrap = document.getElementById('slideTabs');
    wrap.innerHTML = '';
    TAB_LABELS.forEach(function (label, i) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tab'; b.dataset.tab = String(i);
      b.textContent = label;
      b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { selectTab(i); });
      wrap.appendChild(b);
    });
  }
  function renderTabsState() {
    document.querySelectorAll('#slideTabs .tab').forEach(function (b) {
      const on = Number(b.dataset.tab) === state.activeTab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const slide = document.getElementById('cardCanvas');
    if (slide) slide.setAttribute('aria-label', '카드뉴스 ' + (state.activeSlide + 1) + '장 미리보기');
  }
  function selectTab(t) {
    state.activeTab = t;
    if (t <= 5) state.activeSlide = t;
    renderTabsState();
    renderForm();
    updateThumbActive();
    requestRender();
    scheduleSave();
  }
  function selectSlide(slideIdx, openEditor) {
    state.activeSlide = slideIdx;
    if (openEditor) state.activeTab = slideIdx;
    renderTabsState();
    renderForm();
    updateThumbActive();
    requestRender();
    scheduleSave();
  }

  /* ───────────── 카드 편집 폼 ───────────── */
  function fieldInput(label, path, value, opts) {
    opts = opts || {};
    const ph = opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '';
    const hint = opts.hint ? '<p class="hint">' + opts.hint + '</p>' : '';
    if (opts.textarea) {
      return '<div class="field"><label>' + esc(label) + '</label><textarea rows="' + (opts.rows || 1) + '" data-path="' + path + '"' + ph + '>' + esc(value) + '</textarea>' + hint + '</div>';
    }
    return '<div class="field"><label>' + esc(label) + '</label><input type="text" data-path="' + path + '" value="' + esc(value) + '"' + ph + '>' + hint + '</div>';
  }
  function imagesSlotHtml(img, i) {
    const has = !!img;
    const label = has ? (img.label || '') : '';
    return '<div class="img-slot' + (has ? ' has-img' : '') + '">' +
      '<div class="img-slot-thumb">' + (has ? '<img src="' + esc(img.src) + '" alt="">' : '이미지 없음') + '</div>' +
      '<div class="field"><label>설명 문구</label><input type="text" data-path="conclusion.images.' + i + '.label" value="' + esc(label) + '"' + (has ? '' : ' disabled') + ' placeholder="예: 원장 메이커 · 상점"></div>' +
      '<div class="img-slot-actions">' +
        '<button class="btn btn-small btn-outline" type="button" data-action="pick-image" data-slot="' + i + '">' + (has ? '바꾸기' : '이미지 선택') + '</button>' +
        (has ? '<button class="btn btn-small btn-ghost" type="button" data-action="remove-image" data-slot="' + i + '">빼기</button>' : '') +
      '</div></div>';
  }
  function productEditHtml(p, i, count) {
    return '<div class="product-edit">' +
      '<div class="product-edit-head"><span>상품 카드 ' + String(i + 1).padStart(2, '0') + '</span>' +
        (count > 2 ? '<button class="link-danger" type="button" data-action="remove-product" data-index="' + i + '">빼기</button>' : '') +
      '</div>' +
      '<div class="field-row three">' +
        '<div class="field"><label>아이콘</label><input type="text" data-path="cta.products.' + i + '.emoji" value="' + esc(p.emoji || '') + '" maxlength="4"></div>' +
        '<div class="field"><label>이름</label><input type="text" data-path="cta.products.' + i + '.name" value="' + esc(p.name || '') + '"></div>' +
      '</div>' +
      '<div class="field-row">' +
        '<div class="field"><label>배지 문구</label><input type="text" data-path="cta.products.' + i + '.badge" value="' + esc(p.badge || '') + '" placeholder="무료 / 월 19,000원"></div>' +
        '<div class="field"><label>배지 색</label><select data-path="cta.products.' + i + '.tone">' +
          '<option value="green"' + (p.tone === 'green' ? ' selected' : '') + '>그린</option>' +
          '<option value="terra"' + (p.tone === 'terra' ? ' selected' : '') + '>테라코타</option>' +
          '<option value="ink"' + (p.tone === 'ink' ? ' selected' : '') + '>차콜</option>' +
        '</select></div>' +
      '</div>' +
      '<div class="field"><label>설명</label><input type="text" data-path="cta.products.' + i + '.desc" value="' + esc(p.desc || '') + '"></div>' +
    '</div>';
  }

  function autoGrow(t) {
    if (!t || t.id === 'captionText') return;
    t.style.height = 'auto';
    const h = Math.min(260, Math.max(44, t.scrollHeight));
    t.style.height = h + 'px';
    t.style.overflowY = t.scrollHeight > 260 ? 'auto' : 'hidden';
  }

  function renderForm() {
    const body = document.getElementById('formBody');
    if (!body) return;
    const tab = state.activeTab;
    const d = state.data;
    let html = '';
    if (tab === 0) {
      html =
        '<div class="section-head"><span class="section-no">SLIDE 01 · COVER</span><h2>표지</h2>' +
        '<p>카드뉴스 첫 장에 들어가는 문구예요. 고치는 대로 미리보기에 바로 반영돼요.</p></div>' +
        fieldInput('시리즈 태그', 'cover.tag', d.cover.tag, { placeholder: '@ahyoung.notes · 원장의 운영 노트' }) +
        fieldInput('제목', 'cover.title', d.cover.title, { textarea: true, rows: 2, hint: '줄바꿈으로 줄을 나눌 수 있어요.' }) +
        '<div class="field-row">' +
          fieldInput('회차 표시', 'cover.ep', d.cover.ep, { placeholder: '(1탄)' }) +
          fieldInput('배경 고스트 숫자', 'cover.ghost', d.cover.ghost, { placeholder: '14' }) +
        '</div>' +
        fieldInput('서브 카피', 'cover.sub', d.cover.sub, { textarea: true, rows: 2 }) +
        fieldInput('인용구', 'cover.quote', d.cover.quote, { textarea: true, rows: 2, placeholder: '“좋은 방법보다 중요한 건, 방법을 선택하는 나의 판단.”', hint: '비워두면 인용구 영역이 사라져요.' }) +
        '<div class="field"><label>하단 인덱스 키워드</label>' +
          [0, 1, 2].map(function (i) {
            return '<div class="kw-row"><span class="kw-no">0' + (i + 1) + '</span><input type="text" data-path="cover.keywords.' + i + '" value="' + esc((d.cover.keywords || [])[i] || '') + '" placeholder="키워드 ' + (i + 1) + '"></div>';
          }).join('') +
        '</div>' +
        '<details class="more"><summary>공통 표기 · 브랜드 · VOL · 하단 문구</summary><div class="more-body">' +
          '<div class="field-row">' +
            fieldInput('브랜드 핸들', 'brand', d.brand, { placeholder: '@ahyoung.notes' }) +
            fieldInput('VOL 번호', 'vol', d.vol, { placeholder: '01' }) +
          '</div>' +
          fieldInput('하단 공통 문구', 'seriesLine', d.seriesLine, { placeholder: '시리즈 이름' }) +
        '</div></details>';
    } else if (tab >= 1 && tab <= 3) {
      const i = tab - 1;
      const c = d.cards[i];
      const num = String(i + 1).padStart(2, '0');
      html =
        '<div class="section-head"><span class="section-no">SLIDE 0' + (tab + 1) + ' · CARD ' + num + '</span>' +
        '<h2>카드 ' + num + (c.ko ? ' · ' + esc(c.ko) : '') + '</h2>' +
        '<p>번호와 카테고리, 제목, 본문, 포인트 박스가 한 장에 들어가요.</p></div>' +
        '<div class="field-row">' +
          fieldInput('영문 라벨', 'cards.' + i + '.en', c.en, { placeholder: 'HABIT 01' }) +
          fieldInput('카테고리', 'cards.' + i + '.ko', c.ko, { placeholder: '숙제 관리' }) +
        '</div>' +
        fieldInput('제목', 'cards.' + i + '.title', c.title, { textarea: true, rows: 2, hint: '줄바꿈으로 줄을 나눌 수 있어요.' }) +
        fieldInput('본문', 'cards.' + i + '.body', c.body, { textarea: true, rows: 3, hint: '**강조할 문장**처럼 별표 두 개로 감싸면 굵게 표시돼요.' }) +
        fieldInput('포인트 박스 문구', 'cards.' + i + '.point', c.point, { textarea: true, rows: 2, hint: '박스에는 “대신, 이렇게 →” 라벨이 자동으로 붙어요.' });
    } else if (tab === 4) {
      const imgs = d.conclusion.images || [];
      html =
        '<div class="section-head"><span class="section-no">SLIDE 05 · CONCLUSION</span><h2>결론</h2>' +
        '<p>어두운 배경의 마무리 장이에요. 실제 앱 화면 이미지를 최대 2장까지 넣을 수 있어요.</p></div>' +
        fieldInput('우상단 태그', 'conclusion.tag', d.conclusion.tag, { placeholder: '실제 앱 화면' }) +
        fieldInput('제목', 'conclusion.title', d.conclusion.title, { textarea: true, rows: 2 }) +
        fieldInput('서브 문구', 'conclusion.sub', d.conclusion.sub, { textarea: true, rows: 2 }) +
        '<div class="field"><label>첨부 이미지 (최대 2장)</label><div class="img-slots">' +
          imagesSlotHtml(imgs[0], 0) + imagesSlotHtml(imgs[1], 1) +
        '</div><p class="hint">이미지는 이 브라우저 안에서만 처리되고 밖으로 전송되지 않아요. 이미지를 모두 빼면 결론 장은 글자만으로 깔끔하게 정리돼요.</p></div>';
    } else if (tab === 5) {
      const prods = d.cta.products || [];
      html =
        '<div class="section-head"><span class="section-no">SLIDE 06 · CALL TO ACTION</span><h2>CTA</h2>' +
        '<p>마지막 장의 상품 카드 2~3개와 하단 버튼·링크를 적어요.</p></div>' +
        fieldInput('제목', 'cta.title', d.cta.title, { textarea: true, rows: 2 }) +
        '<div class="field"><label>상품 카드</label>' +
          prods.map(function (p, i) { return productEditHtml(p, i, prods.length); }).join('') +
          '<div class="add-product-row">' +
            (prods.length < 3
              ? '<button class="btn btn-small btn-outline" type="button" data-action="add-product">+ 상품 카드 추가</button>'
              : '<span class="hint">상품 카드는 최대 3개까지 넣을 수 있어요.</span>') +
          '</div></div>' +
        fieldInput('하단 버튼 문구', 'cta.button', d.cta.button, { placeholder: '프로필 링크(@ahyoung.notes)에서 바로 시작하기' }) +
        fieldInput('하단 링크', 'cta.url', d.cta.url, { placeholder: 'litt.ly/eplenglish', hint: '버튼 아래 작게 표시돼요. 비워두면 링크 줄이 사라져요.' });
    } else {
      html =
        '<div class="section-head"><span class="section-no">CAPTION</span><h2>인스타 캡션</h2>' +
        '<p>지금 카드 내용으로 자동 생성돼요. 직접 고치면 자동 생성이 멈추고, 버튼을 누르면 다시 만들어요.</p></div>' +
        '<textarea id="captionText" class="caption-area" spellcheck="false">' + esc(state.captionText) + '</textarea>' +
        '<div class="action-row inline">' +
          '<button class="btn btn-outline" id="btnCaptionGen" type="button">지금 내용으로 자동 생성</button>' +
          '<button class="btn btn-primary" id="btnCaptionCopyTab" type="button">캡션 복사</button>' +
        '</div>' +
        '<p class="caption-state" id="captionState"></p>';
    }
    body.innerHTML = html;
    body.querySelectorAll('textarea').forEach(autoGrow);
    if (tab === 6) updateCaptionState();
  }

  function updateCaptionState() {
    const el = document.getElementById('captionState');
    if (!el) return;
    el.textContent = state.captionDirty
      ? '직접 수정한 캡션이 유지돼요. “지금 내용으로 자동 생성”을 누르면 카드 내용 기준으로 다시 만들어요.'
      : '카드 문구와 연결돼 있어요. 카드 내용을 고치면 캡션도 함께 바뀝니다.';
  }
  function onDataChanged() {
    if (!state.captionDirty) {
      state.captionText = P.buildCaption(state.data);
      const ta = document.getElementById('captionText');
      if (ta) ta.value = state.captionText;
      updateCaptionState();
    }
    invalidateSlideCache();
    requestRender();
    scheduleSave();
  }

  function bindFormEvents() {
    const body = document.getElementById('formBody');
    body.addEventListener('input', function (e) {
      const t = e.target;
      if (t.dataset && t.dataset.path) {
        if (t.tagName === 'TEXTAREA') autoGrow(t);
        const path = t.dataset.path;
        if (getByPath(state.data, path) === t.value) return;
        setByPath(state.data, path, t.value);
        onDataChanged();
      } else if (t.id === 'captionText') {
        if (state.captionText === t.value) return;
        state.captionText = t.value;
        state.captionDirty = true;
        updateCaptionState();
        scheduleSave();
      }
    });
    body.addEventListener('change', function (e) {
      const t = e.target;
      if (t.dataset && t.dataset.path && t.tagName === 'SELECT') {
        const path = t.dataset.path;
        if (getByPath(state.data, path) === t.value) return;
        setByPath(state.data, path, t.value);
        onDataChanged();
      }
    });
    body.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-action]');
      if (btn) {
        const action = btn.dataset.action;
        if (action === 'pick-image') {
          pendingImageSlot = Number(btn.dataset.slot) || 0;
          const inp = document.getElementById('conclImgInput');
          inp.value = ''; inp.click();
        } else if (action === 'remove-image') {
          const slot = Number(btn.dataset.slot);
          state.data.conclusion.images.splice(slot, 1);
          renderForm();
          onDataChanged();
          toast('이미지를 뺐어요');
        } else if (action === 'add-product') {
          if (state.data.cta.products.length < 3) {
            state.data.cta.products.push({ emoji: '✨', name: '새 상품', badge: '', tone: 'green', desc: '' });
            renderForm();
            onDataChanged();
            toast('상품 카드를 추가했어요');
          }
        } else if (action === 'remove-product') {
          const i = Number(btn.dataset.index);
          state.data.cta.products.splice(i, 1);
          renderForm();
          onDataChanged();
          toast('상품 카드를 뺐어요');
        }
        return;
      }
      if (e.target.id === 'btnCaptionGen') {
        state.captionText = P.buildCaption(state.data);
        state.captionDirty = false;
        const ta = document.getElementById('captionText');
        if (ta) ta.value = state.captionText;
        updateCaptionState();
        scheduleSave();
        toast('캡션을 새로 만들었어요');
      } else if (e.target.id === 'btnCaptionCopyTab') {
        copyCaption();
      }
    });
  }

  /* ───────────── 이미지 압축 · 업로드 ───────────── */
  let pendingImageSlot = 0;
  function compressImage(file, maxDim, quality) {
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
          const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
          const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const cx = c.getContext('2d');
          cx.fillStyle = '#F7F5F0'; cx.fillRect(0, 0, w, h);
          cx.imageSmoothingQuality = 'high';
          cx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          resolve(c.toDataURL('image/jpeg', quality || 0.86));
        } catch (err) { URL.revokeObjectURL(url); reject(err); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image decode error')); };
      img.src = url;
    });
  }

  function bindFileInputs() {
    const conclImgInput = document.getElementById('conclImgInput');
    conclImgInput.addEventListener('change', async function () {
      const f = conclImgInput.files && conclImgInput.files[0];
      if (!f) return;
      try {
        const dataUrl = await compressImage(f, 1000, 0.86);
        const images = state.data.conclusion.images || (state.data.conclusion.images = []);
        const slot = Math.min(pendingImageSlot, images.length);
        if (slot < images.length) {
          images[slot] = { src: dataUrl, label: (images[slot] && images[slot].label) || ('내 화면 0' + (slot + 1)) };
        } else {
          images.push({ src: dataUrl, label: '내 화면 0' + (slot + 1) });
        }
        state.data.conclusion.images = images.slice(0, 2);
        getImage(dataUrl);
        invalidateSlideCache();
        renderForm();
        onDataChanged();
        toast('이미지를 넣었어요');
      } catch (err) {
        toast('이미지를 읽지 못했어요. JPG·PNG 파일로 올려주세요.');
      }
      conclImgInput.value = '';
    });

    const bgImageInput = document.getElementById('reelBgImageInput');
    bgImageInput.addEventListener('change', async function () {
      const f = bgImageInput.files && bgImageInput.files[0];
      if (!f) return;
      try {
        const dataUrl = await compressImage(f, 1440, 0.86);
        stopReelVideo();
        state.reel.bgKind = 'image';
        state.reel.bgImage = dataUrl;
        state.reel.bgImageName = f.name;
        state.reel.bgVideoName = '';
        imgCache.delete(dataUrl);
        getImage(dataUrl);
        afterReelChange(true);
        renderReelForm();
        toast('배경 사진을 넣었어요');
      } catch (err) {
        toast('사진을 읽지 못했어요. JPG·PNG 파일로 올려주세요.');
      }
      bgImageInput.value = '';
    });

    const bgVideoInput = document.getElementById('reelBgVideoInput');
    bgVideoInput.addEventListener('change', function () {
      const f = bgVideoInput.files && bgVideoInput.files[0];
      if (!f) return;
      stopReelVideo();
      const url = URL.createObjectURL(f);
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.preload = 'auto';
      v.addEventListener('loadeddata', function () { reelNeedsDraw = true; });
      v.addEventListener('error', function () {
        setReelStatus('이 영상은 브라우저에서 재생할 수 없어요. MP4(H.264) 파일로 올려주세요.');
        toast('영상을 재생할 수 없어요. MP4 파일로 올려주세요.');
        state.reel.bgKind = 'preset'; state.reel.bgVideoName = '';
        stopReelVideo();
        renderReelForm();
        scheduleSave();
      });
      v.src = url;
      reelVideoEl = v;
      reelVideoUrl = url;
      state.reel.bgKind = 'video';
      state.reel.bgVideoName = f.name;
      state.reel.bgImage = null;
      state.reel.bgImageName = '';
      v.play().catch(function () {});
      afterReelChange(true);
      renderReelForm();
      toast('배경 영상을 넣었어요');
      bgVideoInput.value = '';
    });
  }

  /* ───────────── 캡션 복사 ───────────── */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  async function copyCaption() {
    if (!state.captionText) state.captionText = P.buildCaption(state.data);
    const ok = await copyText(state.captionText);
    toast(ok ? '인스타 캡션을 복사했어요' : '복사하지 못했어요. 캡션 탭에서 직접 선택해 복사해 주세요.');
    return ok;
  }

  /* ───────────── PNG · ZIP 내보내기 ───────────── */
  function canvasToBlob(canvas, type, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (b) { b ? resolve(b) : reject(new Error('이미지를 만들지 못했어요.')); }, type || 'image/png', quality);
    });
  }
  function cardFileBase() {
    const id = state.templateId;
    return 'ahyoungnotes' + (id && id !== 'blank' && /^[a-z0-9]+$/i.test(id) ? '_' + id : '');
  }
  function renderCardToCanvas(index) {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1350;
    R.drawSlide(c, index, state.data, getImage, 1);
    return c;
  }
  async function exportOnePng(idx) {
    await fontsReady;
    await preloadImages();
    const c = renderCardToCanvas(idx);
    const blob = await canvasToBlob(c, 'image/png');
    downloadBlob(blob, cardFileBase() + '_card_' + String(idx + 1).padStart(2, '0') + '.png');
    toast('PNG로 저장했어요 · 1080×1350');
  }
  async function exportAllZip() {
    const btn = document.getElementById('btnSaveZip');
    if (btn.classList.contains('is-busy')) return;
    await fontsReady;
    await preloadImages();
    const old = btn.textContent;
    btn.classList.add('is-busy');
    btn.textContent = '만드는 중… 0/6';
    try {
      const entries = [];
      const base = cardFileBase();
      for (let i = 0; i < 6; i++) {
        const c = renderCardToCanvas(i);
        const blob = await canvasToBlob(c, 'image/png');
        entries.push({ name: base + '_' + String(i + 1).padStart(2, '0') + '.png', data: new Uint8Array(await blob.arrayBuffer()) });
        btn.textContent = '만드는 중… ' + (i + 1) + '/6';
      }
      const zip = makeZip(entries);
      downloadBlob(zip, base + '_cards_6.zip');
      toast('6장 PNG를 ZIP 하나로 저장했어요');
    } catch (err) {
      console.error(err);
      toast('ZIP 저장에 실패했어요. 잠시 뒤 다시 시도해 주세요.');
    } finally {
      btn.classList.remove('is-busy');
      btn.textContent = old;
    }
  }

  /* ───────────── 릴스 모드 ───────────── */
  const reelPreview = { playing: true, t: 0, lastTs: null };
  let reelNeedsDraw = true;
  let reelLoopRunning = false;
  let reelRecording = false;
  let reelRecordProgress = 0;
  let currentReelResult = null;
  let reelVideoEl = null;
  let reelVideoUrl = null;

  function fmtSec(sec) {
    const s = Math.floor(Math.max(0, sec));
    return '0:' + String(s).padStart(2, '0');
  }
  function reelExtra() {
    return { brand: (state.data && state.data.brand) || '@ahyoung.notes' };
  }
  function getReelAssets() {
    let bgImage = null;
    if (state.reel.bgKind === 'image' && state.reel.bgImage) bgImage = getImage(state.reel.bgImage);
    else if (state.reel.bgKind === 'photo') {
      const ph = getReelPhoto(state.reel.bgPhoto);
      if (ph && ph.src) bgImage = getImage(ph.src);
    }
    return {
      bgImage: bgImage,
      bgVideo: (state.reel.bgKind === 'video') ? reelVideoEl : null,
      brand: (state.data && state.data.brand) || '@ahyoung.notes'
    };
  }
  function stopReelVideo() {
    if (reelVideoEl) {
      try { reelVideoEl.pause(); reelVideoEl.removeAttribute('src'); reelVideoEl.load(); } catch (e) { /* ignore */ }
    }
    if (reelVideoUrl) { try { URL.revokeObjectURL(reelVideoUrl); } catch (e) { /* ignore */ } }
    reelVideoEl = null; reelVideoUrl = null;
  }
  function defaultReelStatus() {
    return (state.reel.duration || 8) + '초 · ' + (state.reel.style === 'slides' ? '카드 슬라이드쇼' : '무드 리스트');
  }
  function setReelStatus(text) {
    const el = document.getElementById('reelStatus');
    if (el) el.textContent = text;
  }
  function clearReelResult(msg) {
    if (currentReelResult) {
      try { URL.revokeObjectURL(currentReelResult.url); } catch (e) { /* ignore */ }
      currentReelResult = null;
    }
    const res = document.getElementById('reelResult');
    if (res) res.hidden = true;
    const vid = document.getElementById('reelVideo');
    if (vid) { try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e) { /* ignore */ } }
    const dl = document.getElementById('btnReelDownload');
    if (dl) { dl.classList.add('is-disabled'); dl.removeAttribute('href'); dl.removeAttribute('download'); }
    if (msg) setReelStatus(msg);
  }
  function markReelEdited() {
    if (reelRecording) return;
    if (currentReelResult) clearReelResult('내용이 바뀌었어요. 다시 생성해 주세요.');
    else setReelStatus(defaultReelStatus());
  }
  function afterReelChange(resetTime) {
    const D = state.reel.duration || 8;
    if (resetTime) reelPreview.t = 0;
    if (reelPreview.t >= D) reelPreview.t = 0;
    reelPreview.lastTs = null;
    reelNeedsDraw = true;
    markReelEdited();
    updateReelControls();
    scheduleSave();
  }
  function updateReelControls() {
    const D = state.reel.duration || 8;
    const timeEl = document.getElementById('reelTime');
    const fillEl = document.getElementById('reelProgressFill');
    const btn = document.getElementById('btnReelPlay');
    if (timeEl) {
      if (reelRecording) timeEl.textContent = fmtSec(reelRecordProgress * D) + ' / ' + fmtSec(D);
      else timeEl.textContent = fmtSec(Math.min(reelPreview.t, D)) + ' / ' + fmtSec(D);
    }
    if (fillEl) fillEl.style.width = ((reelRecording ? reelRecordProgress : Math.min(1, reelPreview.t / D)) * 100).toFixed(1) + '%';
    if (btn) btn.textContent = reelPreview.playing ? '일시정지' : '재생';
    const meta = document.getElementById('reelMeta');
    if (meta) {
      const info = Reels.supportInfo();
      meta.textContent = '1080 × 1920 · 30fps · ' + (info.supported ? info.label + ' 저장' : '영상 녹화 미지원');
    }
  }
  function drawReelPreviewFrame() {
    const cv = document.getElementById('reelCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    Reels.drawFrame(ctx, state.reel, getReelAssets(), reelPreview.t, getSlideCanvas, reelExtra());
    updateReelControls();
  }
  function startReelLoop() {
    if (reelLoopRunning) return;
    reelLoopRunning = true;
    requestAnimationFrame(reelLoop);
  }
  function reelLoop(ts) {
    if (state.mode !== 'reels') { reelLoopRunning = false; return; }
    if (reelRecording) {
      reelLoopRunning = true;
      requestAnimationFrame(reelLoop);
      return;
    }
    if (reelPreview.lastTs == null) reelPreview.lastTs = ts;
    const dt = Math.min(0.05, (ts - reelPreview.lastTs) / 1000);
    reelPreview.lastTs = ts;
    const D = state.reel.duration || 8;
    if (reelPreview.playing) {
      reelPreview.t = (reelPreview.t + dt) % D;
      reelNeedsDraw = true;
    }
    if (reelNeedsDraw) {
      reelNeedsDraw = false;
      drawReelPreviewFrame();
    }
    reelLoopRunning = true;
    requestAnimationFrame(reelLoop);
  }

  function bgPresetLabel(id) {
    const p = P.REEL_BG_PRESETS.find(function (x) { return x.id === id; });
    return p ? p.label : '딥 그린';
  }
  function bgPhotoLabel(id) {
    const p = P.REEL_BG_PHOTOS.find(function (x) { return x.id === id; });
    return p ? p.label : P.REEL_BG_PHOTOS[0].label;
  }
  function reelFieldInput(label, path, value, opts) {
    opts = opts || {};
    const ph = opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '';
    return '<div class="field"><label>' + esc(label) + '</label><input type="text" data-reel-path="' + path + '" value="' + esc(value) + '"' + ph + '></div>';
  }
  function renderReelForm() {
    const wrap = document.getElementById('reelForm');
    if (!wrap) return;
    const r = state.reel;
    const info = Reels.supportInfo();
    const presetHtml = P.REEL_PRESETS.map(function (p) {
      return '<button type="button" class="chip' + (state.reelPresetId === p.id ? ' is-active' : '') + '" data-reel-preset="' + p.id + '">' + esc(p.label) + '</button>';
    }).join('');
    const items = r.items || [];
    const listHtml = [0, 1, 2, 3, 4, 5].map(function (i) {
      return '<div class="list-input"><span class="list-no">' + (i + 1) + '</span><input type="text" data-reel-path="items.' + i + '" value="' + esc(items[i] || '') + '" placeholder="리스트 ' + (i + 1) + '"></div>';
    }).join('');
    const bgPhotoChoices = P.REEL_BG_PHOTOS.map(function (p) {
      return '<button type="button" class="choice' + ((r.bgKind === 'photo' && (r.bgPhoto || P.REEL_DEFAULT.bgPhoto) === p.id) ? ' is-active' : '') + '" data-reel="bgPhoto" data-value="' + p.id + '">' + esc(p.label) + '</button>';
    }).join('');
    const bgChoices = P.REEL_BG_PRESETS.map(function (p) {
      return '<button type="button" class="choice' + ((r.bgKind === 'preset' && r.bgPreset === p.id) ? ' is-active' : '') + '" data-reel="bgPreset" data-value="' + p.id + '">' + esc(p.label) + '</button>';
    }).join('');
    const bgLabel = r.bgKind === 'image' ? ('내 사진 · ' + (r.bgImageName || '업로드한 사진'))
      : r.bgKind === 'video' ? ('내 영상 · ' + (r.bgVideoName || '업로드한 영상'))
      : r.bgKind === 'photo' ? ('핀터 무드 사진 · ' + bgPhotoLabel(r.bgPhoto))
      : ('내장 그라데이션 · ' + bgPresetLabel(r.bgPreset));
    const durationHtml = [6, 8, 10].map(function (d) {
      return '<button type="button" class="choice' + (Number(r.duration) === d ? ' is-active' : '') + '" data-reel="duration" data-value="' + d + '">' + d + '초</button>';
    }).join('');
    const formatNote = info.supported
      ? (info.ext === 'mp4'
        ? '저장 형식: <b>MP4 (H.264) · 1080×1920 · 30fps</b> — 만든 영상은 바로 재생하고 내려받을 수 있어요.'
        : '저장 형식: <b>WebM · 1080×1920 · 30fps</b> — 이 브라우저는 MP4 대신 WebM으로 저장돼요. 인스타그램에 MP4가 필요하면 아이폰(Safari)에서 다시 저장하거나 편집 앱에서 변환해 주세요.')
      : '이 브라우저는 영상 녹화를 지원하지 않아요. 아래 <b>프레임 이미지 ZIP으로 저장</b>을 대신 이용해 주세요.';

    let html =
      '<div class="section-head"><span class="section-no">REELS · 1080 × 1920</span><h2>무드 릴스</h2>' +
      '<p>어두운 무드 배경 위에 제목과 1~6번 리스트를 얹은 세로 릴스를 만들어요.</p></div>' +
      '<div class="subhead">스타일</div>' +
      '<div class="choice-row">' +
        '<button type="button" class="choice' + (r.style !== 'slides' ? ' is-active' : '') + '" data-reel="style" data-value="mood">무드 리스트</button>' +
        '<button type="button" class="choice' + (r.style === 'slides' ? ' is-active' : '') + '" data-reel="style" data-value="slides">카드 슬라이드쇼</button>' +
      '</div>' +
      '<p class="hint">' + (r.style === 'slides'
        ? '카드뉴스 모드에서 만든 6장이 부드럽게 넘어가는 슬라이드쇼 릴스예요.'
        : '어두운 배경 위에 흰 박스 제목과 번호 리스트가 차례로 떠요.') + '</p>';

    if (r.style !== 'slides') {
      html +=
        '<div class="subhead">문구 프리셋</div>' +
        '<div class="chip-rail wrap" id="reelPresetRow" style="margin-bottom:14px">' + presetHtml + '</div>' +
        reelFieldInput('상단 흰 박스 제목', 'title', r.title, { placeholder: '2027년 살아남는 영어학원 기준 6가지' }) +
        '<div class="field"><label>번호 리스트 (1~6)</label>' +
          '<div class="list-inputs">' + listHtml + '</div>' +
          '<p class="hint">빈 줄은 건너뛰고 번호가 자동으로 매겨져요.</p>' +
        '</div>' +
        '<div class="field"><label>리스트 등장</label>' +
          '<div class="choice-row">' +
            '<button type="button" class="choice' + (r.reveal !== 'all' ? ' is-active' : '') + '" data-reel="reveal" data-value="seq">순차 등장</button>' +
            '<button type="button" class="choice' + (r.reveal === 'all' ? ' is-active' : '') + '" data-reel="reveal" data-value="all">한 번에</button>' +
          '</div>' +
        '</div>';
    } else {
      html +=
        '<div class="note-card">카드뉴스 모드에서 만든 6장이 그대로 슬라이드쇼로 들어가요. ' +
        '<button type="button" class="text-btn" data-action="go-cards">카드뉴스 편집 가기</button></div>';
    }

    html +=
      '<div class="section-head small"><h2>배경</h2></div>' +
      '<div class="subhead">핀터 무드 사진 (천천히 줌인)</div>' +
      '<div class="choice-row">' + bgPhotoChoices + '</div>' +
      '<div class="subhead">단색 그라데이션</div>' +
      '<div class="choice-row">' + bgChoices + '</div>' +
      '<div class="bg-upload-row">' +
        '<button class="btn btn-small btn-outline" type="button" data-action="pick-bg-image">배경 사진 올리기</button>' +
        '<button class="btn btn-small btn-outline" type="button" data-action="pick-bg-video">배경 영상 올리기</button>' +
        (r.bgKind !== 'preset' ? '<button class="text-btn" type="button" data-action="clear-bg">내장 배경으로 되돌리기</button>' : '') +
      '</div>' +
      '<p class="hint" style="margin-top:8px">지금 배경: <b style="font-weight:600;color:#5B5A54">' + esc(bgLabel) + '</b><br>사진·영상은 이 브라우저 안에서만 쓰여요. 배경 영상은 새로고침하면 다시 선택해야 해요.</p>' +
      '<div class="section-head small"><h2>길이</h2></div>' +
      '<div class="choice-row">' + durationHtml + '</div>' +
      '<div style="margin-top:14px">' + reelFieldInput('하단 워터마크 (선택)', 'watermark', r.watermark, { placeholder: '@ahyoung.notes' }) + '</div>' +
      '<div class="reel-format-note">' + formatNote + '</div>' +
      '<p class="privacy-note">카드뉴스 편집과 릴스 설정은 이 브라우저에만 자동 저장돼요. 모든 이미지·영상은 기기 안에서 만들어지고 서버로 보내지 않아요.</p>';
    wrap.innerHTML = html;
  }

  function applyReelPreset(id) {
    const p = P.REEL_PRESETS.find(function (x) { return x.id === id; });
    if (!p) return;
    state.reel.title = p.title;
    state.reel.items = p.items.slice();
    state.reelPresetId = id;
    state.reel.style = 'mood';
    reelPreview.t = 0;
    afterReelChange(true);
    renderReelForm();
    toast('릴스 문구 프리셋을 불러왔어요');
  }

  function bindReelFormEvents() {
    const wrap = document.getElementById('reelForm');
    wrap.addEventListener('click', function (e) {
      const presetBtn = e.target.closest('[data-reel-preset]');
      if (presetBtn) { applyReelPreset(presetBtn.dataset.reelPreset); return; }
      const el = e.target.closest('[data-reel]');
      if (el) {
        const key = el.dataset.reel, val = el.dataset.value;
        if (key === 'style') state.reel.style = val;
        else if (key === 'reveal') state.reel.reveal = val;
        else if (key === 'duration') state.reel.duration = Number(val);
        else if (key === 'bgPreset') { state.reel.bgKind = 'preset'; state.reel.bgPreset = val; state.reel.bgImage = null; state.reel.bgImageName = ''; stopReelVideo(); state.reel.bgVideoName = ''; }
        else if (key === 'bgPhoto') { state.reel.bgKind = 'photo'; state.reel.bgPhoto = val; state.reel.bgImage = null; state.reel.bgImageName = ''; stopReelVideo(); state.reel.bgVideoName = ''; state.reel.bgPreset = 'green'; }
        afterReelChange(true);
        renderReelForm();
        return;
      }
      const act = e.target.closest('[data-action]');
      if (act) {
        const a = act.dataset.action;
        if (a === 'go-cards') { setMode('cards'); return; }
        if (a === 'pick-bg-image') { const inp = document.getElementById('reelBgImageInput'); inp.value = ''; inp.click(); }
        else if (a === 'pick-bg-video') { const inp = document.getElementById('reelBgVideoInput'); inp.value = ''; inp.click(); }
        else if (a === 'clear-bg') {
          stopReelVideo();
          state.reel.bgKind = 'photo'; state.reel.bgPhoto = P.REEL_DEFAULT.bgPhoto; state.reel.bgPreset = P.REEL_DEFAULT.bgPreset;
          state.reel.bgImage = null; state.reel.bgImageName = ''; state.reel.bgVideoName = '';
          afterReelChange(true);
          renderReelForm();
        }
      }
    });
    wrap.addEventListener('input', function (e) {
      const t = e.target;
      if (!t.dataset || !t.dataset.reelPath) return;
      const path = t.dataset.reelPath;
      if (getByPath(state.reel, path) === t.value) return;
      setByPath(state.reel, path, t.value);
      if (path === 'title' || path.indexOf('items.') === 0) {
        state.reelPresetId = '';
        wrap.querySelectorAll('[data-reel-preset]').forEach(function (b) { b.classList.remove('is-active'); });
      }
      reelNeedsDraw = true;
      markReelEdited();
      updateReelControls();
      scheduleSave();
    });
  }

  /* ───────────── 릴스 녹화 · 저장 ───────────── */
  async function handleMakeReel() {
    if (reelRecording) return;
    const info = Reels.supportInfo();
    if (!info.supported) {
      setReelStatus('이 브라우저는 영상 녹화를 지원하지 않아요. “프레임 이미지 ZIP으로 저장”을 이용해 주세요.');
      toast('영상 녹화를 지원하지 않는 브라우저예요');
      return;
    }
    await fontsReady;
    await preloadImages();
    clearReelResult();
    if (state.reel.bgKind === 'video' && reelVideoEl) {
      try { reelVideoEl.currentTime = 0; await reelVideoEl.play(); } catch (e) { /* ignore */ }
    }
    reelRecording = true;
    reelRecordProgress = 0;
    reelPreview.playing = false;
    document.getElementById('reelFrame').classList.add('is-recording');
    const makeBtn = document.getElementById('btnReelMake');
    makeBtn.classList.add('is-busy');
    makeBtn.textContent = '영상 만드는 중…';
    document.getElementById('btnReelDownload').classList.add('is-disabled');
    setReelStatus('영상 생성 준비 중…');
    try {
      const res = await Reels.recordReel({
        canvas: document.getElementById('reelCanvas'),
        reel: state.reel,
        assets: getReelAssets(),
        getSlideCanvas: getSlideCanvas,
        extra: reelExtra(),
        onProgress: function (p, elapsed, total) {
          reelRecordProgress = p;
          const fill = document.getElementById('reelProgressFill');
          if (fill) fill.style.width = (p * 100).toFixed(1) + '%';
          const timeEl = document.getElementById('reelTime');
          if (timeEl) timeEl.textContent = fmtSec(elapsed) + ' / ' + fmtSec(total);
          setReelStatus('영상 생성 중… ' + elapsed.toFixed(1) + ' / ' + total.toFixed(0) + '초');
        }
      });
      const url = URL.createObjectURL(res.blob);
      currentReelResult = { url: url, blob: res.blob, ext: res.ext, mime: res.mime, duration: state.reel.duration };
      const dl = document.getElementById('btnReelDownload');
      dl.href = url;
      dl.download = 'ahyoungnotes_reel_' + state.reel.duration + 's.' + res.ext;
      dl.classList.remove('is-disabled');
      const vid = document.getElementById('reelVideo');
      vid.src = url;
      vid.load();
      document.getElementById('reelResult').hidden = false;
      document.getElementById('reelResultMeta').textContent =
        res.ext.toUpperCase() + ' · 1080×1920 · ' + state.reel.duration + '초 · ' + (res.blob.size / 1048576).toFixed(1) + 'MB — 바로 재생해 보고 내려받으세요.';
      setReelStatus('릴스 영상이 완성됐어요 (' + res.ext.toUpperCase() + ' · ' + (res.blob.size / 1048576).toFixed(1) + 'MB)');
      toast('릴스 영상이 완성됐어요!');
      setTimeout(function () { try { vid.play().catch(function () {}); } catch (e) { /* ignore */ } }, 60);
    } catch (err) {
      console.error(err);
      setReelStatus('영상을 만들지 못했어요: ' + (err && err.message ? err.message : '알 수 없는 오류'));
      toast('영상 생성을 다시 시도해 주세요');
    } finally {
      reelRecording = false;
      reelRecordProgress = 0;
      makeBtn.classList.remove('is-busy');
      makeBtn.textContent = '릴스 영상 생성';
      document.getElementById('reelFrame').classList.remove('is-recording');
      reelPreview.playing = true;
      reelPreview.lastTs = null;
      reelNeedsDraw = true;
      updateReelControls();
    }
  }

  async function exportReelFrames() {
    await fontsReady;
    await preloadImages();
    const D = state.reel.duration || 8;
    const N = 12;
    const btn = document.getElementById('btnReelFrames');
    if (btn.disabled) return;
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = '프레임 만드는 중…';
    if (state.reel.bgKind === 'video' && reelVideoEl) {
      try { reelVideoEl.currentTime = 0; await reelVideoEl.play(); } catch (e) { /* ignore */ }
    }
    try {
      const c = document.createElement('canvas');
      c.width = 1080; c.height = 1920;
      const ctx = c.getContext('2d');
      const entries = [];
      for (let i = 0; i < N; i++) {
        const t = (D - 0.001) * i / (N - 1);
        Reels.drawFrame(ctx, state.reel, getReelAssets(), t, getSlideCanvas, reelExtra());
        const blob = await canvasToBlob(c, 'image/jpeg', 0.9);
        entries.push({ name: 'reel_frame_' + String(i + 1).padStart(2, '0') + '.jpg', data: new Uint8Array(await blob.arrayBuffer()) });
      }
      const zip = makeZip(entries);
      downloadBlob(zip, 'ahyoungnotes_reel_frames_' + N + '_' + D + 's.zip');
      toast('프레임 이미지 ' + N + '장을 ZIP으로 저장했어요');
    } catch (err) {
      console.error(err);
      toast('프레임 저장에 실패했어요');
    } finally {
      btn.disabled = false;
      btn.textContent = old;
      reelNeedsDraw = true;
    }
  }

  /* ───────────── 모드 전환 · 초기화 ───────────── */
  function applyModeUI(mode) {
    document.querySelectorAll('.mode-btn').forEach(function (b) {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.getElementById('cardToolbar').hidden = mode !== 'cards';
    document.getElementById('cardsLayout').hidden = mode !== 'cards';
    document.getElementById('reelsLayout').hidden = mode !== 'reels';
    var studioLayout = document.getElementById('studioLayout');
    if (studioLayout) studioLayout.hidden = mode !== 'studio';
  }
  function setMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode;
    applyModeUI(mode);
    if (mode === 'reels') {
      reelPreview.lastTs = null;
      reelPreview.playing = true;
      reelNeedsDraw = true;
      preloadImages().then(function () { invalidateSlideCache(); reelNeedsDraw = true; });
      updateReelControls();
      startReelLoop();
    } else if (mode === 'cards') {
      requestRender();
    }
    scheduleSave();
  }
  function resetAll() {
    const ok = window.confirm('처음 상태로 되돌릴까요? 지금까지 편집한 카드뉴스와 릴스 설정이 모두 사라져요.');
    if (!ok) return;
    try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignore */ }
    stopReelVideo();
    clearReelResult();
    const d = defaultState();
    Object.assign(state, d);
    state.reel = clone(P.REEL_DEFAULT);
    applyModeUI(state.mode);
    buildTemplateRail();
    renderTabsState();
    renderForm();
    renderReelForm();
    updateThumbActive();
    invalidateSlideCache();
    drawCurrentCard();
    drawThumbs();
    updateReelControls();
    reelPreview.lastTs = null;
    reelNeedsDraw = true;
    setReelStatus(defaultReelStatus());
    setSaveFlag('초기화됨');
    toast('처음 상태로 되돌렸어요');
    if (state.mode === 'reels') startReelLoop();
  }

  /* ───────────── 전역 버튼 ───────────── */
  function bindGlobalButtons() {
    document.querySelectorAll('.mode-btn').forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.dataset.mode); });
    });
    document.getElementById('resetBtn').addEventListener('click', resetAll);
    const resetFoot = document.getElementById('resetBtnFoot');
    if (resetFoot) resetFoot.addEventListener('click', resetAll);
    document.getElementById('btnSaveOne').addEventListener('click', function () { exportOnePng(state.activeSlide); });
    document.getElementById('btnSaveZip').addEventListener('click', exportAllZip);
    document.getElementById('btnCaptionCopy').addEventListener('click', copyCaption);
    document.getElementById('btnReelPlay').addEventListener('click', function () {
      reelPreview.playing = !reelPreview.playing;
      reelPreview.lastTs = null;
      reelNeedsDraw = true;
      updateReelControls();
    });
    document.getElementById('btnReelMake').addEventListener('click', handleMakeReel);
    document.getElementById('btnReelFrames').addEventListener('click', exportReelFrames);
    const dl = document.getElementById('btnReelDownload');
    dl.addEventListener('click', function (e) { if (dl.classList.contains('is-disabled') || !dl.getAttribute('href')) e.preventDefault(); });
    window.addEventListener('beforeunload', function () { if (saveTimer) { clearTimeout(saveTimer); doSave(); } });
  }

  /* ───────────── 시작 ───────────── */
  async function init() {
    loadState();
    buildTemplateRail();
    buildThumbs();
    buildTabs();
    bindGlobalButtons();
    bindFormEvents();
    bindReelFormEvents();
    bindFileInputs();
    applyModeUI(state.mode);
    renderTabsState();
    renderForm();
    renderReelForm();
    updateThumbActive();
    updateReelControls();
    setReelStatus(defaultReelStatus());
    preloadImages();
    await fontsReady;
    invalidateSlideCache();
    drawCurrentCard();
    drawThumbs();
    if (state.mode === 'reels') {
      startReelLoop();
    }
    window.addEventListener('load', function () { drawThumbs(); });
    document.body.classList.add('is-ready');
  }

  /* 테스트·디버그용 최소 훅 (UI에는 노출되지 않음) */
  window.StudioApp = {
    state: state,
    setReelTime: function (t) { reelPreview.playing = false; reelPreview.t = t; reelNeedsDraw = true; drawReelPreviewFrame(); updateReelControls(); },
    getSlideCanvas: getSlideCanvas,
    renderCardToCanvas: renderCardToCanvas,
    getImage: getImage
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
