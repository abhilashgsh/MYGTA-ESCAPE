// ============================================================
// MAIN GAME LOOP & STATE MANAGEMENT
// ============================================================
let gameState = 'menu'; // menu, playing, paused, gameover
let gameTime = 0;
let frameCount = 0;

// Input
const keys = { up: false, down: false, left: false, right: false, space: false, shift: false };

document.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = true;
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = true;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  if (e.key === ' ') { keys.space = true; e.preventDefault(); }
  if (e.key === 'Shift') keys.shift = true;

  if (e.key === 'Enter' && gameState === 'menu') startGame();
  if ((e.key === 'r' || e.key === 'R') && gameState === 'gameover') startGame();
  if ((e.key === 'p' || e.key === 'P') && (gameState === 'playing' || gameState === 'paused')) togglePause();
  if ((e.key === 'e' || e.key === 'E') && gameState === 'playing') switchVehicle();
});

document.addEventListener('keyup', e => {
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  if (e.key === ' ') keys.space = false;
  if (e.key === 'Shift') keys.shift = false;
});

// Game state transitions
function startGame() {
  generateMap();
  createMinimap();
  player = createPlayer('sports');
  // Place player on a road near center
  player.x = 40 * TILE + TILE; player.y = 60 * TILE + TILE;
  policeUnits = [];
  // Immediately spawn 2 police so the chase starts right away
  policeUnits.push(createPolice('car'));
  policeUnits.push(createPolice('car'));
  spawnTraffic();
  wantedLevel = 1; maxWanted = 1; wantedTimer = 0; escapeTimer = 0;
  policeSpawnTimer = 0;
  gameTime = 0; frameCount = 0;
  camX = player.x - canvas.width / 2;
  camY = player.y - canvas.height / 2;
  dayTime = 0.35;
  weatherRain = 0; rainParticles = [];
  screenShake = 0;
  gameState = 'playing';

  document.getElementById('overlay').classList.remove('active');
  document.getElementById('titleScreen').style.display = 'none';
  document.getElementById('gameOverScreen').style.display = 'none';
  document.getElementById('pauseScreen').style.display = 'none';

  if (!audioReady) initAudio();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function gameOver() {
  gameState = 'gameover';
  stopAudio();
  document.getElementById('overlay').classList.add('active');
  document.getElementById('gameOverScreen').style.display = 'flex';
  const mins = Math.floor(gameTime / 3600);
  const secs = Math.floor((gameTime % 3600) / 60);
  document.getElementById('survivalTime').textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
  document.getElementById('maxWanted').textContent = '★'.repeat(maxWanted);
}

function togglePause() {
  if (gameState === 'playing') {
    gameState = 'paused';
    stopAudio();
    document.getElementById('overlay').classList.add('active');
    document.getElementById('pauseScreen').style.display = 'flex';
  } else if (gameState === 'paused') {
    gameState = 'playing';
    document.getElementById('overlay').classList.remove('active');
    document.getElementById('pauseScreen').style.display = 'none';
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }
}

// ---- Main Loop ----
function gameLoop(timestamp) {
  requestAnimationFrame(gameLoop);
  if (gameState !== 'playing') return;

  frameCount++;
  gameTime++;
  const time = timestamp / 1000;

  // Update
  updatePlayer(keys, 1);
  updatePolice(frameCount);
  updateTraffic();
  updateWanted(frameCount);
  updateEnvironment(frameCount);
  updateCamera();

  // Audio
  let nearestPD = Infinity;
  for (const p of policeUnits) nearestPD = Math.min(nearestPD, dist(p.x, p.y, player.x, player.y));
  updateAudio(player.speed, player.maxSpd, nearestPD, time);

  // Check game over
  if (player.health <= 0) { gameOver(); return; }

  // Render
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  renderMap();
  renderDriftTrails();

  // Traffic
  for (const t of trafficVehicles) drawVehicle(t, false);

  // Player
  drawVehicle(player, true);

  // Police
  for (const p of policeUnits) drawPoliceVehicle(p, time);

  // Effects
  renderSpeedLines();
  if (weatherRain > 0) renderRain();
  renderDayNight();

  // Damage flash
  if (performance.now() - player.lastDamageTime < 200) {
    ctx.fillStyle = 'rgba(255,0,0,0.15)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  renderHUD(time);
}

// ---- Init ----
function init() {
  initCanvas();
  // Start menu rendering
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  requestAnimationFrame(gameLoop);
}

window.addEventListener('load', init);
