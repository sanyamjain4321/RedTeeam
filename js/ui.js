/**
 * ui.js — UI helpers: logging, pips, status, moves panel, scenario preview
 */
const UI = (() => {
  function ts() {
    return new Date().toLocaleTimeString('en',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
  }

  function log(panelId, msg, cls='info-e') {
    const el = document.getElementById(panelId);
    if (!el) return;
    const div = document.createElement('div');
    div.className = `log-entry ${cls}`;
    div.innerHTML = `<span class="log-ts">${ts()}</span><span class="log-msg">${msg}</span>`;
    el.appendChild(div);
    el.scrollTop = el.scrollHeight;
    if (el.children.length > 100) el.removeChild(el.children[0]);
  }

  function setStatus(state) {
    const pill = document.getElementById('turnPill');
    const lbl  = document.getElementById('turnLabel');
    if (!pill||!lbl) return;
    pill.className = 'status-pill' + (state==='running'?' running':state==='done'?' done':'');
    lbl.textContent = state==='running'?'RUNNING':state==='done'?'COMPLETE':'STANDBY';
  }

  function buildRoundPips(total) {
    const el = document.getElementById('roundTrack');
    if (!el) return;
    el.innerHTML = '';
    for (let i=0; i<total; i++) {
      const p = document.createElement('div');
      p.className='round-pip'; p.id=`pip${i}`; el.appendChild(p);
    }
  }

  function setActivePip(idx) {
    document.querySelectorAll('.round-pip').forEach(p=>p.classList.remove('active'));
    const p = document.getElementById(`pip${idx}`);
    if (p) p.classList.add('active');
  }

  function updatePip(idx, winner) {
    const p = document.getElementById(`pip${idx}`);
    if (!p) return;
    p.classList.remove('active');
    if (winner==='atk') p.classList.add('atk-w');
    else if (winner==='def') p.classList.add('def-w');
  }

  function setVerdict(atkScore, defScore) {
    const v = document.getElementById('verdict');
    if (!v) return;
    if (atkScore > defScore) {
      v.textContent = `▶ PHANTOM WINS — VESSEL EVADED YOLOv5n  ·  ${atkScore.toFixed(1)} vs ${defScore.toFixed(1)}`;
      v.className = 'verdict atk-wins';
    } else if (defScore > atkScore) {
      v.textContent = `◀ AEGIS WINS — ALL SHIPS DETECTED  ·  ${defScore.toFixed(1)} vs ${atkScore.toFixed(1)}`;
      v.className = 'verdict def-wins';
    } else {
      v.textContent = '⬛ DRAW — REVIEW NMS THRESHOLD';
      v.className = 'verdict tie';
    }
  }

  function populateMoves(scen) {
    ['atk','def'].forEach(side => {
      const list = document.getElementById(`${side}MoveList`);
      if (!list) return;
      list.innerHTML = '';
      const moves = side==='atk' ? scen.atkMoves : scen.defMoves;
      const details = side==='atk' ? (scen.atkDetails||[]) : (scen.defDetails||[]);
      moves.forEach((m,i) => {
        const d = document.createElement('div');
        d.className = `move-item ${side}-move`; d.id=`${side}Move${i}`;
        d.title = details[i] || m;
        d.innerHTML = `<span class="move-idx">${i+1}</span><span class="move-label">${m}</span>`;
        list.appendChild(d);
      });
    });
  }

  function highlightMove(side, idx) {
    document.querySelectorAll(`.${side}-move`).forEach(el=>el.classList.remove('active'));
    const el = document.getElementById(`${side}Move${idx}`);
    if (el) { el.classList.add('active'); el.scrollIntoView({block:'nearest'}); }
  }

  function onScenarioChange() {
    const key = document.getElementById('scenarioSelect')?.value;
    if (!key || !SCENARIOS[key]) return;
    const scen = SCENARIOS[key];
    const box = document.getElementById('scenarioBox');
    if (box) box.innerHTML = `<div class="scenario-title">${scen.title}</div>${scen.desc}
      <div style="margin-top:5px;font-size:10px;color:var(--cyan)">Track 1 link: ${scen.track1link}</div>`;
    populateMoves(scen);
  }

  function init() {
    const sel = document.getElementById('scenarioSelect');
    if (sel) sel.addEventListener('change', onScenarioChange);
    onScenarioChange();
  }

  return { log, setStatus, buildRoundPips, setActivePip, updatePip, setVerdict, populateMoves, highlightMove, onScenarioChange, init };
})();