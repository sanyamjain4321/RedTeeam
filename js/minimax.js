/**
 * minimax.js — Minimax + Alpha-Beta Pruning
 * Branching capped at 2 for visual clarity at depth 4.
 * Exposes Minimax.solve(depth, scenario)
 */
const Minimax = (() => {
  let nodesEvaluated = 0, nodesPruned = 0;

  /* Max children per node — 2 keeps tree readable at all depths */
  const BRANCH = 2;

  function buildTree(depth, isMax, scen, atkIdx, defIdx) {
    const moves  = isMax ? scen.atkMoves : scen.defMoves;
    const idx    = isMax ? atkIdx : defIdx;
    const label  = moves[Math.min(idx, moves.length - 1)];
    const det    = isMax ? (scen.atkDetails || []) : (scen.defDetails || []);
    const node   = {
      isMax, depth, atkMove: atkIdx, defMove: defIdx,
      label,
      detail: det[Math.min(idx, det.length - 1)] || label,
      value: null, pruned: false, terminal: false,
      bestChild: null, children: [],
      _x: 0, _y: 0, _depth: 0,
    };
    if (depth > 0) {
      const n = Math.min(BRANCH, isMax ? scen.atkMoves.length : scen.defMoves.length);
      for (let i = 0; i < n; i++) {
        node.children.push(buildTree(
          depth - 1, !isMax, scen,
          isMax ? i : atkIdx,
          isMax ? defIdx : i
        ));
      }
    }
    return node;
  }

  function alphaBeta(node, depth, alpha, beta, isMax, grid) {
    nodesEvaluated++;
    if (depth === 0 || !node.children.length) {
      const ai = node.atkMove % grid.length;
      const di = node.defMove % grid[0].length;
      node.value    = parseFloat((grid[ai][di] + (Math.random() * 2 - 1) * 1.4).toFixed(2));
      node.terminal = true;
      return node.value;
    }
    if (isMax) {
      let best = -Infinity;
      for (let i = 0; i < node.children.length; i++) {
        const v = alphaBeta(node.children[i], depth - 1, alpha, beta, false, grid);
        if (v > best) { best = v; node.bestChild = node.children[i]; }
        alpha = Math.max(alpha, best);
        if (beta <= alpha) {
          for (let j = i + 1; j < node.children.length; j++) {
            markPruned(node.children[j]); nodesPruned++;
          }
          break;
        }
      }
      node.value = parseFloat(best.toFixed(2));
      return node.value;
    } else {
      let best = Infinity;
      for (let i = 0; i < node.children.length; i++) {
        const v = alphaBeta(node.children[i], depth - 1, alpha, beta, true, grid);
        if (v < best) { best = v; node.bestChild = node.children[i]; }
        beta = Math.min(beta, best);
        if (beta <= alpha) {
          for (let j = i + 1; j < node.children.length; j++) {
            markPruned(node.children[j]); nodesPruned++;
          }
          break;
        }
      }
      node.value = parseFloat(best.toFixed(2));
      return node.value;
    }
  }

  function markPruned(n) {
    n.pruned = true;
    if (n.children) n.children.forEach(markPruned);
  }

  function solve(depth, scen) {
    nodesEvaluated = 0; nodesPruned = 0;
    const tree = buildTree(depth, true, scen, 0, 0);
    alphaBeta(tree, depth, -Infinity, Infinity, true, scen.evalGrid);
    return { tree, rootVal: tree.value, nodesEval: nodesEvaluated, nodesPruned };
  }

  return { solve };
})();