/**
 * tree-renderer.js — Minimax Game Tree Visualizer
 * Clean at all depths. Adaptive sizing. No text overlap.
 */
const TreeRenderer = (() => {
  let canvas, ctx, _rootRef = null;
  let dpr = 1, cssW = 0, cssH = 0;

  function init(el) {
    canvas = el;
    ctx = canvas.getContext('2d');
    resize();
  }

  function resize() {
    const wrap = canvas.parentElement;
    dpr  = window.devicePixelRatio || 1;
    cssW = wrap.clientWidth  || 400;
    cssH = wrap.clientHeight || 280;
    canvas.width  = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width  = cssW + 'px';
    canvas.style.height = cssH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function _maxDepth(node) {
    if (!node.children || !node.children.length) return 0;
    return 1 + Math.max(...node.children.map(_maxDepth));
  }

  /* Count total leaf nodes under this subtree */
  function _countLeaves(node) {
    if (!node.children || !node.children.length) return 1;
    return node.children.reduce((s, c) => s + _countLeaves(c), 0);
  }

  /**
   * Tidy-tree layout (Reingold-Tilford style).
   * Each leaf gets exactly 1 unit of horizontal space.
   * Parent x = midpoint of leftmost and rightmost child.
   * Vertical: evenly spaced rows.
   */
  function _layout(root, maxD) {
    const TOP_PAD = 30;
    const BOT_PAD = 32;
    const L_PAD   = 32;
    const R_PAD   = 32;
    const rowH    = (cssH - TOP_PAD - BOT_PAD) / Math.max(maxD, 1);
    const totalLeaves = _countLeaves(root);
    const usableW = cssW - L_PAD - R_PAD;
    let leafIndex = 0;

    function assign(node, depth) {
      node._depth = depth;
      node._y = TOP_PAD + depth * rowH;

      if (!node.children || !node.children.length) {
        /* leaf: take next slot */
        node._x = L_PAD + (leafIndex + 0.5) * (usableW / totalLeaves);
        leafIndex++;
      } else {
        node.children.forEach(c => assign(c, depth + 1));
        /* parent centres over children */
        const xs = node.children.map(c => c._x);
        node._x = (Math.min(...xs) + Math.max(...xs)) / 2;
      }
    }
    assign(root, 0);
  }

  function _onBestPath(root, target) {
    if (root === target) return true;
    if (root.bestChild) return _onBestPath(root.bestChild, target);
    return false;
  }

  /* ── Pass 1: edges ── */
  function _drawEdges(node, parent) {
    if (!node) return;
    if (parent) {
      const onPath = _rootRef && _onBestPath(_rootRef, node);
      ctx.beginPath();
      ctx.moveTo(parent._x, parent._y);
      ctx.lineTo(node._x,   node._y);
      if (node.pruned) {
        ctx.strokeStyle = 'rgba(153,102,255,.25)';
        ctx.lineWidth   = 0.8;
        ctx.setLineDash([3, 4]);
      } else if (onPath) {
        ctx.strokeStyle = '#00d4ff';
        ctx.lineWidth   = 2;
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,.10)';
        ctx.lineWidth   = 0.8;
        ctx.setLineDash([]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (node.children) node.children.forEach(c => _drawEdges(c, node));
  }

  /* ── Pass 2: nodes ── */
  function _drawNodes(node, rowH, totalLeaves, maxD) {
    if (!node) return;
    if (node.children) node.children.forEach(c => _drawNodes(c, rowH, totalLeaves, maxD));

    const onPath = _rootRef && _onBestPath(_rootRef, node);

    /* Adaptive radius — shrinks when there are many leaves */
    const slotW = (cssW - 64) / totalLeaves;
    const maxR  = Math.min(13, Math.max(4, slotW * 0.38), rowH * 0.26);
    const r     = onPath ? maxR : maxR * 0.88;

    let fill, stroke;
    if      (node.pruned)   { fill='rgba(153,102,255,.20)'; stroke='#9966ff'; }
    else if (node.terminal) { fill='rgba(255,170,0,.22)';   stroke='#ffaa00'; }
    else if (onPath)        { fill='rgba(0,212,255,.28)';   stroke='#00d4ff'; }
    else if (node.isMax)    { fill='rgba(255,26,60,.22)';   stroke='#ff1a3c'; }
    else                    { fill='rgba(0,255,136,.18)';   stroke='#00ff88'; }

    /* circle */
    ctx.beginPath();
    ctx.arc(node._x, node._y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = onPath ? 1.8 : 1.2;
    ctx.setLineDash([]);
    ctx.stroke();

    /* Only show text if there's room */
    if (r >= 6) {
      /* value inside circle */
      const valSz = Math.max(6, Math.min(9, r * 0.72));
      ctx.font         = `bold ${valSz}px "JetBrains Mono",monospace`;
      ctx.fillStyle    = stroke;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      if (node.value !== null && node.value !== undefined) {
        ctx.fillText(node.value.toFixed(1), node._x, node._y);
      } else {
        ctx.fillText(node.isMax ? 'M' : 'm', node._x, node._y);
      }
    }

    /* MAX/MIN tag above — only if there's vertical clearance */
    if (r >= 8 && !node.pruned) {
      const tagSz = Math.max(5, Math.min(7, r * 0.50));
      ctx.font         = `bold ${tagSz}px "JetBrains Mono",monospace`;
      ctx.fillStyle    = stroke;
      ctx.textBaseline = 'bottom';
      ctx.fillText(node.isMax ? 'MAX' : 'MIN', node._x, node._y - r - 2);
    }

    /* label below — only on upper rows where there's horizontal space */
    /* Hide labels at depth levels that are too crowded */
    const nodesAtThisDepth = Math.pow(
      node.children && node.children.length ? node.children.length : 1,
      node._depth
    );
    const showLabel = slotW >= 28 && r >= 7 && node.label;
    if (showLabel) {
      const labelSz  = Math.max(6, Math.min(8, slotW * 0.095));
      const maxChars = Math.max(3, Math.floor(slotW / (labelSz * 0.60)));
      const short    = node.label.length > maxChars
        ? node.label.slice(0, maxChars - 1) + '…'
        : node.label;

      ctx.font         = `${labelSz}px "JetBrains Mono",monospace`;
      ctx.fillStyle    = node.pruned
        ? 'rgba(153,102,255,.55)'
        : onPath ? 'rgba(0,212,255,.9)' : 'rgba(180,210,240,.60)';
      ctx.textBaseline = 'top';
      ctx.fillText(short, node._x, node._y + r + 2);
    }
  }

  /* ── Main entry point ── */
  function draw(root) {
    if (!canvas) return;
    resize();
    const W = cssW, H = cssH;

    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, W, H);

    /* subtle grid */
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(0,212,255,.03)';
    ctx.lineWidth = .5;
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x+.5, 0); ctx.lineTo(x+.5, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y+.5); ctx.lineTo(W, y+.5); ctx.stroke();
    }

    if (!root) {
      ctx.font         = '11px "JetBrains Mono",monospace';
      ctx.fillStyle    = 'rgba(90,120,160,.45)';
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Minimax tree renders after INITIATE', W / 2, H / 2);
      return;
    }

    _rootRef = root;
    const maxD        = _maxDepth(root);
    const totalLeaves = _countLeaves(root);
    const TOP_PAD = 30, BOT_PAD = 32;
    const rowH    = (H - TOP_PAD - BOT_PAD) / Math.max(maxD, 1);

    _layout(root, maxD);

    /* depth row labels */
    for (let d = 0; d <= maxD; d++) {
      const ly = maxD === 0 ? H / 2 : TOP_PAD + d * rowH;
      ctx.font         = '8px "JetBrains Mono",monospace';
      ctx.fillStyle    = 'rgba(90,120,160,.38)';
      ctx.textAlign    = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`D${d}`, 4, ly);
    }

    _drawEdges(root, null);
    _drawNodes(root, rowH, totalLeaves, maxD);
  }

  return { init, resize, draw };
})();