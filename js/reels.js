/* @ahyoung.notes 콘텐츠 스튜디오 — 무드 릴스 렌더러 & MediaRecorder 녹화 (1080×1920) */
(function () {
  'use strict';

  const W = 1080, H = 1920;
  const R = window.StudioRenderer;
  const T = R.text, U = R.util;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

  /* ─────────── 노이즈 그레인 (한 번만 생성) ─────────── */
  let noiseCanvas = null;
  function getNoise() {
    if (noiseCanvas) return noiseCanvas;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(256, 256);
    let seed = 20261220;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = Math.floor((seed / 4294967296) * 255);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    noiseCanvas = c;
    return c;
  }

  /* ─────────── 배경 ─────────── */
  function drawBuiltinBg(ctx, preset) {
    let g;
    if (preset === 'charcoal') {
      g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#25292D');
      g.addColorStop(0.55, '#131517');
      g.addColorStop(1, '#090A0B');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      let rg = ctx.createRadialGradient(250, 330, 0, 250, 330, 840);
      rg.addColorStop(0, 'rgba(255,240,220,.15)');
      rg.addColorStop(0.5, 'rgba(255,240,220,.05)');
      rg.addColorStop(1, 'rgba(255,240,220,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      rg = ctx.createRadialGradient(880, 1620, 0, 880, 1620, 700);
      rg.addColorStop(0, 'rgba(140,150,160,.11)');
      rg.addColorStop(1, 'rgba(140,150,160,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    } else if (preset === 'warm') {
      g = ctx.createLinearGradient(0, 0, W * 0.7, H);
      g.addColorStop(0, '#36251B');
      g.addColorStop(0.55, '#1D130D');
      g.addColorStop(1, '#0D0806');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      let rg = ctx.createRadialGradient(540, 480, 0, 540, 480, 900);
      rg.addColorStop(0, 'rgba(233,183,163,.20)');
      rg.addColorStop(0.55, 'rgba(233,183,163,.06)');
      rg.addColorStop(1, 'rgba(233,183,163,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      rg = ctx.createRadialGradient(160, 1740, 0, 160, 1740, 720);
      rg.addColorStop(0, 'rgba(190,82,54,.14)');
      rg.addColorStop(1, 'rgba(190,82,54,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    } else {
      g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#1D2C24');
      g.addColorStop(0.52, '#111A16');
      g.addColorStop(1, '#0A100D');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      let rg = ctx.createRadialGradient(780, 380, 0, 780, 380, 860);
      rg.addColorStop(0, 'rgba(196,214,190,.22)');
      rg.addColorStop(0.55, 'rgba(196,214,190,.06)');
      rg.addColorStop(1, 'rgba(196,214,190,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      rg = ctx.createRadialGradient(110, 1780, 0, 110, 1780, 780);
      rg.addColorStop(0, 'rgba(46,90,66,.45)');
      rg.addColorStop(1, 'rgba(46,90,66,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      // 은은한 빛줄기
      ctx.save();
      const beam = ctx.createLinearGradient(200, 0, 760, 0);
      beam.addColorStop(0, 'rgba(243,240,232,0)');
      beam.addColorStop(0.5, 'rgba(243,240,232,.055)');
      beam.addColorStop(1, 'rgba(243,240,232,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(60, -50); ctx.lineTo(360, -50); ctx.lineTo(820, H + 50); ctx.lineTo(460, H + 50);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(430, -50); ctx.lineTo(560, -50); ctx.lineTo(1020, H + 50); ctx.lineTo(840, H + 50);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.5, H * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.42)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // grain
    const noise = getNoise();
    const pat = ctx.createPattern(noise, 'repeat');
    if (pat) {
      ctx.save();
      ctx.globalAlpha = 0.07;
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function mediaSize(media) {
    if (!media) return { w: 0, h: 0 };
    return { w: media.videoWidth || media.naturalWidth || media.width || 0, h: media.videoHeight || media.naturalHeight || media.height || 0 };
  }

  function drawMediaCover(ctx, media, x, y, w, h, posY, zoom) {
    const s0 = mediaSize(media);
    if (!s0.w || !s0.h) return false;
    const s = Math.max(w / s0.w, h / s0.h) * (zoom || 1);
    const dw = s0.w * s, dh = s0.h * s;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) * (posY === undefined ? 0.5 : posY);
    ctx.drawImage(media, dx, dy, dw, dh);
    return true;
  }

  function drawBackground(ctx, reel, assets, t) {
    let drew = false;
    if (reel.bgKind === 'video' && assets.bgVideo && assets.bgVideo.readyState >= 2 && assets.bgVideo.videoWidth) {
      drew = drawMediaCover(ctx, assets.bgVideo, 0, 0, W, H, 0.5, 1);
    } else if ((reel.bgKind === 'image' || reel.bgKind === 'photo') && assets.bgImage && assets.bgImage.complete && assets.bgImage.naturalWidth) {
      const D = Math.max(1, reel.duration || 8);
      const zoom = 1.07 + 0.07 * clamp((t || 0) / D, 0, 1);
      drew = drawMediaCover(ctx, assets.bgImage, 0, 0, W, H, 0.5, zoom);
    }
    if (!drew) {
      drawBuiltinBg(ctx, reel.bgPreset || 'green');
      return false;
    }
    return true;
  }

  function drawMoodOverlay(ctx, isMedia) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (isMedia) {
      g.addColorStop(0, 'rgba(5,8,6,.34)');
      g.addColorStop(0.45, 'rgba(5,8,6,.38)');
      g.addColorStop(1, 'rgba(5,8,6,.62)');
    } else {
      g.addColorStop(0, 'rgba(5,8,6,.08)');
      g.addColorStop(0.45, 'rgba(5,8,6,.16)');
      g.addColorStop(1, 'rgba(5,8,6,.42)');
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.24, W / 2, H * 0.5, H * 0.74);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, isMedia ? 'rgba(0,0,0,.46)' : 'rgba(0,0,0,.30)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  /* ─────────── 스타일 1 · 무드 리스트 ─────────── */
  function drawMood(ctx, reel, assets, t, D) {
    const isMedia = drawBackground(ctx, reel, assets, t);
    drawMoodOverlay(ctx, isMedia);

    /* 상단 흰 박스 제목 */
    const titleText = String(reel.title || '').trim();
    let titleBoxBottom = 280;
    if (titleText) {
      let ts = 62, tO, tLay, single = false;
      for (; ts >= 46; ts -= 2) {
        tO = { size: ts, weight: 800, boldWeight: 800, family: 'sans', lineHeight: 1.3, trackingEm: -0.02, maxWidth: 860 };
        tLay = T.layoutRich(ctx, titleText, tO);
        if (tLay.lines.length === 1) { single = true; break; }
      }
      if (!single) {
        ts = 58;
        tO = { size: ts, weight: 800, boldWeight: 800, family: 'sans', lineHeight: 1.3, trackingEm: -0.02, maxWidth: 820 };
        tLay = T.layoutRich(ctx, titleText, tO);
        if (tLay.lines.length > 3) tLay = T.truncateLayout(tLay, tLay.lineHeight * 3);
      }
      const padX = 36, padY = 26;
      let maxLineW = 0;
      tLay.lines.forEach(function (l) { maxLineW = Math.max(maxLineW, l.width); });
      const boxW = Math.min(940, maxLineW + padX * 2);
      const boxH = tLay.height + padY * 2;
      const bx = (W - boxW) / 2;
      const topBase = 280;
      const ap = clamp((t - 0.05) / 0.5, 0, 1);
      const e = easeOutCubic(ap);
      const by = topBase + (1 - e) * 24;
      titleBoxBottom = topBase + boxH;

      ctx.save();
      ctx.globalAlpha = e;
      ctx.shadowColor = 'rgba(0,0,0,.30)';
      ctx.shadowBlur = 34; ctx.shadowOffsetY = 12;
      U.rr(ctx, bx, by, boxW, boxH, 6);
      ctx.fillStyle = '#F7F5F0';
      ctx.fill();
      ctx.restore();

      if (e > 0.001) {
        ctx.save();
        ctx.globalAlpha = e;
        T.drawRich(ctx, tLay, bx + boxW / 2, by + padY, Object.assign({}, tO, { color: '#141618', align: 'center' }));
        ctx.restore();
      }
    }

    /* 1~6 번호 리스트 */
    const items = (reel.items || []).map(function (s) { return String(s || '').trim(); }).filter(Boolean).slice(0, 6);
    if (items.length) {
      const listTop = Math.max(640, titleBoxBottom + 66);
      const listX = 132;
      const bottomLimit = 1620;
      const maxH = bottomLimit - listTop;

      let chosen = null;
      for (let s = 1; s >= 0.6; s -= 0.03) {
        const size = 44 * s;
        const lhMul = 1.45;
        const gap = 34 * s;
        T.setFont(ctx, 800, size, 'sans');
        let maxNumW = 0;
        items.forEach(function (_, i) { maxNumW = Math.max(maxNumW, ctx.measureText((i + 1) + '.').width); });
        const numGap = 18 * s;
        const textX = listX + maxNumW + numGap;
        const textMaxW = W - 96 - textX;
        const iO = { size: size, weight: 800, boldWeight: 800, family: 'sans', lineHeight: lhMul, trackingEm: -0.01, maxWidth: textMaxW };
        const lays = items.map(function (it) {
          const lay = T.layoutRich(ctx, it, iO);
          if (lay.lines.length > 2) T.truncateLayout(lay, lay.lineHeight * 2);
          return lay;
        });
        let totalH = 0;
        lays.forEach(function (l, i) { totalH += l.height + (i < lays.length - 1 ? gap : 0); });
        chosen = { s: s, size: size, gap: gap, maxNumW: maxNumW, numGap: numGap, textX: textX, iO: iO, lays: lays, totalH: totalH };
        if (totalH <= maxH) break;
      }
      if (chosen && chosen.totalH > maxH) {
        // 공간이 정말 부족하면 작은 글씨에 간격을 줄여 다시 계산
        const s = 0.6;
        const size = 44 * s, gap = 12;
        T.setFont(ctx, 800, size, 'sans');
        let maxNumW = 0;
        items.forEach(function (_, i) { maxNumW = Math.max(maxNumW, ctx.measureText((i + 1) + '.').width); });
        const numGap = 18 * s;
        const textX = listX + maxNumW + numGap;
        const textMaxW = W - 96 - textX;
        const iO = { size: size, weight: 800, boldWeight: 800, family: 'sans', lineHeight: 1.38, trackingEm: -0.01, maxWidth: textMaxW };
        let lays = items.map(function (it) {
          const lay = T.layoutRich(ctx, it, iO);
          if (lay.lines.length > 2) T.truncateLayout(lay, lay.lineHeight * 2);
          return lay;
        });
        let totalH = 0;
        lays.forEach(function (l, i) { totalH += l.height + (i < lays.length - 1 ? gap : 0); });
        while (totalH > maxH && lays.length > 1) {
          lays = lays.slice(0, -1);
          totalH = 0;
          lays.forEach(function (l, i) { totalH += l.height + (i < lays.length - 1 ? gap : 0); });
        }
        chosen = { s: s, size: size, gap: gap, maxNumW: maxNumW, numGap: numGap, textX: textX, iO: iO, lays: lays, totalH: totalH };
      }

      const n = chosen.lays.length;
      const stagger = Math.min(1.0, Math.max(0.42, (D - 2.8) / Math.max(1, n)));
      let y = listTop;
      for (let i = 0; i < n; i++) {
        const lay = chosen.lays[i];
        let ap;
        if (reel.reveal === 'all') ap = clamp((t - 0.25) / 0.5, 0, 1);
        else ap = clamp((t - (0.5 + i * stagger)) / 0.42, 0, 1);
        if (ap > 0) {
          const e = easeOutCubic(ap);
          const dy = (1 - e) * 20;
          ctx.save();
          ctx.globalAlpha = e;
          T.drawText(ctx, (i + 1) + '.', listX, y + dy + lay.lineHeight / 2, {
            size: chosen.size, weight: 800, family: 'sans', color: '#FFFFFF', trackingEm: -0.01
          });
          lay.lines.forEach(function (ln, li) {
            if (!ln.chars.length) return;
            const cy = y + dy + li * lay.lineHeight + lay.lineHeight / 2;
            T.drawChars(ctx, ln.chars, chosen.textX, cy, Object.assign({}, chosen.iO, {
              color: '#FFFFFF', boldColor: '#FFFFFF',
              shadow: { color: 'rgba(0,0,0,.55)', blur: 16, oy: 4 }
            }));
          });
          ctx.restore();
        }
        y += lay.height + chosen.gap;
      }
    }

    /* 하단 워터마크 */
    const wm = String(reel.watermark || '').trim();
    if (wm) {
      const cy = 1772, size = 28, tr = 0.08;
      T.setFont(ctx, 600, size, 'sans');
      const tw = T.measure(ctx, wm, tr, size);
      const total = 14 + 14 + tw;
      const sx = (W - total) / 2;
      ctx.save();
      ctx.globalAlpha = 0.74;
      ctx.fillStyle = '#E9B7A3';
      ctx.beginPath(); ctx.arc(sx + 7, cy, 7, 0, Math.PI * 2); ctx.fill();
      T.drawText(ctx, wm, sx + 28, cy, { size: size, weight: 600, family: 'sans', color: 'rgba(243,240,232,.92)', trackingEm: tr });
      ctx.restore();
    }
  }

  /* ─────────── 스타일 2 · 카드 슬라이드쇼 ─────────── */
  function drawSlides(ctx, reel, assets, t, D, getSlideCanvas, extra) {
    drawBackground(ctx, reel, assets, t);
    // 배경 위 어두운 레이어 (카드가 떠 보이도록)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(5,8,6,.42)');
    g.addColorStop(0.5, 'rgba(5,8,6,.56)');
    g.addColorStop(1, 'rgba(5,8,6,.68)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 상단 브랜드
    const brand = String((extra && extra.brand) || '@ahyoung.notes').trim();
    if (brand) {
      const cy = 150, size = 29, tr = 0.08;
      T.setFont(ctx, 600, size, 'sans');
      const tw = T.measure(ctx, brand, tr, size);
      const total = 14 + 13 + tw;
      const sx = (W - total) / 2;
      ctx.fillStyle = '#E9B7A3';
      ctx.beginPath(); ctx.arc(sx + 7, cy, 7, 0, Math.PI * 2); ctx.fill();
      T.drawText(ctx, brand, sx + 27, cy, { size: size, weight: 600, family: 'sans', color: 'rgba(243,240,232,.92)', trackingEm: tr });
    }

    const seg = D / 6;
    const tt = clamp(t, 0, D - 0.0005);
    const k = Math.min(5, Math.floor(tt / seg));
    const local = tt - k * seg;
    const trans = Math.min(0.55, seg * 0.55);
    const p = k === 0 ? 1 : clamp(local / trans, 0, 1);
    const e = easeOutCubic(p);

    function drawCard(canvas, alpha, offsetY) {
      if (!canvas) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(0, offsetY);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.50)';
      ctx.shadowBlur = 60; ctx.shadowOffsetY = 24;
      U.rr(ctx, 0, 285, 1080, 1350, 44);
      ctx.fillStyle = '#F7F5F0';
      ctx.fill();
      ctx.restore();
      ctx.save();
      U.rr(ctx, 0, 285, 1080, 1350, 44);
      ctx.clip();
      ctx.drawImage(canvas, 0, 285, 1080, 1350);
      ctx.restore();
      U.rr(ctx, 0.5, 285.5, 1079, 1349, 44);
      ctx.strokeStyle = 'rgba(243,240,232,.10)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    if (k > 0) drawCard(getSlideCanvas(k - 1), 1, 0);
    drawCard(getSlideCanvas(k), k === 0 ? 1 : e, (1 - e) * 44);

    // 페이지 점
    const dotCy = 1742, spacing = 28;
    const startX = W / 2 - (5 * spacing) / 2;
    for (let i = 0; i < 6; i++) {
      const active = i === k;
      ctx.beginPath();
      ctx.arc(startX + i * spacing, dotCy, active ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#E9B7A3' : 'rgba(243,240,232,.30)';
      ctx.fill();
    }

    const wm = String(reel.watermark || '').trim();
    if (wm) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      T.drawText(ctx, wm, W / 2, 1812, { size: 24, weight: 600, family: 'sans', color: 'rgba(243,240,232,.92)', trackingEm: 0.08, align: 'center' });
      ctx.restore();
    }
  }

  function drawFrame(ctx, reel, assets, t, getSlideCanvas, extra) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const D = reel.duration || 8;
    if (reel.style === 'slides') drawSlides(ctx, reel, assets, t, D, getSlideCanvas, extra);
    else drawMood(ctx, reel, assets, t, D, extra);
    ctx.restore();
  }

  /* ─────────── 녹화 ─────────── */
  function pickRecorderMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4;codecs=avc1.640028',
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    for (const m of candidates) {
      try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) { /* ignore */ }
    }
    return '';
  }

  function supportInfo() {
    const hasCanvasStream = typeof HTMLCanvasElement !== 'undefined' &&
      typeof HTMLCanvasElement.prototype.captureStream === 'function';
    const hasRecorder = typeof MediaRecorder !== 'undefined';
    const mime = hasRecorder ? pickRecorderMime() : '';
    const ext = mime.indexOf('video/mp4') === 0 ? 'mp4' : (mime ? 'webm' : '');
    return { supported: hasCanvasStream && hasRecorder && !!mime, mime: mime, ext: ext, label: ext ? ext.toUpperCase() : '' };
  }

  function recordReel(opts) {
    const canvas = opts.canvas;
    const reel = opts.reel;
    const assets = opts.assets;
    const getSlideCanvas = opts.getSlideCanvas;
    const extra = opts.extra;
    const onProgress = opts.onProgress;

    return new Promise(function (resolve, reject) {
      const info = supportInfo();
      if (!info.supported) {
        reject(new Error('이 브라우저에서는 영상 녹화를 지원하지 않아요. 프레임 이미지 ZIP을 대신 저장해 주세요.'));
        return;
      }
      let stream, rec;
      try {
        stream = canvas.captureStream(30);
        rec = new MediaRecorder(stream, { mimeType: info.mime, videoBitsPerSecond: 10 * 1000 * 1000 });
      } catch (err) {
        reject(new Error('영상 녹화를 시작하지 못했어요: ' + (err && err.message ? err.message : err)));
        return;
      }
      const chunks = [];
      let finished = false;
      function cleanup() {
        try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) { /* ignore */ }
      }
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onerror = function (e) {
        if (!finished) { finished = true; cleanup(); reject(e && e.error ? e.error : new Error('녹화 중 오류가 났어요.')); }
      };
      rec.onstop = function () {
        if (finished) return;
        finished = true;
        cleanup();
        const blob = new Blob(chunks, { type: info.mime.split(';')[0] });
        resolve({ blob: blob, mime: info.mime, ext: info.ext });
      };

      const ctx = canvas.getContext('2d');
      const D = reel.duration || 8;
      let t0 = 0;
      try { rec.start(200); } catch (err) { cleanup(); reject(err); return; }
      t0 = performance.now();

      function tick() {
        if (finished) return;
        const elapsed = (performance.now() - t0) / 1000;
        const t = Math.min(elapsed, D);
        try { drawFrame(ctx, reel, assets, t, getSlideCanvas, extra); } catch (err) { /* draw error */ }
        if (onProgress) onProgress(clamp(elapsed / D, 0, 1), Math.min(elapsed, D), D);
        if (elapsed >= D + 0.18) {
          try { rec.stop(); } catch (err) { if (!finished) { finished = true; cleanup(); reject(err); } }
          return;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  window.StudioReels = {
    W: W, H: H,
    drawFrame: drawFrame,
    drawBuiltinBg: drawBuiltinBg,
    supportInfo: supportInfo,
    recordReel: recordReel
  };
})();
