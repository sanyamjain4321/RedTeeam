'use strict';
(async function boot() {
  const screen   = document.getElementById('bootScreen');
  const arena    = document.getElementById('arena');
  const progress = document.getElementById('bootProgress');
  const log      = document.getElementById('bootLog');

  const steps = [
    [8,   'Initializing RedTeam Arena v2.0…'],
    [18,  'Loading Track 1 · SAR Ship Detection module…'],
    [30,  'Generating Sentinel-1 IW-SLC scene texture…'],
    [42,  'Spawning 16 vessel targets in maritime zone…'],
    [54,  'Calibrating YOLOv5n-SAR (1.9M params)…'],
    [66,  'Loading minimax engine · alpha-beta pruning…'],
    [76,  'Initializing 5 SAR adversarial scenarios…'],
    [86,  'Building minimax game tree (depth 3)…'],
    [94,  'Configuring NMS · IoU threshold 0.45…'],
    [100, 'SYSTEM READY — TRACK 1 ONLINE']
  ];

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  for (const [pct, msg] of steps) {
    progress.style.width = pct + '%';
    const line = document.createElement('div');
    line.textContent = '> ' + msg;
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
    await delay(170 + Math.random() * 110);
  }
  await delay(350);

  SARRenderer.init(document.getElementById('sarCanvas'));
  TreeRenderer.init(document.getElementById('treeCanvas'));
  UI.init();

  window.addEventListener('resize', () => {
    SARRenderer.resize(); TreeRenderer.resize();
    SARRenderer.drawBase();
  });

  screen.style.transition = 'opacity .55s ease';
  screen.style.opacity = '0';
  await delay(560);
  screen.classList.add('hidden');
  arena.classList.remove('hidden');
  arena.classList.add('fade-in');
})();