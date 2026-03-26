// ============================================================
// RENDERING ENGINE
// ============================================================
let canvas, ctx, camX = 0, camY = 0;
let dayTime = 0.3; // 0=midnight, 0.5=noon, 1=midnight
let weatherRain = 0, rainParticles = [];

function initCanvas() {
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function updateCamera() {
  const tx = player.x - canvas.width / 2;
  const ty = player.y - canvas.height / 2;
  camX = lerp(camX, tx, 0.08);
  camY = lerp(camY, ty, 0.08);
  // Screen shake
  if (screenShake > 0) {
    camX += (Math.random() - 0.5) * screenShake * 2;
    camY += (Math.random() - 0.5) * screenShake * 2;
    screenShake *= 0.85;
    if (screenShake < 0.5) screenShake = 0;
  }
}

// ---- Day/Night & Weather ----
function updateEnvironment(frameCount) {
  dayTime = (dayTime + 0.00003) % 1;
  // Random rain
  if (frameCount % 1200 === 0) weatherRain = Math.random() > 0.6 ? 1 : 0;
  if (weatherRain > 0) {
    for (let i = 0; i < 8; i++)
      rainParticles.push({ x: camX + Math.random() * canvas.width, y: camY - 10, vy: rand(8, 15), life: 60 });
    if (rainParticles.length > 400) rainParticles.splice(0, 100);
  }
  rainParticles.forEach(p => { p.y += p.vy; p.life--; });
  rainParticles = rainParticles.filter(p => p.life > 0 && p.y < camY + canvas.height + 20);
}

function getDaylight() {
  // 0=darkest, 1=brightest
  const noon = Math.abs(dayTime - 0.5);
  return clamp(1 - noon * 2.5, 0.15, 1);
}

// ---- Map Rendering ----
function renderMap() {
  const sx = Math.max(0, Math.floor(camX / TILE) - 1);
  const sy = Math.max(0, Math.floor(camY / TILE) - 1);
  const ex = Math.min(COLS - 1, Math.ceil((camX + canvas.width) / TILE) + 1);
  const ey = Math.min(ROWS - 1, Math.ceil((camY + canvas.height) / TILE) + 1);

  for (let r = sy; r <= ey; r++) {
    for (let c = sx; c <= ex; c++) {
      const tile = mapGrid[r][c];
      const x = c * TILE - camX, y = r * TILE - camY;

      switch (tile.type) {
        case T_ROAD:
          ctx.fillStyle = ROAD_COL; ctx.fillRect(x, y, TILE, TILE);
          // Lane markings
          if ((c % 10 === 10 || c % 10 === 0) && r % 3 === 0) {
            ctx.fillStyle = MARK_COL; ctx.fillRect(x + TILE / 2 - 1, y + 2, 2, TILE - 4);
          }
          if ((r % 10 === 10 || r % 10 === 0) && c % 3 === 0) {
            ctx.fillStyle = MARK_COL; ctx.fillRect(x + 2, y + TILE / 2 - 1, TILE - 4, 2);
          }
          break;
        case T_HWY:
          ctx.fillStyle = HWY_COL; ctx.fillRect(x, y, TILE, TILE);
          if (r % 4 === 0) { ctx.fillStyle = MARK_HWY; ctx.fillRect(x + 2, y + TILE / 2 - 1, TILE - 4, 2); }
          if (c % 4 === 0) { ctx.fillStyle = MARK_HWY; ctx.fillRect(x + TILE / 2 - 1, y + 2, 2, TILE - 4); }
          break;
        case T_ALLEY:
          ctx.fillStyle = ALLEY_COL; ctx.fillRect(x, y, TILE, TILE);
          break;
        case T_GRASS:
          ctx.fillStyle = GRASS_COL; ctx.fillRect(x, y, TILE, TILE);
          // Tree
          if ((r * 7 + c * 13) % 11 === 0) {
            ctx.fillStyle = '#0d2a0a'; ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1a4015'; ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 6, 0, Math.PI * 2); ctx.fill();
          }
          break;
        case T_BLDG:
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(x + 3, y + 3, TILE - 1, TILE - 1);
          // Building
          ctx.fillStyle = tile.color || '#2a2a3a';
          ctx.fillRect(x, y, TILE - 1, TILE - 1);
          // Windows (on larger view)
          ctx.fillStyle = 'rgba(255,220,100,0.12)';
          ctx.fillRect(x + 4, y + 4, 5, 5);
          ctx.fillRect(x + TILE - 10, y + 4, 5, 5);
          ctx.fillRect(x + 4, y + TILE - 10, 5, 5);
          ctx.fillRect(x + TILE - 10, y + TILE - 10, 5, 5);
          break;
      }
    }
  }
}

// ---- Vehicle Rendering ----
function drawVehicle(v, isPlayer) {
  const sx = v.x - camX, sy = v.y - camY;
  if (sx < -50 || sx > canvas.width + 50 || sy < -50 || sy > canvas.height + 50) return;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(v.angle);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-v.w / 2 + 2, -v.h / 2 + 2, v.w, v.h);

  // Body
  ctx.fillStyle = v.col;
  const rd = 3;
  ctx.beginPath();
  ctx.roundRect(-v.w / 2, -v.h / 2, v.w, v.h, rd);
  ctx.fill();

  // Windshield
  ctx.fillStyle = 'rgba(80,140,200,0.35)';
  ctx.fillRect(-v.w / 2 + 2, -v.h / 2 + 3, v.w - 4, v.h * 0.25);

  // Headlights
  ctx.fillStyle = '#ffe';
  ctx.fillRect(-v.w / 2 + 1, -v.h / 2, 3, 2);
  ctx.fillRect(v.w / 2 - 4, -v.h / 2, 3, 2);

  // Taillights
  ctx.fillStyle = '#f33';
  ctx.fillRect(-v.w / 2 + 1, v.h / 2 - 2, 3, 2);
  ctx.fillRect(v.w / 2 - 4, v.h / 2 - 2, 3, 2);

  if (isPlayer && player.boosting) {
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(-3, v.h / 2, 6, 8);
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(-2, v.h / 2 + 2, 4, 5);
  }

  ctx.restore();

  // Headlight beams at night
  if (getDaylight() < 0.5) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(v.angle);
    ctx.fillStyle = 'rgba(255,255,200,0.06)';
    ctx.beginPath();
    ctx.moveTo(-v.w / 2, -v.h / 2);
    ctx.lineTo(-v.w * 1.5, -v.h / 2 - 60);
    ctx.lineTo(v.w * 1.5, -v.h / 2 - 60);
    ctx.lineTo(v.w / 2, -v.h / 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPoliceVehicle(p, time) {
  drawVehicle(p, false);
  const sx = p.x - camX, sy = p.y - camY;
  if (sx < -50 || sx > canvas.width + 50 || sy < -50 || sy > canvas.height + 50) return;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(p.angle);

  // Light bar
  const flash = Math.sin(time * 12) > 0;
  ctx.fillStyle = flash ? '#ff0022' : '#0044ff';
  ctx.fillRect(-p.w / 2 + 1, -4, p.w / 2 - 1, 4);
  ctx.fillStyle = flash ? '#0044ff' : '#ff0022';
  ctx.fillRect(1, -4, p.w / 2 - 2, 4);

  // Glow
  ctx.globalAlpha = 0.15;
  ctx.fillStyle = flash ? '#ff0022' : '#0044ff';
  ctx.beginPath(); ctx.arc(-p.w / 4, -2, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = flash ? '#0044ff' : '#ff0022';
  ctx.beginPath(); ctx.arc(p.w / 4, -2, 15, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  ctx.restore();
}

// ---- Effects ----
function renderDriftTrails() {
  for (const t of player.driftTrails) {
    const a = 1 - t.age / 180;
    ctx.fillStyle = `rgba(30,30,30,${a * 0.4})`;
    ctx.fillRect(t.x - camX - 2, t.y - camY - 2, 4, 4);
  }
}

function renderRain() {
  ctx.strokeStyle = 'rgba(180,200,255,0.25)';
  ctx.lineWidth = 1;
  for (const p of rainParticles) {
    const sx = p.x - camX, sy = p.y - camY;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 1, sy + 10); ctx.stroke();
  }
}

function renderSpeedLines() {
  const spdRatio = Math.abs(player.speed) / player.maxSpd;
  if (spdRatio > 0.7) {
    const a = (spdRatio - 0.7) / 0.3 * 0.15;
    ctx.strokeStyle = `rgba(255,255,255,${a})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      const len = 20 + spdRatio * 30;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - Math.sin(player.angle) * len, y + Math.cos(player.angle) * len);
      ctx.stroke();
    }
  }
}

// ---- HUD ----
function renderHUD(time) {
  // === Minimap (top-right) ===
  const mmSz = 180, mmX = canvas.width - mmSz - 15, mmY = 15;
  ctx.fillStyle = 'rgba(0,0,10,0.75)';
  ctx.fillRect(mmX - 3, mmY - 3, mmSz + 6, mmSz + 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.strokeRect(mmX - 3, mmY - 3, mmSz + 6, mmSz + 6);

  // Draw map centered on player
  const viewR = 30;
  const pcol = player.x / TILE, prow = player.y / TILE;
  const msx = Math.max(0, pcol - viewR), msy = Math.max(0, prow - viewR);
  const msw = Math.min(viewR * 2, COLS - msx), msh = Math.min(viewR * 2, ROWS - msy);
  if (minimapCanvas) ctx.drawImage(minimapCanvas, msx, msy, msw, msh, mmX, mmY, mmSz, mmSz);

  // Player dot
  const ppx = mmX + mmSz / 2, ppy = mmY + mmSz / 2;
  ctx.fillStyle = '#00ff88';
  ctx.beginPath(); ctx.arc(ppx, ppy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,255,136,0.25)';
  ctx.beginPath(); ctx.arc(ppx, ppy, 8, 0, Math.PI * 2); ctx.fill();

  // Police dots
  for (const p of policeUnits) {
    const dx = (p.x / TILE - pcol) / (viewR * 2) * mmSz;
    const dy = (p.y / TILE - prow) / (viewR * 2) * mmSz;
    const px2 = ppx + dx, py2 = ppy + dy;
    if (px2 >= mmX && px2 <= mmX + mmSz && py2 >= mmY && py2 <= mmY + mmSz) {
      ctx.fillStyle = '#ff3344';
      ctx.beginPath(); ctx.arc(px2, py2, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // === Wanted Level (top-left) ===
  ctx.font = '700 22px Orbitron';
  for (let i = 0; i < 5; i++) {
    const active = i < wantedLevel;
    ctx.fillStyle = active ? '#ff006e' : 'rgba(255,255,255,0.1)';
    if (active) {
      ctx.shadowColor = '#ff006e'; ctx.shadowBlur = 12;
    }
    ctx.fillText('★', 20 + i * 28, 38);
    ctx.shadowBlur = 0;
  }

  // === Health Bar (bottom-left) ===
  const hbW = 180, hbH = 14, hbX = 20, hbY = canvas.height - 55;
  ctx.fillStyle = 'rgba(0,0,10,0.65)';
  ctx.fillRect(hbX - 2, hbY - 2, hbW + 4, hbH + 4);
  const hpRatio = player.health / player.maxHealth;
  const hpCol = hpRatio > 0.5 ? '#00ff88' : hpRatio > 0.25 ? '#ffaa00' : '#ff2244';
  ctx.fillStyle = hpCol;
  ctx.fillRect(hbX, hbY, hbW * hpRatio, hbH);
  ctx.font = '600 11px Rajdhani';
  ctx.fillStyle = '#fff';
  ctx.fillText('HULL', hbX, hbY - 5);

  // === Boost Bar ===
  const bbY = canvas.height - 32;
  ctx.fillStyle = 'rgba(0,0,10,0.65)';
  ctx.fillRect(hbX - 2, bbY - 2, hbW + 4, 10 + 4);
  ctx.fillStyle = player.boost > 20 ? '#00ccff' : '#555';
  ctx.fillRect(hbX, bbY, hbW * (player.boost / player.maxBoost), 10);
  ctx.fillStyle = '#aaa';
  ctx.fillText('BOOST', hbX, bbY - 4);

  // === Speedometer (bottom-right) ===
  const smX = canvas.width - 110, smY = canvas.height - 70;
  ctx.fillStyle = 'rgba(0,0,10,0.7)';
  ctx.beginPath(); ctx.arc(smX, smY, 55, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath(); ctx.arc(smX, smY, 55, 0, Math.PI * 2); ctx.stroke();

  // Speed arc
  const spdR = Math.abs(player.speed) / player.maxSpd;
  const arcStart = Math.PI * 0.75, arcEnd = Math.PI * 0.75 + Math.PI * 1.5 * spdR;
  ctx.strokeStyle = spdR > 0.8 ? '#ff2244' : spdR > 0.5 ? '#ffaa00' : '#00ff88';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(smX, smY, 42, arcStart, arcEnd); ctx.stroke();
  ctx.lineWidth = 1;

  // Needle
  const needleAngle = arcStart + Math.PI * 1.5 * spdR;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(smX, smY);
  ctx.lineTo(smX + Math.cos(needleAngle) * 35, smY + Math.sin(needleAngle) * 35);
  ctx.stroke();
  ctx.lineWidth = 1;

  // Speed text
  const mph = Math.floor(Math.abs(player.speed) * 25);
  ctx.font = '700 20px Orbitron';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(mph, smX, smY + 8);
  ctx.font = '400 10px Rajdhani';
  ctx.fillStyle = '#888';
  ctx.fillText('MPH', smX, smY + 22);
  ctx.textAlign = 'left';

  // === Vehicle Name ===
  ctx.font = '600 13px Rajdhani';
  ctx.fillStyle = '#aaa';
  ctx.fillText(player.name + ' [E: Switch]', 20, canvas.height - 70);

  // === Difficulty & Time ===
  ctx.font = '600 12px Rajdhani';
  ctx.fillStyle = '#666';
  const mins = Math.floor(gameTime / 3600);
  const secs = Math.floor((gameTime % 3600) / 60);
  ctx.fillText(`${DIFFICULTY[currentDifficulty].name} | ${mins}:${secs.toString().padStart(2, '0')}`, 20, 65);
}

// ---- Day/Night overlay ----
function renderDayNight() {
  const daylight = getDaylight();
  if (daylight < 0.9) {
    ctx.fillStyle = `rgba(5,5,25,${(1 - daylight) * 0.65})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}
