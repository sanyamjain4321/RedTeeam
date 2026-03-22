/**
 * sar-renderer.js — Procedural Sentinel-1 SAR Canvas
 * Full-canvas coverage. Sharp on all displays (devicePixelRatio).
 * Ships distributed across the entire scene. No land patch obstruction.
 */
const SARRenderer = (() => {
  let canvas, ctx, tex = null, ships = [];
  let dpr = 1, cssW = 0, cssH = 0;
  const SHIP_COUNT = 18;

  function init(el) {
    canvas = el;
    ctx = canvas.getContext('2d');
    resize();
    _genTexture();
    _genShips();
    drawBase();
  }

  function resize() {
    const wrap = canvas.parentElement;
    dpr   = window.devicePixelRatio || 1;
    const newW = wrap.clientWidth  || 800;
    const newH = wrap.clientHeight || 420;

    /* Only regenerate if size actually changed */
    const changed = (newW !== cssW || newH !== cssH);
    cssW = newW;
    cssH = newH;

    canvas.width  = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width  = cssW + 'px';
    canvas.style.height = cssH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    if (changed && tex) {
      /* Canvas resized (e.g. switched from split to full view) — regenerate */
      _genTexture();
      _repositionShips();
    }
  }

  /* Reposition existing ships proportionally when canvas resizes */
  function _repositionShips() {
    const margin = 20;
    ships.forEach(s => {
      s.x = margin + Math.random() * (cssW - s.w - margin * 2);
      s.y = margin + Math.random() * (cssH - s.h - margin * 2);
    });
  }

  function _genTexture() {
    const W = cssW, H = cssH;
    const offC = document.createElement('canvas');
    offC.width = W; offC.height = H;
    const offCtx = offC.getContext('2d');
    const id = offCtx.createImageData(W, H);
    const d  = id.data;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        /* Multi-frequency SAR backscatter simulation */
        const n1 = Math.sin(x * .072 + y * .058) * .5 + .5;
        const n2 = Math.sin(x * .198 - y * .143) * .5 + .5;
        const n3 = Math.sin(x * .041 + y * .112) * .5 + .5;
        const n4 = Math.sin(x * .310 + y * .089) * .5 + .5;
        const sp = Math.random(); /* speckle noise */
        /* Weighted sum — dark ocean, some wave texture */
        let v = n1 * .18 + n2 * .12 + n3 * .08 + n4 * .06 + sp * .34;
        v = v * .28; /* ocean is dark in SAR */
        const b = Math.floor(Math.min(255, v * 255));
        d[i] = b; d[i+1] = b; d[i+2] = b; d[i+3] = 255;
      }
    }
    offCtx.putImageData(id, 0, 0);
    tex = offC;
  }

  function _genShips() {
    ships = [];
    const margin = 20;
    const W = cssW, H = cssH;

    /* Divide canvas into a grid and place ships across ALL cells */
    const cols = 6, rows = 3;
    const cellW = (W - margin * 2) / cols;
    const cellH = (H - margin * 2) / rows;

    for (let i = 0; i < SHIP_COUNT; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols) % rows;
      /* Random position within each grid cell */
      const cx = margin + col * cellW + Math.random() * cellW;
      const cy = margin + row * cellH + Math.random() * cellH;
      const w  = 16 + Math.random() * 34;
      const h  =  9 + Math.random() * 18;
      ships.push({
        x: Math.max(margin, Math.min(W - w - margin, cx - w / 2)),
        y: Math.max(margin, Math.min(H - h - margin, cy - h / 2)),
        w, h,
        conf:   .44 + Math.random() * .53,
        bright: 158 + Math.random() * 80,
        evading: false, detected: false,
        vx: (Math.random() - .5) * .4,
        vy: (Math.random() - .5) * .2,
        id: `S-${String(i+1).padStart(3,'0')}`,
      });
    }
  }

  function drawBase() {
    if (!tex) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tex, 0, 0, cssW, cssH);
    /* Draw bright ship radar returns */
    ships.forEach(s => {
      const b = Math.floor(s.bright);
      /* Outer glow */
      ctx.fillStyle = `rgba(${b},${b},${b},.35)`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.ceil(s.w), Math.ceil(s.h));
      /* Core bright return */
      ctx.fillStyle = `rgb(${b},${b},${b})`;
      ctx.fillRect(
        Math.round(s.x + s.w * .25), Math.round(s.y + s.h * .25),
        Math.ceil(s.w * .50), Math.ceil(s.h * .50)
      );
    });
  }

  function _crisp(v) { return Math.round(v) + .5; }

  function renderRound(round, atkMoveIdx, defMoveIdx, threshold) {
    if (!tex) { _genTexture(); _genShips(); }
    const W = cssW, H = cssH;
    const margin = 8;
    drawBase();

    ships.forEach((s, i) => {
      const evading = (i % 4 === round % 4) || (atkMoveIdx >= 3 && i % 3 === 0);
      s.evading = evading;

      /* Gentle drift — stay within full canvas bounds */
      s.x = Math.max(margin, Math.min(W - s.w - margin, s.x + s.vx));
      s.y = Math.max(margin, Math.min(H - s.h - margin, s.y + s.vy));

      evading ? (s.bright = Math.max(55, s.bright - 10))
              : (s.bright = Math.min(238, s.bright + 3));

      const detThresh = (threshold || .45) - defMoveIdx * .05;
      s.detected = !evading && s.conf > detThresh;

      /* Redraw return */
      const b = Math.floor(s.bright);
      ctx.fillStyle = `rgba(${b},${b},${b},.35)`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.ceil(s.w), Math.ceil(s.h));
      ctx.fillStyle = `rgb(${b},${b},${b})`;
      ctx.fillRect(
        Math.round(s.x + s.w * .25), Math.round(s.y + s.h * .25),
        Math.ceil(s.w * .50), Math.ceil(s.h * .50)
      );

      const sx = _crisp(s.x), sy = _crisp(s.y);
      const sw = Math.round(s.w), sh = Math.round(s.h);

      if (s.detected) {
        /* Green bounding box */
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([]);
        ctx.strokeRect(sx, sy, sw, sh);
        /* Corner ticks */
        const tc = 5;
        ctx.lineWidth = 2;
        [[sx, sy], [sx+sw, sy], [sx, sy+sh], [sx+sw, sy+sh]].forEach(([cx, cy]) => {
          const dx = cx === sx ? 1 : -1;
          const dy = cy === sy ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(cx, cy + dy*tc); ctx.lineTo(cx, cy); ctx.lineTo(cx + dx*tc, cy);
          ctx.stroke();
        });
        /* Label */
        ctx.font = 'bold 10px "JetBrains Mono",monospace';
        const lbl = `${s.id}  ${Math.round(s.conf * 100)}%`;
        const tw  = ctx.measureText(lbl).width;
        const ly  = sy - 14 < 2 ? sy + sh + 2 : sy - 14; /* flip below if near top */
        ctx.fillStyle = '#00ff88';
        ctx.fillRect(sx, ly, tw + 8, 14);
        ctx.fillStyle = '#000';
        ctx.fillText(lbl, sx + 4, ly + 11);

      } else if (evading) {
        ctx.strokeStyle = '#ff1a3c';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(sx, sy, sw, sh);
        ctx.setLineDash([]);
        ctx.font = 'bold 9px "JetBrains Mono",monospace';
        ctx.fillStyle = '#ff1a3c';
        ctx.fillText('EVA', sx + 3, sy > 14 ? sy - 3 : sy + sh + 10);

      } else {
        /* Uncertain — amber dashed */
        ctx.strokeStyle = 'rgba(255,170,0,.45)';
        ctx.lineWidth = .8;
        ctx.setLineDash([2, 4]);
        ctx.strokeRect(sx, sy, sw, sh);
        ctx.setLineDash([]);
      }
    });

    ctx.setLineDash([]);

    /* Radar scan line */
    const scanY = Math.round(((round * .37) % 1) * H);
    ctx.strokeStyle = 'rgba(0,212,255,.2)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, scanY + .5); ctx.lineTo(W, scanY + .5); ctx.stroke();

    /* Subtle coordinate grid */
    ctx.strokeStyle = 'rgba(0,212,255,.04)';
    ctx.lineWidth = .5;
    for (let gx = 0; gx < W; gx += 60) {
      ctx.beginPath(); ctx.moveTo(gx + .5, 0); ctx.lineTo(gx + .5, H); ctx.stroke();
    }
    for (let gy = 0; gy < H; gy += 60) {
      ctx.beginPath(); ctx.moveTo(0, gy + .5); ctx.lineTo(W, gy + .5); ctx.stroke();
    }

    /* HUD bar */
    const det = ships.filter(s => s.detected).length;
    const ev  = ships.filter(s => s.evading).length;
    ctx.fillStyle = 'rgba(5,8,15,.85)';
    ctx.fillRect(0, H - 22, W, 22);
    ctx.font = 'bold 10px "JetBrains Mono",monospace';
    ctx.fillStyle = 'rgba(0,212,255,.9)';
    ctx.fillText(`YOLOv5n-SAR · Round ${round} · ${SHIP_COUNT} vessels`, 10, H - 7);
    ctx.fillStyle = '#00ff88';
    ctx.fillText(`DET ${det}`, W - 130, H - 7);
    ctx.fillStyle = '#ff1a3c';
    ctx.fillText(`EVA ${ev}`, W - 68, H - 7);

    const tp   = det;
    const fp   = Math.max(0, Math.round((1 - defMoveIdx * .1) * 2));
    const fn   = ev;
    const prec = tp / Math.max(1, tp + fp);
    const rec  = tp / Math.max(1, tp + fn + 1);
    const f1   = 2 * prec * rec / Math.max(.001, prec + rec);
    return { det, ev, prec: prec.toFixed(3), rec: rec.toFixed(3), f1: f1.toFixed(3) };
  }

  function refresh() {
    resize();
    _genTexture();
    _genShips();
    drawBase();
  }

  return { init, resize, drawBase, renderRound, refresh };
})();