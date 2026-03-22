'use strict';
const Arena = (() => {
  let running = false;
  let atkScore = 0, defScore = 0;
  let atkWins = 0, defWins = 0;
  let round = 0, totalRounds = 5;

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function start() {
    if (running) return;
    running = true;
    document.getElementById('startBtn').disabled = true;

    const scenKey  = document.getElementById('scenarioSelect').value;
    const depth    = parseInt(document.getElementById('depthSelect').value);
    totalRounds    = parseInt(document.getElementById('roundsSelect').value);
    const threshold= parseFloat(document.getElementById('threshSelect').value);
    const scen     = SCENARIOS[scenKey];

    // Reset
    atkScore = 0; defScore = 0; round = 0; atkWins = 0; defWins = 0;
    ['atkScore','defScore','atkWins','defWins'].forEach(id => document.getElementById(id).textContent = '0');
    ['atkBar','defBar'].forEach(id => { document.getElementById(id).style.width = '0%'; });
    document.getElementById('atkLog').innerHTML = '';
    document.getElementById('defLog').innerHTML = '';
    ['mmAtk','mmDef','mmPrec','mmRecall','mmF1','mmBest'].forEach(id => document.getElementById(id).textContent = '—');
    document.getElementById('mmNodes').textContent = '0';
    document.getElementById('mmPruned').textContent = '0';
    document.getElementById('verdict').textContent = '';
    document.getElementById('verdict').className = 'verdict';

    UI.buildRoundPips(totalRounds);
    document.getElementById('roundCounter').textContent = `ROUND 0/${totalRounds}`;
    document.getElementById('treeStatus').textContent = `DEPTH ${depth}`;
    document.getElementById('sarStatus').textContent = 'ACTIVE';
    document.getElementById('scenarioTicker').textContent = scen.title.toUpperCase();
    document.getElementById('scenarioBox').innerHTML =
      `<div class="scenario-title">${scen.title}</div>${scen.desc}
       <div style="margin-top:4px;font-size:10px;color:var(--cyan)">Track 1 link: ${scen.track1link}</div>`;
    document.getElementById('ctrlInfo').textContent =
      `${scen.short.toUpperCase()} · DEPTH ${depth} · NMS ${threshold} · YOLOv5n-SAR`;

    UI.setStatus('running');
    UI.populateMoves(scen);

    UI.log('atkLog', `Scenario: <b>${scen.title}</b>`, 'atk-e');
    UI.log('defLog', `YOLOv5n-SAR · depth ${depth} · threshold ${threshold}`, 'def-e');
    await delay(300);

    for (let r = 0; r < totalRounds; r++) {
      round = r + 1;
      document.getElementById('roundCounter').textContent = `ROUND ${round}/${totalRounds}`;
      UI.setActivePip(r);

      UI.log('atkLog', `Round ${round} — computing evasion strategy…`, 'atk-e');
      UI.log('defLog', `Round ${round} — alpha-beta search depth ${depth}…`, 'def-e');
      await delay(180);

      // Run minimax
      const result = Minimax.solve(depth, scen);
      const { tree, rootVal, nodesEval, nodesPruned } = result;

      // Draw tree
      TreeRenderer.draw(tree);

      // Determine moves played
      const atkMoveNode = tree.bestChild;
      const defMoveNode = atkMoveNode && atkMoveNode.bestChild ? atkMoveNode.bestChild : null;
      const atkMoveIdx  = atkMoveNode ? (atkMoveNode.atkMove || 0) : 0;
      const defMoveIdx  = defMoveNode ? (defMoveNode.defMove || 0) : 0;
      const atkMoveName = scen.atkMoves[atkMoveIdx];
      const defMoveName = scen.defMoves[defMoveIdx];

      document.getElementById('atkLastMove').textContent = atkMoveName.slice(0,14);
      document.getElementById('defLastMove').textContent = defMoveName.slice(0,14);
      UI.highlightMove('atk', atkMoveIdx);
      UI.highlightMove('def', defMoveIdx);

      // SAR render
      const sarResult = SARRenderer.renderRound(round, atkMoveIdx, defMoveIdx, threshold);
      document.getElementById('detBadge').textContent = `DET: ${sarResult.det}`;
      document.getElementById('evBadge').textContent  = `EVA: ${sarResult.ev}`;
      document.getElementById('hudPrec').textContent  = `P: ${sarResult.prec}`;
      document.getElementById('hudRec').textContent   = `R: ${sarResult.rec}`;
      document.getElementById('hudF1').textContent    = `F1: ${sarResult.f1}`;

      // Update metrics
      document.getElementById('mmNodes').textContent  = nodesEval;
      document.getElementById('mmPruned').textContent = nodesPruned;
      document.getElementById('mmPrec').textContent   = sarResult.prec;
      document.getElementById('mmRecall').textContent = sarResult.rec;
      document.getElementById('mmF1').textContent     = sarResult.f1;
      document.getElementById('mmBest').textContent   = atkMoveName;

      // Score
      const roundScore = Math.abs(rootVal);
      if (rootVal > 0) {
        atkScore += roundScore; atkWins++;
        UI.updatePip(r, 'atk');
        UI.log('atkLog', `✓ Evasion SUCCESS · +${roundScore.toFixed(1)} pts · ${atkMoveName}`, 'atk-e');
        UI.log('defLog', `✗ Detection FAILED · P:${sarResult.prec} · ${defMoveName}`, 'def-e');
        document.getElementById('atkWins').textContent = atkWins;
      } else if (rootVal < 0) {
        defScore += roundScore; defWins++;
        UI.updatePip(r, 'def');
        UI.log('atkLog', `✗ Evasion FAILED · YOLOv5n detected vessel`, 'info-e');
        UI.log('defLog', `✓ Detection SUCCESS · +${roundScore.toFixed(1)} pts · P:${sarResult.prec}`, 'def-e');
        document.getElementById('defWins').textContent = defWins;
      } else {
        atkScore += .5; defScore += .5;
        UI.updatePip(r, 'tie');
        UI.log('atkLog', `~ DRAW · marginal evasion`, 'warn-e');
        UI.log('defLog', `~ DRAW · partial detection`, 'warn-e');
      }

      const maxScorePossible = totalRounds * 10;
      document.getElementById('atkScore').textContent = atkScore.toFixed(1);
      document.getElementById('defScore').textContent = defScore.toFixed(1);
      document.getElementById('atkBar').style.width = Math.min(100, atkScore/maxScorePossible*100) + '%';
      document.getElementById('defBar').style.width = Math.min(100, defScore/maxScorePossible*100) + '%';
      document.getElementById('mmAtk').textContent = atkScore.toFixed(1);
      document.getElementById('mmDef').textContent = defScore.toFixed(1);

      await delay(700);
    }

    // Final
    UI.setVerdict(atkScore, defScore);
    UI.setStatus('done');
    document.getElementById('sarStatus').textContent = 'COMPLETE';
    document.getElementById('startBtn').disabled = false;
    running = false;
  }

  function reset() {
    if (running) return;
    atkScore = 0; defScore = 0; round = 0; atkWins = 0; defWins = 0;
    document.getElementById('startBtn').disabled = false;
    ['atkScore','defScore','atkWins','defWins'].forEach(id => document.getElementById(id).textContent = '0');
    ['atkBar','defBar'].forEach(id => { document.getElementById(id).style.width = '0%'; });
    document.getElementById('atkLastMove').textContent = '—';
    document.getElementById('defLastMove').textContent = '—';
    document.getElementById('atkLog').innerHTML = '';
    document.getElementById('defLog').innerHTML = '';
    document.getElementById('roundCounter').textContent = 'ROUND 0/0';
    document.getElementById('roundTrack').innerHTML = '';
    document.getElementById('verdict').textContent = '';
    document.getElementById('verdict').className = 'verdict';
    ['mmAtk','mmDef','mmPrec','mmRecall','mmF1','mmBest'].forEach(id => document.getElementById(id).textContent = '—');
    document.getElementById('mmNodes').textContent = '0';
    document.getElementById('mmPruned').textContent = '0';
    document.getElementById('scenarioTicker').textContent = 'SELECT SCENARIO';
    document.getElementById('sarStatus').textContent = 'IDLE';
    document.getElementById('detBadge').textContent = 'DET: 0';
    document.getElementById('evBadge').textContent = 'EVA: 0';
    ['hudPrec','hudRec','hudF1'].forEach(id => document.getElementById(id).textContent = id.replace('hud','') + ': —');
    UI.setStatus('standby');
    TreeRenderer.draw(null);
    SARRenderer.refresh();
    SARRenderer.drawBase();
    UI.onScenarioChange();
  }

  return { start, reset };
})();