/* @ahyoung.notes 콘텐츠 스튜디오 — 에디토리얼 카드뉴스 Canvas 렌더러 (1080×1350 × 6장)
   deliverables/instagram-cards-14yr-ep1 의 핀터 에디토리얼 디자인을 Canvas 엔진으로 옮긴 것. */
(function () {
  'use strict';

  const W = 1080, H = 1350;
  const PAD_X = 84, PAD_TOP = 64, PAD_BOTTOM = 50;
  const TOPBAR_BORDER_Y = 109;   // 64 + 25 + 20
  const FOOTER_BORDER_Y = 1260;
  const MAIN_TOP = 109, MAIN_BOTTOM = 1260;

  const COL = {
    paper: '#F7F5F0', paper2: '#FCFBF7', ink: '#18181B', inkSoft: '#3C3C42', muted: '#76766F',
    line: '#DDD8CC', line2: '#E6E2D8', green: '#2E4A3B', greenDeep: '#1E3328', greenSoft: '#E7EDE6',
    sage: '#C6D5C8', terra: '#BE5236', terraSoft: '#F3E3DC', terraLight: '#E9B7A3',
    dark: '#161A17', cream: '#F3F0E8', phone: '#242A26'
  };

  const FF = {
    sans: "'Pretendard', sans-serif",
    serif: "'Fraunces', serif",
    myeongjo: "'NanumMyeongjo', serif",
    inter: "'Inter', 'Pretendard', sans-serif",
    emoji: "'Apple Color Emoji', 'Noto Color Emoji', 'Segoe UI Emoji', sans-serif"
  };

  /* ───────────────────────── 텍스트 유틸 ───────────────────────── */
  function setFont(ctx, weight, size, family) {
    ctx.font = weight + ' ' + size + 'px ' + (FF[family] || family || FF.sans);
  }

  function measure(ctx, text, trackingEm, size) {
    const tr = (trackingEm || 0) * size;
    if (!tr) return ctx.measureText(text).width;
    let w = 0;
    for (const ch of text) w += ctx.measureText(ch).width + tr;
    return Math.max(0, w - tr);
  }

  function drawText(ctx, text, x, y, o) {
    if (text === undefined || text === null || text === '') return 0;
    const str = String(text);
    const size = o.size;
    const tr = (o.trackingEm || 0) * size;
    setFont(ctx, o.weight || 400, size, o.family || 'sans');
    const w = measure(ctx, str, o.trackingEm || 0, size);
    let sx = x;
    if (o.align === 'center') sx = x - w / 2;
    else if (o.align === 'right') sx = x - w;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.fillStyle = o.color || COL.ink;
    ctx.textBaseline = o.baseline || 'middle';
    ctx.textAlign = 'left';
    if (!tr) {
      ctx.fillText(str, sx, y);
    } else {
      let cx = sx;
      for (const ch of str) {
        ctx.fillText(ch, cx, y);
        cx += ctx.measureText(ch).width + tr;
      }
    }
    ctx.restore();
    return w;
  }

  function fitSingleLine(ctx, text, o, maxWidth, minSize) {
    let str = String(text === undefined || text === null ? '' : text);
    const weight = o.weight || 400, family = o.family || 'sans', trEm = o.trackingEm || 0;
    let size = o.size;
    const minS = Math.max(6, minSize || 12);
    while (size > minS) {
      setFont(ctx, weight, size, family);
      if (measure(ctx, str, trEm, size) <= maxWidth) {
        return { size: size, text: str, width: measure(ctx, str, trEm, size) };
      }
      size -= 1;
    }
    size = minS;
    setFont(ctx, weight, size, family);
    if (measure(ctx, str, trEm, size) <= maxWidth) {
      return { size: size, text: str, width: measure(ctx, str, trEm, size) };
    }
    let cut = str;
    while (cut.length > 1 && measure(ctx, cut + '…', trEm, size) > maxWidth) cut = cut.slice(0, -1);
    const finalStr = cut + '…';
    return { size: size, text: finalStr, width: measure(ctx, finalStr, trEm, size) };
  }

  /* ───────────────────────── 리치 텍스트 (줄바꿈 · **굵게**) ───────────────────────── */
  function parseRich(text) {
    const paras = String(text === undefined || text === null ? '' : text).replace(/\r/g, '').split('\n');
    return paras.map(function (p) {
      const chars = [];
      let bold = false;
      for (let i = 0; i < p.length; i++) {
        if (p[i] === '*' && p[i + 1] === '*') { bold = !bold; i++; continue; }
        chars.push({ ch: p[i], bold: bold });
      }
      return chars;
    });
  }

  function layoutRich(ctx, text, o) {
    const size = o.size;
    const lh = size * (o.lineHeight || 1.5);
    const family = o.family || 'sans';
    const weight = o.weight || 400;
    const boldWeight = o.boldWeight || 600;
    const trEm = o.trackingEm || 0;
    const tr = trEm * size;
    const maxW = o.maxWidth || (W - PAD_X * 2);
    const firstReduce = o.firstLineOffset || 0;

    const paragraphs = parseRich(text);
    const lines = [];

    function setW(c) { setFont(ctx, c.bold ? boldWeight : weight, size, family); }
    function charsWidth(chars) {
      if (!chars.length) return 0;
      let w = 0;
      for (const c of chars) {
        setW(c);
        w += ctx.measureText(c.ch).width + tr;
      }
      return w - tr;
    }

    for (const pchars of paragraphs) {
      if (!pchars.length) { lines.push({ chars: [], width: 0, blank: true }); continue; }
      const words = [];
      let cur = [];
      for (const c of pchars) {
        if (c.ch === ' ' || c.ch === '\t') {
          if (cur.length) { words.push(cur); cur = []; }
        } else cur.push(c);
      }
      if (cur.length) words.push(cur);
      if (!words.length) { lines.push({ chars: [], width: 0, blank: true }); continue; }

      function capW() { return lines.length === 0 ? maxW - firstReduce : maxW; }
      let lineChars = [];

      for (const word of words) {
        const cand = lineChars.length
          ? lineChars.concat([{ ch: ' ', bold: false, space: true }], word)
          : word.slice();
        if (charsWidth(cand) <= capW()) { lineChars = cand; continue; }
        if (lineChars.length) {
          lines.push({ chars: lineChars, width: charsWidth(lineChars) });
          lineChars = [];
        }
        if (charsWidth(word) <= capW()) {
          lineChars = word.slice();
        } else {
          for (const c of word) {
            const cand2 = lineChars.concat([c]);
            if (lineChars.length && charsWidth(cand2) > capW()) {
              lines.push({ chars: lineChars, width: charsWidth(lineChars) });
              lineChars = [c];
            } else lineChars = cand2;
          }
        }
      }
      if (lineChars.length) lines.push({ chars: lineChars, width: charsWidth(lineChars) });
    }

    return { lines: lines, lineHeight: lh, size: size, height: lines.length * lh, trackingPx: tr };
  }

  function truncateLayout(layout, maxHeight) {
    const keep = Math.max(0, Math.floor(maxHeight / layout.lineHeight + 1e-6));
    if (layout.lines.length > keep) {
      layout.lines = layout.lines.slice(0, keep);
      layout.height = layout.lines.length * layout.lineHeight;
    }
    return layout;
  }

  function drawChars(ctx, chars, sx, cy, o) {
    if (!chars.length) return;
    const size = o.size;
    const tr = (o.trackingEm || 0) * size;
    const weight = o.weight || 400, boldWeight = o.boldWeight || 600;
    const family = o.family || 'sans';
    const color = o.color || COL.ink;
    const boldColor = o.boldColor || color;
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    if (o.shadow) {
      ctx.shadowColor = o.shadow.color || 'rgba(0,0,0,.5)';
      ctx.shadowBlur = o.shadow.blur || 12;
      ctx.shadowOffsetY = o.shadow.oy || 0;
    }
    if (!tr) {
      let i = 0, cx = sx;
      while (i < chars.length) {
        const bold = chars[i].bold;
        let s = '';
        while (i < chars.length && chars[i].bold === bold) { s += chars[i].ch; i++; }
        setFont(ctx, bold ? boldWeight : weight, size, family);
        ctx.fillStyle = bold ? boldColor : color;
        ctx.fillText(s, cx, cy);
        if (o.shadow) { ctx.shadowColor = 'transparent'; }
        cx += ctx.measureText(s).width;
      }
    } else {
      let cx = sx;
      for (const c of chars) {
        setFont(ctx, c.bold ? boldWeight : weight, size, family);
        ctx.fillStyle = c.bold ? boldColor : color;
        ctx.fillText(c.ch, cx, cy);
        if (o.shadow) { ctx.shadowColor = 'transparent'; }
        cx += ctx.measureText(c.ch).width + tr;
      }
    }
    ctx.restore();
  }

  function drawRich(ctx, layout, x, yTop, o) {
    const lh = layout.lineHeight;
    const align = o.align || 'left';
    const merged = Object.assign({}, o, { size: layout.size });
    layout.lines.forEach(function (ln, i) {
      if (!ln.chars.length) return;
      const cy = yTop + i * lh + lh / 2 + (o.dy || 0);
      let sx = x;
      if (align === 'center') sx = x - ln.width / 2;
      else if (align === 'right') sx = x - ln.width;
      drawChars(ctx, ln.chars, sx, cy, merged);
    });
    return yTop + layout.height;
  }

  /* ───────────────────────── 도형·이미지 유틸 ───────────────────────── */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fillBg(ctx, color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, W, H);
  }

  function drawImageCover(ctx, img, x, y, w, h, posY) {
    const iw = img.naturalWidth || img.width || 0;
    const ih = img.naturalHeight || img.height || 0;
    if (!iw || !ih) return;
    const s = Math.max(w / iw, h / ih);
    const dw = iw * s, dh = ih * s;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) * (posY === undefined ? 0 : posY);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function drawEmoji(ctx, emoji, cx, cy, size) {
    const str = String(emoji || '').trim() || '•';
    ctx.save();
    ctx.font = Math.round(size) + 'px ' + FF.emoji;
    const w = ctx.measureText(str).width;
    const s = w > size * 1.5 ? (size * 1.5 / w) : 1;
    ctx.font = Math.round(size * s) + 'px ' + FF.emoji;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COL.ink;
    ctx.fillText(str, cx, cy + 1);
    ctx.restore();
  }

  /* ───────────────────────── 공통 바 ───────────────────────── */
  function drawTopbar(ctx, page, data, dark) {
    const brand = String(data.brand || '').trim();
    const cy = PAD_TOP + 13;
    if (brand) {
      const bFit = fitSingleLine(ctx, brand, { size: 21, weight: 600, trackingEm: 0.055 }, 440, 13);
      ctx.fillStyle = dark ? COL.terraLight : COL.terra;
      ctx.beginPath(); ctx.arc(PAD_X + 4.5, cy, 4.5, 0, Math.PI * 2); ctx.fill();
      drawText(ctx, bFit.text, PAD_X + 21, cy, { size: bFit.size, weight: 600, family: 'sans', color: dark ? COL.cream : COL.ink, trackingEm: 0.055 });
    }
    if (page === 1) {
      const prefix = 'OPERATING NOTES · VOL. ';
      const vol = String(data.vol || '01').trim() || '01';
      const colorMuted = dark ? 'rgba(243,240,232,.58)' : COL.muted;
      const colorBold = dark ? COL.cream : COL.ink;
      let size = 19, tr = 0.14;
      setFont(ctx, 500, size, 'inter');
      let pw = measure(ctx, prefix, tr, size);
      let vw = measure(ctx, vol, tr, size);
      let total = pw + tr * size + vw;
      if (total > 520) {
        const k = 520 / total;
        size = Math.max(10, size * k);
        setFont(ctx, 500, size, 'inter');
        pw = measure(ctx, prefix, tr, size);
        vw = measure(ctx, vol, tr, size);
        total = pw + tr * size + vw;
      }
      const sx = W - PAD_X - total;
      drawText(ctx, prefix, sx, cy, { size: size, weight: 500, family: 'inter', color: colorMuted, trackingEm: tr });
      drawText(ctx, vol, sx + pw + tr * size, cy, { size: size, weight: 500, family: 'inter', color: colorBold, trackingEm: tr });
    } else {
      drawPageIndicator(ctx, page, W - PAD_X, cy, dark);
    }
    ctx.fillStyle = dark ? 'rgba(243,240,232,.16)' : COL.line;
    ctx.fillRect(PAD_X, TOPBAR_BORDER_Y - 0.5, W - PAD_X * 2, 1);
  }

  function drawPageIndicator(ctx, page, rightX, cy, dark) {
    const size = 17, tr = 0.1;
    const cur = String(page).padStart(2, '0');
    const rest = ' / 06';
    setFont(ctx, 400, size, 'inter');
    const wA = measure(ctx, cur, tr, size);
    const wB = measure(ctx, rest, tr, size);
    const total = wA + tr * size + wB;
    const sx = rightX - total;
    drawText(ctx, cur, sx, cy, { size: size, weight: 500, family: 'inter', color: dark ? COL.cream : COL.ink, trackingEm: tr });
    drawText(ctx, rest, sx + wA + tr * size, cy, { size: size, weight: 400, family: 'inter', color: dark ? 'rgba(243,240,232,.6)' : COL.muted, trackingEm: tr });
    return total;
  }

  function drawFooter(ctx, page, data, dark, isCover) {
    ctx.fillStyle = dark ? 'rgba(243,240,232,.16)' : COL.line;
    ctx.fillRect(PAD_X, FOOTER_BORDER_Y + 0.5, W - PAD_X * 2, 1);
    const cy = FOOTER_BORDER_Y + 30;
    if (isCover) {
      const sw = 'SWIPE';
      const size = 21, tr = 0.2;
      setFont(ctx, 700, size, 'sans');
      const w = measure(ctx, sw, tr, size);
      drawText(ctx, sw, PAD_X, cy, { size: size, weight: 700, family: 'sans', color: dark ? COL.cream : COL.ink, trackingEm: tr });
      drawText(ctx, '→', PAD_X + w + 14, cy, { size: 26, weight: 700, family: 'sans', color: COL.terra });
    } else {
      const series = String(data.seriesLine || '').trim();
      if (series) {
        const fit = fitSingleLine(ctx, series, { size: 18, weight: 400, trackingEm: 0.045 }, 720, 11);
        drawText(ctx, fit.text, PAD_X, cy, { size: fit.size, weight: 400, family: 'sans', color: dark ? 'rgba(243,240,232,.6)' : COL.muted, trackingEm: 0.045 });
      }
    }
    drawPageIndicator(ctx, page, W - PAD_X, cy, dark);
  }

  /* ───────────────────────── 1 · 표지 ───────────────────────── */
  function drawCover(ctx, data) {
    fillBg(ctx, COL.paper);
    const cover = data.cover || {};
    const innerTop = MAIN_TOP + 54;       // 163
    const indexH = 75;
    const indexTop = MAIN_BOTTOM - indexH; // 1185

    // ghost number
    const ghost = String(cover.ghost || '').trim();
    if (ghost) {
      let gs = 470;
      setFont(ctx, 600, gs, 'serif');
      let gw = measure(ctx, ghost, -0.04, gs);
      if (gw > 640) gs = gs * 640 / gw;
      drawText(ctx, ghost, W + 38, MAIN_TOP + 120 + gs / 2, {
        size: gs, weight: 600, family: 'serif', color: '#ECE8DE', trackingEm: -0.04, align: 'right', baseline: 'middle'
      });
    }

    drawTopbar(ctx, 1, data, false);
    drawFooter(ctx, 1, data, false, true);

    // pill tag
    const tag = String(cover.tag || '').trim();
    let pillBottom = innerTop;
    if (tag) {
      const maxTagW = W - PAD_X * 2 - (22 + 8 + 12 + 26) - 8;
      const fit = fitSingleLine(ctx, tag, { size: 24, weight: 500, trackingEm: 0.01 }, maxTagW, 15);
      const boxH = 55;
      const boxW = 22 + 8 + 12 + fit.width + 26;
      const bx = PAD_X, by = innerTop;
      ctx.save();
      rr(ctx, bx, by, boxW, boxH, boxH / 2);
      ctx.fillStyle = 'rgba(252,251,247,.78)'; ctx.fill();
      ctx.strokeStyle = '#CFC9BC'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
      ctx.fillStyle = COL.terra;
      ctx.beginPath(); ctx.arc(bx + 22 + 4, by + boxH / 2, 4, 0, Math.PI * 2); ctx.fill();
      drawText(ctx, fit.text, bx + 42, by + boxH / 2 + 1, { size: fit.size, weight: 500, family: 'sans', color: COL.inkSoft, trackingEm: 0.01 });
      pillBottom = by + boxH;
    }

    const titleTop = pillBottom + 82;
    const avail = indexTop - titleTop - 10;
    const title = String(cover.title || '');
    const sub = String(cover.sub || '');
    const quote = String(cover.quote || '').trim();
    const ep = String(cover.ep || '').trim();

    function tryLayout(s) {
      const tO = { size: 96 * s, weight: 800, boldWeight: 800, family: 'sans', lineHeight: 1.24, trackingEm: -0.04, maxWidth: W - PAD_X * 2 };
      const tLay = layoutRich(ctx, title, tO);
      let epW = 0, epSize = 54 * s;
      if (ep) {
        setFont(ctx, 800, epSize, 'sans');
        epW = measure(ctx, ep, 0, epSize);
      }
      const lastLine = tLay.lines[tLay.lines.length - 1];
      const epOk = !ep || !lastLine || (lastLine.width + 10 + epW <= W - PAD_X * 2);
      const sO = { size: 39 * s, weight: 500, boldWeight: 600, family: 'sans', lineHeight: 1.56, trackingEm: -0.015, maxWidth: 905 };
      const sLay = sub.trim() ? layoutRich(ctx, sub, sO) : null;
      const qO = { size: 40 * s, weight: 400, boldWeight: 700, family: 'myeongjo', lineHeight: 1.64, trackingEm: -0.025, maxWidth: 880 };
      const qLay = quote ? layoutRich(ctx, quote, qO) : null;
      const h = tLay.height + 42 + 8 + 32 + (sLay ? sLay.height : 0) + (qLay ? 70 + 25 + qLay.height : 0);
      return { s: s, tO: tO, tLay: tLay, sO: sO, sLay: sLay, qO: qO, qLay: qLay, epW: epW, epSize: epSize, h: h, fits: h <= avail && epOk && tLay.lines.length <= 4 };
    }

    let L = null;
    for (let s = 1; s >= 0.55; s -= 0.03) {
      const c = tryLayout(s);
      if (c.fits) { L = c; break; }
    }
    if (!L) {
      L = tryLayout(0.55);
      if (L.tLay.lines.length > 4) {
        L.tLay.lines = L.tLay.lines.slice(0, 4);
        L.tLay.height = L.tLay.lines.length * L.tLay.lineHeight;
      }
      if (L.qLay && L.tLay.height + 42 + 8 + 32 + (L.sLay ? L.sLay.height : 0) + 70 + 25 + L.qLay.height > avail) L.qLay = null;
      if (L.sLay && L.tLay.height + 42 + 8 + 32 + L.sLay.height > avail) {
        L.sLay = truncateLayout(L.sLay, Math.max(L.sLay.lineHeight, avail - L.tLay.height - 42 - 8 - 32));
      }
    }

    // title
    let y = titleTop;
    drawRich(ctx, L.tLay, PAD_X, y, Object.assign({}, L.tO, { color: COL.ink }));
    if (ep && L.tLay.lines.length) {
      const lastIdx = L.tLay.lines.length - 1;
      const lastLine = L.tLay.lines[lastIdx];
      const cy = y + lastIdx * L.tLay.lineHeight + L.tLay.lineHeight / 2;
      drawText(ctx, ep, PAD_X + lastLine.width + 10, cy - 1.5 * L.s, { size: L.epSize, weight: 800, family: 'sans', color: COL.terra, trackingEm: -0.01 });
    }
    y += L.tLay.height;
    // bar
    y += 42;
    ctx.fillStyle = COL.terra;
    rr(ctx, PAD_X, y, 86, 8, 2); ctx.fill();
    y += 8 + 32;
    // sub
    if (L.sLay) {
      drawRich(ctx, L.sLay, PAD_X, y, Object.assign({}, L.sO, { color: COL.inkSoft }));
      y += L.sLay.height;
    }
    // quote
    if (L.qLay) {
      y += 70;
      ctx.fillStyle = '#B9B3A5';
      ctx.fillRect(PAD_X, y, 40, 1);
      y += 25;
      drawRich(ctx, L.qLay, PAD_X, y, Object.assign({}, L.qO, { color: '#4D4D52' }));
    }

    // index row
    ctx.fillStyle = COL.ink;
    ctx.fillRect(PAD_X, indexTop, W - PAD_X * 2, 1);
    const colW = (W - PAD_X * 2) / 3;
    const itemCy = indexTop + 22 + 15;
    ctx.fillStyle = COL.line;
    ctx.fillRect(PAD_X + colW, indexTop, 1, indexH);
    ctx.fillRect(PAD_X + colW * 2, indexTop, 1, indexH);
    for (let i = 0; i < 3; i++) {
      const kw = String((cover.keywords && cover.keywords[i]) || '').trim();
      let x = PAD_X + i * colW + (i > 0 ? 26 : 0);
      const numW = drawText(ctx, '0' + (i + 1), x, itemCy, { size: 27, weight: 600, family: 'serif', color: COL.terra, trackingEm: 0.01 });
      x += numW + 14;
      if (kw) {
        const maxW = colW - (i > 0 ? 26 : 0) - (numW + 14) - 8;
        const fit = fitSingleLine(ctx, kw, { size: 24, weight: 600, trackingEm: -0.01 }, maxW, 13);
        drawText(ctx, fit.text, x, itemCy, { size: fit.size, weight: 600, family: 'sans', color: COL.ink, trackingEm: -0.01 });
      }
    }
  }

  /* ───────────────────────── 2~4 · 01 / 02 / 03 카드 ───────────────────────── */
  function drawXMark(ctx, cx, cy, r) {
    ctx.fillStyle = COL.terraSoft;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    const d = 9.4;
    ctx.strokeStyle = COL.terra;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx + d, cy + d);
    ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx - d, cy + d);
    ctx.stroke();
  }

  function drawCategory(ctx, card, cy, rightX) {
    const en = String(card.en || '').trim();
    const ko = String(card.ko || '').trim();
    if (!en && !ko) return;
    const gap = 14;
    let enFit = en ? fitSingleLine(ctx, en, { size: 25, weight: 600, family: 'serif', trackingEm: 0.11 }, 430, 12) : null;
    let koFit = ko ? fitSingleLine(ctx, ko, { size: 22, weight: 600, trackingEm: 0.06 }, 380, 12) : null;
    let total = (enFit ? enFit.width : 0) + (koFit ? koFit.width : 0) + (enFit && koFit ? gap : 0);
    if (total > 580) {
      const k = 580 / total;
      if (enFit) enFit = fitSingleLine(ctx, en, { size: Math.max(12, Math.floor(enFit.size * k)), weight: 600, family: 'serif', trackingEm: 0.11 }, 430, 10);
      if (koFit) koFit = fitSingleLine(ctx, ko, { size: Math.max(12, Math.floor(koFit.size * k)), weight: 600, trackingEm: 0.06 }, 380, 10);
      total = (enFit ? enFit.width : 0) + (koFit ? koFit.width : 0) + (enFit && koFit ? gap : 0);
    }
    let x = rightX - total;
    if (enFit) {
      drawText(ctx, enFit.text, x, cy, { size: enFit.size, weight: 600, family: 'serif', color: COL.terra, trackingEm: 0.11 });
      x += enFit.width + gap;
    }
    if (koFit) {
      drawText(ctx, koFit.text, x, cy, { size: koFit.size, weight: 600, family: 'sans', color: COL.inkSoft, trackingEm: 0.06 });
    }
  }

  function drawHabit(ctx, ci, data) {
    const card = (data.cards && data.cards[ci]) || {};
    fillBg(ctx, COL.paper);
    drawTopbar(ctx, ci + 2, data, false);
    drawFooter(ctx, ci + 2, data, false, false);

    const top = MAIN_TOP + 42; // 151
    const numStr = '0' + (ci + 1);
    const numW = drawText(ctx, numStr, PAD_X, top + 46, { size: 112, weight: 600, family: 'serif', color: COL.green, trackingEm: -0.02 });
    drawText(ctx, '/ 03', PAD_X + numW + 14, top + 77, { size: 29, weight: 400, family: 'inter', color: COL.muted, trackingEm: 0.02 });
    drawCategory(ctx, card, top + 70, W - PAD_X);

    const ruleY = top + 92 + 22; // 265
    ctx.fillStyle = COL.line;
    ctx.fillRect(PAD_X, ruleY, W - PAD_X * 2, 1);

    const blockTop = ruleY + 58; // 323
    drawXMark(ctx, PAD_X + 31, blockTop + 31, 31);
    const blockStart = blockTop + 62 + 22; // 407

    const point = String(card.point || '').trim();
    const boxW = W - PAD_X * 2;
    const solPadX = 50, solPadTop = 42, solPadBottom = 44, labelBlockH = 24 + 16, arrowW = 46;
    let sol = null;
    if (point) {
      const maxTextH = 190;
      let chosen = null;
      for (let s = 1; s >= 0.58; s -= 0.03) {
        const o = { size: 38 * s, weight: 600, boldWeight: 700, family: 'sans', lineHeight: 1.55, trackingEm: -0.015, maxWidth: boxW - solPadX * 2, firstLineOffset: arrowW };
        const lay = layoutRich(ctx, point, o);
        if (lay.height <= maxTextH) { chosen = { o: o, lay: lay }; break; }
      }
      if (!chosen) {
        const o = { size: 38 * 0.58, weight: 600, boldWeight: 700, family: 'sans', lineHeight: 1.55, trackingEm: -0.015, maxWidth: boxW - solPadX * 2, firstLineOffset: arrowW };
        const lay = truncateLayout(layoutRich(ctx, point, o), maxTextH);
        chosen = { o: o, lay: lay };
      }
      const boxH = solPadTop + labelBlockH + chosen.lay.height + solPadBottom;
      sol = {
        o: chosen.o, lay: chosen.lay, boxH: boxH, boxTop: MAIN_BOTTOM - boxH, boxW: boxW,
        solPadX: solPadX, solPadTop: solPadTop, labelBlockH: labelBlockH, arrowW: arrowW
      };
    }

    const title = String(card.title || '');
    const body = String(card.body || '');
    const availBottom = (sol ? sol.boxTop : MAIN_BOTTOM) - 36;
    const available = availBottom - blockStart;

    let chosen = null;
    for (let s = 1; s >= 0.5; s -= 0.03) {
      const tO = { size: 76 * s, weight: 800, boldWeight: 800, family: 'sans', lineHeight: 1.27, trackingEm: -0.035, maxWidth: 912 };
      const tLay = layoutRich(ctx, title, tO);
      const bO = { size: 39 * s, weight: 400, boldWeight: 600, family: 'sans', lineHeight: 1.72, trackingEm: -0.012, maxWidth: 905 };
      const bLay = body.trim() ? layoutRich(ctx, body, bO) : null;
      const bodyGap = bLay ? 46 * s : 0;
      const total = tLay.height + bodyGap + (bLay ? bLay.height : 0);
      if (total <= available) { chosen = { tO: tO, tLay: tLay, bO: bO, bLay: bLay, bodyGap: bodyGap }; break; }
    }
    if (!chosen) {
      const s = 0.5;
      const tO = { size: 76 * s, weight: 800, boldWeight: 800, family: 'sans', lineHeight: 1.27, trackingEm: -0.035, maxWidth: 912 };
      let tLay = layoutRich(ctx, title, tO);
      const bO = { size: 39 * s, weight: 400, boldWeight: 600, family: 'sans', lineHeight: 1.72, trackingEm: -0.012, maxWidth: 905 };
      let bLay = body.trim() ? layoutRich(ctx, body, bO) : null;
      const bodyGap = bLay ? 46 * s : 0;
      const budget = Math.max(0, available - bodyGap);
      tLay = truncateLayout(tLay, Math.floor(budget * 0.62));
      if (bLay) bLay = truncateLayout(bLay, Math.max(0, budget - tLay.height));
      chosen = { tO: tO, tLay: tLay, bO: bO, bLay: bLay, bodyGap: bodyGap };
    }

    let y = blockStart;
    drawRich(ctx, chosen.tLay, PAD_X, y, Object.assign({}, chosen.tO, { color: COL.ink }));
    y += chosen.tLay.height;
    if (chosen.bLay) {
      y += chosen.bodyGap;
      drawRich(ctx, chosen.bLay, PAD_X, y, Object.assign({}, chosen.bO, { color: COL.inkSoft, boldColor: COL.ink }));
    }

    if (sol) {
      const x = PAD_X, sy = sol.boxTop, sw = sol.boxW, sh = sol.boxH;
      ctx.save();
      rr(ctx, x, sy, sw, sh, 28);
      ctx.fillStyle = COL.green; ctx.fill();
      ctx.save();
      rr(ctx, x, sy, sw, sh, 28); ctx.clip();
      ctx.strokeStyle = 'rgba(243,240,232,.16)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + sw - 29, sy + 29, 75, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.restore();

      const lx = x + sol.solPadX;
      const labelCy = sy + sol.solPadTop + 12;
      ctx.fillStyle = COL.sage;
      ctx.fillRect(lx, labelCy - 1, 22, 2);
      drawText(ctx, '대신, 이렇게', lx + 22 + 12, labelCy, { size: 20, weight: 600, family: 'sans', color: COL.sage, trackingEm: 0.18 });

      const textTop = sy + sol.solPadTop + sol.labelBlockH;
      const firstCy = textTop + sol.lay.lineHeight / 2;
      drawText(ctx, '→', lx, firstCy, { size: sol.o.size, weight: 700, family: 'sans', color: COL.terraLight });
      sol.lay.lines.forEach(function (ln, i) {
        if (!ln.chars.length) return;
        const cy = textTop + i * sol.lay.lineHeight + sol.lay.lineHeight / 2;
        const sx = lx + (i === 0 ? sol.arrowW : 0);
        drawChars(ctx, ln.chars, sx, cy, Object.assign({}, sol.o, { color: COL.cream, boldColor: COL.cream }));
      });
    }
  }

  /* ───────────────────────── 5 · 결론 (다크) ───────────────────────── */
  function drawPhone(ctx, x, y, img, label, dotColor) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.38)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 32;
    rr(ctx, x, y, 356, 662, 46); ctx.fillStyle = COL.phone; ctx.fill();
    ctx.restore();
    rr(ctx, x, y, 356, 662, 46); ctx.strokeStyle = 'rgba(243,240,232,.18)'; ctx.lineWidth = 1; ctx.stroke();

    ctx.save();
    rr(ctx, x + 9, y + 9, 338, 644, 37); ctx.clip();
    ctx.fillStyle = COL.paper; ctx.fillRect(x + 9, y + 9, 338, 644);
    if (img && img.complete && img.naturalWidth) drawImageCover(ctx, img, x + 9, y + 9, 338, 644, 0);
    ctx.restore();

    if (label) {
      const cy = y + 662 + 18 + 13;
      const fit = fitSingleLine(ctx, label, { size: 21, weight: 500, trackingEm: 0.02 }, 338, 12);
      const dotR = 3.5, dotGap = 10;
      const total = dotR * 2 + dotGap + fit.width;
      const sx = x + 178 - total / 2;
      ctx.fillStyle = dotColor;
      ctx.beginPath(); ctx.arc(sx + dotR, cy, dotR, 0, Math.PI * 2); ctx.fill();
      drawText(ctx, fit.text, sx + dotR * 2 + dotGap, cy, { size: fit.size, weight: 500, family: 'sans', color: 'rgba(243,240,232,.8)', trackingEm: 0.02 });
    }
  }

  function drawConclusion(ctx, data, getImage) {
    fillBg(ctx, COL.dark);
    const c = data.conclusion || {};
    drawTopbar(ctx, 5, data, true);
    drawFooter(ctx, 5, data, true, false);

    const kTop = MAIN_TOP + 42; // 151
    const kCy = kTop + 15;
    const kSize = 25, kTr = 0.2;
    setFont(ctx, 600, kSize, 'serif');
    const kw = measure(ctx, 'CONCLUSION', kTr, kSize);
    drawText(ctx, 'CONCLUSION', PAD_X, kCy, { size: kSize, weight: 600, family: 'serif', color: COL.terraLight, trackingEm: kTr });
    ctx.fillStyle = 'rgba(233,183,163,.6)';
    ctx.fillRect(PAD_X + kw + 14, kCy, 44, 1);

    const tag = String(c.tag || '').trim();
    if (tag) {
      const fit = fitSingleLine(ctx, tag, { size: 18, weight: 500, trackingEm: 0.08 }, 380, 12);
      const pillH = 40, dotW = 7, dotGap = 9, padX = 18;
      const pillW = padX + dotW + dotGap + fit.width + padX;
      const px = W - PAD_X - pillW, py = kTop - 2;
      ctx.save();
      rr(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.strokeStyle = 'rgba(243,240,232,.28)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
      ctx.fillStyle = COL.sage;
      ctx.beginPath(); ctx.arc(px + padX + dotW / 2, py + pillH / 2, dotW / 2, 0, Math.PI * 2); ctx.fill();
      drawText(ctx, fit.text, px + padX + dotW + dotGap, py + pillH / 2, { size: fit.size, weight: 500, family: 'sans', color: 'rgba(243,240,232,.82)', trackingEm: 0.08 });
    }

    const images = (c.images || []).filter(function (im) { return im && im.src; }).slice(0, 2);
    const hasImages = images.length > 0;
    const titleTop = kTop + 40 + 26; // 217
    const title = String(c.title || '');
    const sub = String(c.sub || '');
    const phoneH = 662, labelBlockH = 18 + 27, marginTop = 42;
    const maxTitleBottom = hasImages ? (MAIN_BOTTOM - 8 - (phoneH + labelBlockH) - marginTop) : (MAIN_BOTTOM - 16);
    const available = maxTitleBottom - titleTop; // 286 when images

    let chosen = null;
    let lastResort = null;
    for (let s = 1; s >= 0.5; s -= 0.03) {
      const tO = { size: 69 * s, weight: 700, boldWeight: 700, family: 'sans', lineHeight: 1.3, trackingEm: -0.03, maxWidth: 912 };
      const tLay = layoutRich(ctx, title, tO);
      const sO = { size: 30 * s, weight: 400, boldWeight: 600, family: 'sans', lineHeight: 1.5, trackingEm: -0.008, maxWidth: 912 };
      const sLay = sub.trim() ? layoutRich(ctx, sub, sO) : null;
      const total = tLay.height + (sLay ? 20 * s + sLay.height : 0);
      lastResort = { s: s, tO: tO, tLay: tLay, sO: sO, sLay: sLay };
      if (total <= available) { chosen = lastResort; break; }
    }
    if (!chosen) {
      chosen = lastResort;
      chosen.tLay = truncateLayout(chosen.tLay, Math.floor(available * 0.64));
      if (chosen.sLay) chosen.sLay = truncateLayout(chosen.sLay, Math.max(0, available - chosen.tLay.height - 20 * 0.5));
    }

    const blockH = chosen.tLay.height + (chosen.sLay ? 20 * chosen.s + chosen.sLay.height : 0);
    let y = titleTop;
    if (!hasImages) y = titleTop + Math.max(0, (available - blockH) * 0.42);

    drawRich(ctx, chosen.tLay, PAD_X, y, Object.assign({}, chosen.tO, { color: COL.cream }));
    y += chosen.tLay.height;
    if (chosen.sLay) {
      y += 20 * chosen.s;
      drawRich(ctx, chosen.sLay, PAD_X, y, Object.assign({}, chosen.sO, { color: 'rgba(243,240,232,.7)' }));
      y += chosen.sLay.height;
    }

    if (hasImages) {
      const phonesTop = y + marginTop;
      const n = images.length;
      const totalW = n * 356 + (n - 1) * 44;
      const startX = (W - totalW) / 2;
      images.forEach(function (im, i) {
        const img = getImage ? getImage(im.src) : null;
        const px = startX + i * (356 + 44);
        drawPhone(ctx, px, phonesTop, img, String(im.label || '').trim(), i === 0 ? COL.terraLight : COL.sage);
      });
    }
  }

  /* ───────────────────────── 6 · CTA ───────────────────────── */
  function drawCTA(ctx, data) {
    fillBg(ctx, COL.paper);
    drawTopbar(ctx, 6, data, false);
    drawFooter(ctx, 6, data, false, false);
    const cta = data.cta || {};

    const kTop = MAIN_TOP + 42, kCy = kTop + 15;
    const ks = 25, ktr = 0.2;
    setFont(ctx, 600, ks, 'serif');
    const kw = measure(ctx, 'START HERE', ktr, ks);
    drawText(ctx, 'START HERE', PAD_X, kCy, { size: ks, weight: 600, family: 'serif', color: COL.green, trackingEm: ktr });
    ctx.fillStyle = 'rgba(46,74,59,.35)';
    ctx.fillRect(PAD_X + kw + 14, kCy, 44, 1);

    const title = String(cta.title || '');
    const titleTop = kTop + 30 + 22; // 203
    const url = String(cta.url || '').trim();
    const urlBlockH = 18 + 26;
    const btnH = 98;
    const btnBottom = MAIN_BOTTOM - urlBlockH; // 1216
    const btnTop = btnBottom - btnH;           // 1118

    let tChosen = null;
    for (let s = 1; s >= 0.55; s -= 0.03) {
      const tO = { size: 76 * s, weight: 800, boldWeight: 800, family: 'sans', lineHeight: 1.28, trackingEm: -0.035, maxWidth: 912 };
      const tLay = layoutRich(ctx, title, tO);
      if (tLay.height <= 230 && tLay.lines.length <= 3) { tChosen = { s: s, tO: tO, tLay: tLay }; break; }
    }
    if (!tChosen) {
      const s = 0.55;
      const tO = { size: 76 * s, weight: 800, boldWeight: 800, family: 'sans', lineHeight: 1.28, trackingEm: -0.035, maxWidth: 912 };
      const tLay = truncateLayout(layoutRich(ctx, title, tO), 230);
      tChosen = { s: s, tO: tO, tLay: tLay };
    }
    drawRich(ctx, tChosen.tLay, PAD_X, titleTop, Object.assign({}, tChosen.tO, { color: COL.ink }));
    const cardsTop = titleTop + tChosen.tLay.height + 52;
    const cardsAvail = btnTop - 16 - cardsTop;

    const products = (cta.products || []).filter(function (p) { return p && (p.name || p.badge || p.desc); }).slice(0, 3);
    const compact = products.length >= 3;
    const cardW = W - PAD_X * 2;
    const cardGap = compact ? 20 : 24;

    function layoutCard(p, s) {
      const padX = compact ? 42 : 46;
      const padY = (compact ? 28 : 38) * (0.55 + 0.45 * s);
      const emojiBox = (compact ? 52 : 58) * s;
      const nameBase = (compact ? 40 : 44) * s;
      const badgeBase = (compact ? 21 : 24) * s;
      const badgePadX = compact ? 18 : 22, badgePadY = compact ? 8 : 10;
      const descBase = (compact ? 28 : 33) * s;
      const rowGap = compact ? 10 : 12, colGap = 14;
      const descIndent = emojiBox + colGap;
      const innerW = cardW - padX * 2;

      const badgeText = String(p.badge || '').trim();
      let badge = null;
      if (badgeText) {
        const bFit = fitSingleLine(ctx, badgeText, { size: badgeBase, weight: 700, trackingEm: -0.01 }, innerW * 0.46, 11);
        badge = { text: bFit.text, size: bFit.size, width: bFit.width + badgePadX * 2, height: bFit.size * 1.25 + badgePadY * 2 };
      }
      const nameMax = innerW - emojiBox - colGap - (badge ? badge.width + 14 : 0);
      const nameFit = fitSingleLine(ctx, String(p.name || ''), { size: nameBase, weight: 800, trackingEm: -0.025 }, Math.max(56, nameMax), 13);

      const desc = String(p.desc || '').trim();
      const dO = { size: descBase, weight: 400, boldWeight: 600, family: 'sans', lineHeight: compact ? 1.45 : 1.5, trackingEm: -0.012, maxWidth: innerW - descIndent };
      let dLay = desc ? layoutRich(ctx, desc, dO) : null;
      if (dLay && dLay.lines.length > 2) {
        for (let ds = 0.94; ds >= 0.6; ds -= 0.04) {
          const o2 = Object.assign({}, dO, { size: descBase * ds });
          const dd = layoutRich(ctx, desc, o2);
          if (dd.lines.length <= 2) { dO.size = descBase * ds; dLay = dd; break; }
        }
        if (dLay.lines.length > 2) dLay = truncateLayout(dLay, dLay.lineHeight * 2);
      }
      const cardH = padY * 2 + emojiBox + (dLay ? rowGap + dLay.height : 0);
      return { p: p, padX: padX, padY: padY, emojiBox: emojiBox, nameFit: nameFit, badge: badge, badgePadX: badgePadX, badgePadY: badgePadY, dO: dO, dLay: dLay, rowGap: rowGap, colGap: colGap, descIndent: descIndent, cardH: cardH };
    }

    let chosenCards = null;
    for (let s = 1; s >= 0.66; s -= 0.03) {
      const layouts = products.map(function (p) { return layoutCard(p, s); });
      const total = layouts.reduce(function (a, b) { return a + b.cardH; }, 0) + Math.max(0, layouts.length - 1) * cardGap;
      if (total <= cardsAvail) { chosenCards = layouts; break; }
    }
    if (!chosenCards) {
      const layouts = products.map(function (p) { return layoutCard(p, 0.66); });
      let total = layouts.reduce(function (a, b) { return a + b.cardH; }, 0) + Math.max(0, layouts.length - 1) * cardGap;
      let guard = 0;
      while (total > cardsAvail && guard++ < 12) {
        let trimmed = false;
        for (const L of layouts) {
          if (L.dLay && L.dLay.lines.length) {
            L.dLay.lines.pop();
            L.dLay.height = L.dLay.lines.length * L.dLay.lineHeight;
            if (!L.dLay.lines.length) L.dLay = null;
            L.cardH = L.padY * 2 + L.emojiBox + (L.dLay ? L.rowGap + L.dLay.height : 0);
            trimmed = true;
            break;
          }
        }
        if (!trimmed) break;
        total = layouts.reduce(function (a, b) { return a + b.cardH; }, 0) + Math.max(0, layouts.length - 1) * cardGap;
      }
      chosenCards = layouts;
    }

    let cy = cardsTop;
    chosenCards.forEach(function (L) {
      const p = L.p, cx = PAD_X, top = cy, h = L.cardH;
      const highlight = p.tone === 'terra';
      ctx.save();
      rr(ctx, cx, top, cardW, h, 28);
      ctx.fillStyle = highlight ? '#FEFCF8' : COL.paper2; ctx.fill();
      ctx.strokeStyle = highlight ? 'rgba(190,82,54,.45)' : '#E0DBD0'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();

      const ex = cx + L.padX, ey = top + L.padY, eb = L.emojiBox;
      ctx.save();
      rr(ctx, ex, ey, eb, eb, eb * 0.29);
      ctx.fillStyle = '#F0ECE1'; ctx.fill();
      ctx.strokeStyle = '#E4DFD2'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
      drawEmoji(ctx, p.emoji, ex + eb / 2, ey + eb / 2, eb * 0.58);

      drawText(ctx, L.nameFit.text, ex + eb + L.colGap, ey + eb / 2 + 1, { size: L.nameFit.size, weight: 800, family: 'sans', color: COL.ink, trackingEm: -0.025 });

      if (L.badge) {
        const bx = cx + cardW - L.padX - L.badge.width;
        const by = ey + eb / 2 - L.badge.height / 2;
        const tone = p.tone === 'terra' ? COL.terra : (p.tone === 'ink' ? COL.ink : COL.green);
        ctx.save();
        rr(ctx, bx, by, L.badge.width, L.badge.height, L.badge.height / 2);
        ctx.fillStyle = tone; ctx.fill();
        ctx.restore();
        drawText(ctx, L.badge.text, bx + L.badgePadX, by + L.badge.height / 2 + 1, { size: L.badge.size, weight: 700, family: 'sans', color: COL.cream, trackingEm: -0.01 });
      }
      if (L.dLay) {
        drawRich(ctx, L.dLay, cx + L.padX + L.descIndent, top + L.padY + eb + L.rowGap, Object.assign({}, L.dO, { color: COL.inkSoft, boldColor: COL.ink }));
      }
      cy += h + cardGap;
    });

    // button
    ctx.save();
    rr(ctx, PAD_X, btnTop, cardW, btnH, btnH / 2);
    ctx.fillStyle = COL.ink; ctx.fill();
    ctx.restore();
    const btnText = String(cta.button || '').trim();
    if (btnText) {
      const arrow = '→', arrowSize = 32;
      setFont(ctx, 700, arrowSize, 'sans');
      const arrowW = measure(ctx, arrow, 0, arrowSize);
      const gap = 14;
      const maxTW = cardW - 100 - arrowW - gap;
      const fit = fitSingleLine(ctx, btnText, { size: 31, weight: 600, trackingEm: -0.015 }, maxTW, 14);
      const total = fit.width + gap + arrowW;
      const sx = (W - total) / 2;
      drawText(ctx, fit.text, sx, btnTop + btnH / 2 + 1, { size: fit.size, weight: 600, family: 'sans', color: COL.paper, trackingEm: -0.015 });
      drawText(ctx, arrow, sx + fit.width + gap, btnTop + btnH / 2, { size: arrowSize, weight: 700, family: 'sans', color: COL.terraLight });
    }

    // url
    if (url) {
      const urlCy = btnBottom + 18 + 13;
      const size = 21, tr = 0.05;
      const slash = url.indexOf('/');
      let part1 = url, part2 = '';
      if (slash > -1 && slash < url.length - 1) { part1 = url.slice(0, slash + 1); part2 = url.slice(slash + 1); }
      setFont(ctx, 400, size, 'inter');
      const w1 = measure(ctx, part1, tr, size);
      const w2 = part2 ? measure(ctx, part2, tr, size) : 0;
      const total = w1 + (part2 ? tr * size + w2 : 0);
      if (total <= cardW) {
        const sx = (W - total) / 2;
        drawText(ctx, part1, sx, urlCy, { size: size, weight: 400, family: 'inter', color: COL.muted, trackingEm: tr });
        if (part2) drawText(ctx, part2, sx + w1 + tr * size, urlCy, { size: size, weight: 500, family: 'inter', color: COL.inkSoft, trackingEm: tr });
      } else {
        const fit = fitSingleLine(ctx, url, { size: size, weight: 500, family: 'inter', trackingEm: tr }, cardW, 12);
        drawText(ctx, fit.text, W / 2, urlCy, { size: fit.size, weight: 500, family: 'inter', color: COL.inkSoft, trackingEm: tr, align: 'center' });
      }
    }
  }

  /* ───────────────────────── 공개 API ───────────────────────── */
  function renderSlide(ctx, index, data, getImage) {
    ctx.save();
    ctx.textAlign = 'left';
    try {
      if (index === 0) drawCover(ctx, data);
      else if (index >= 1 && index <= 3) drawHabit(ctx, index - 1, data);
      else if (index === 4) drawConclusion(ctx, data, getImage);
      else drawCTA(ctx, data);
    } finally {
      ctx.restore();
    }
  }

  function drawSlide(canvas, index, data, getImage, scale) {
    scale = scale || 1;
    const w = Math.max(1, Math.round(W * scale));
    const h = Math.max(1, Math.round(H * scale));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    renderSlide(ctx, index, data, getImage);
    ctx.restore();
  }

  window.StudioRenderer = {
    W: W, H: H, COLORS: COL, FONTS: FF,
    drawSlide: drawSlide,
    renderSlide: renderSlide,
    text: {
      setFont: setFont, measure: measure, drawText: drawText, fitSingleLine: fitSingleLine,
      parseRich: parseRich, layoutRich: layoutRich, drawRich: drawRich, drawChars: drawChars, truncateLayout: truncateLayout
    },
    util: { rr: rr, drawImageCover: drawImageCover, drawEmoji: drawEmoji }
  };
})();
