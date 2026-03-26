// ============================================================
// ENTITIES: Player, Police, Traffic
// ============================================================

// ---- Player ----
let player = null;
const vehicleOrder = ['sports', 'bike', 'truck'];
let vehicleSwitchSpots = []; // locations where player can switch

function createPlayer(vType) {
  const v = VEHICLES[vType];
  return {
    x: 40 * TILE + TILE / 2, y: 60 * TILE + TILE / 2,
    angle: 0, speed: 0, vx: 0, vy: 0,
    type: vType, maxSpd: v.maxSpd, acc: v.acc, hand: v.hand, fric: v.fric,
    w: v.w, h: v.h, col: v.col, name: v.name,
    health: v.dur, maxHealth: v.dur,
    boost: 100, maxBoost: 100, boosting: false, boostCooldown: 0,
    drifting: false, driftTrails: [], switchCooldown: 0,
    lastDamageTime: 0
  };
}

function switchVehicle() {
  if (player.switchCooldown > 0) return;
  const idx = vehicleOrder.indexOf(player.type);
  const next = vehicleOrder[(idx + 1) % vehicleOrder.length];
  const v = VEHICLES[next];
  player.type = next; player.maxSpd = v.maxSpd; player.acc = v.acc;
  player.hand = v.hand; player.fric = v.fric;
  player.w = v.w; player.h = v.h; player.col = v.col; player.name = v.name;
  player.maxHealth = v.dur; player.health = Math.min(player.health, v.dur);
  player.switchCooldown = 60;
}

function updatePlayer(keys, dt) {
  if (player.switchCooldown > 0) player.switchCooldown--;
  const diff = DIFFICULTY[currentDifficulty];

  // Boost
  player.boosting = keys.space && player.boost > 0;
  if (player.boosting) { player.boost = Math.max(0, player.boost - 0.8); }
  else if (player.boostCooldown <= 0) { player.boost = Math.min(player.maxBoost, player.boost + 0.15); }
  if (player.boost <= 0) player.boostCooldown = 90;
  if (player.boostCooldown > 0) player.boostCooldown--;

  const boostMul = player.boosting ? 1.5 : 1;
  const effectiveMax = player.maxSpd * boostMul * (player.health / player.maxHealth * 0.3 + 0.7);

  // Acceleration
  if (keys.up) player.speed += player.acc * boostMul;
  if (keys.down) player.speed -= player.acc * 0.6;
  player.speed = clamp(player.speed, -effectiveMax * 0.35, effectiveMax);

  // Steering
  player.drifting = keys.shift && Math.abs(player.speed) > 1;
  const turnMul = player.drifting ? 1.4 : 1;
  if (Math.abs(player.speed) > 0.3) {
    const dir = player.speed > 0 ? 1 : -1;
    if (keys.left) player.angle -= player.hand * turnMul * dir;
    if (keys.right) player.angle += player.hand * turnMul * dir;
  }

  // Physics: decompose velocity into forward and lateral
  const fx = Math.sin(player.angle), fy = -Math.cos(player.angle);
  const lx = Math.cos(player.angle), ly = Math.sin(player.angle);

  // Set velocity from speed (simplified)
  player.vx = fx * player.speed;
  player.vy = fy * player.speed;

  // With drift, add lateral sliding
  if (player.drifting && Math.abs(player.speed) > 2) {
    const latForce = player.speed * 0.15 * (keys.left ? 1 : keys.right ? -1 : 0);
    player.vx += lx * latForce;
    player.vy += ly * latForce;
  }

  // Friction
  player.speed *= player.fric;
  if (Math.abs(player.speed) < 0.05) player.speed = 0;

  // Rain reduces traction
  if (typeof weatherRain !== 'undefined' && weatherRain > 0.5) {
    player.speed *= 0.997;
    if (player.drifting) player.speed *= 0.995;
  }

  // Drift trails
  if (player.drifting && Math.abs(player.speed) > 2) {
    player.driftTrails.push({ x: player.x, y: player.y, age: 0 });
    if (player.driftTrails.length > 200) player.driftTrails.shift();
  }
  player.driftTrails.forEach(t => t.age++);
  player.driftTrails = player.driftTrails.filter(t => t.age < 180);

  // Try to move
  const newX = player.x + player.vx;
  const newY = player.y + player.vy;
  const collision = tryMoveEntity(player, newX, newY);
  if (collision && Math.abs(player.speed) > 2) {
    damageEntity(player, Math.abs(player.speed) * 3);
    playCrash();
    screenShake = 8;
  }

  // Keep in bounds
  player.x = clamp(player.x, 20, WORLD_W - 20);
  player.y = clamp(player.y, 20, WORLD_H - 20);
}

// ---- Collision ----
let screenShake = 0;

function checkCollision(x, y, angle, w, h) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const hw = w / 2, hh = h / 2;
  const pts = [
    { x: x + (-hw * cos - (-hh) * sin), y: y + (-hw * sin + (-hh) * cos) },
    { x: x + (hw * cos - (-hh) * sin), y: y + (hw * sin + (-hh) * cos) },
    { x: x + (hw * cos - hh * sin), y: y + (hw * sin + hh * cos) },
    { x: x + (-hw * cos - hh * sin), y: y + (-hw * sin + hh * cos) },
    { x: x, y: y } // center
  ];
  for (const p of pts) {
    const col = Math.floor(p.x / TILE), row = Math.floor(p.y / TILE);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return true;
    if (mapGrid[row][col].type === T_BLDG) return true;
  }
  return false;
}

function tryMoveEntity(ent, newX, newY) {
  if (!checkCollision(newX, newY, ent.angle, ent.w, ent.h)) {
    ent.x = newX; ent.y = newY; return false;
  }
  if (!checkCollision(newX, ent.y, ent.angle, ent.w, ent.h)) {
    ent.x = newX; ent.speed *= 0.4; return true;
  }
  if (!checkCollision(ent.x, newY, ent.angle, ent.w, ent.h)) {
    ent.y = newY; ent.speed *= 0.4; return true;
  }
  ent.speed *= -0.2;
  return true;
}

function damageEntity(ent, dmg) {
  ent.health -= dmg;
  ent.lastDamageTime = performance.now();
}

// ---- Police ----
let policeUnits = [];
let policeSpawnTimer = 0;

function createPolice(type) {
  const pt = POLICE_TYPES[type];
  const diff = DIFFICULTY[currentDifficulty];
  // Spawn on a road 15-35 tiles away from the player
  let sx, sy, attempts = 0;
  const roadPositions = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 119];
  do {
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = rand(15, 35) * TILE;
    sx = player.x + Math.cos(angle) * spawnDist;
    sy = player.y + Math.sin(angle) * spawnDist;
    // Snap to nearest road position
    let bestRoadCol = roadPositions[0], bestRoadRow = roadPositions[0];
    let bestDC = Infinity, bestDR = Infinity;
    for (const rp of roadPositions) {
      if (Math.abs(rp * TILE - sx) < bestDC) { bestDC = Math.abs(rp * TILE - sx); bestRoadCol = rp; }
      if (Math.abs(rp * TILE - sy) < bestDR) { bestDR = Math.abs(rp * TILE - sy); bestRoadRow = rp; }
    }
    // Pick the closer road axis
    if (bestDC < bestDR) { sx = bestRoadCol * TILE + TILE / 2; sy = clamp(sy, 2 * TILE, (ROWS - 3) * TILE); }
    else { sy = bestRoadRow * TILE + TILE / 2; sx = clamp(sx, 2 * TILE, (COLS - 3) * TILE); }
    attempts++;
  } while (attempts < 5 && dist(sx, sy, player.x, player.y) < 12 * TILE);
  // Clamp to world bounds
  sx = clamp(sx, 2 * TILE, (COLS - 3) * TILE);
  sy = clamp(sy, 2 * TILE, (ROWS - 3) * TILE);

  return {
    x: sx, y: sy, angle: 0, speed: 0, vx: 0, vy: 0,
    type, w: pt.w, h: pt.h, col: pt.col,
    maxSpd: pt.maxSpd * diff.spdMul, acc: pt.acc, hand: pt.hand, fric: pt.fric,
    health: 200, maxHealth: 200,
    path: [], pathIdx: 0, recalcTimer: 0,
    lastDamageTime: 0, active: true,
    behavior: Math.random() > 0.5 ? 'chase' : 'intercept'
  };
}

function updatePolice(frameCount) {
  const diff = DIFFICULTY[currentDifficulty];
  const cfg = WANTED_CFG[Math.min(wantedLevel - 1, 4)];

  // Spawn new police (first one spawns immediately, then every 3-5 seconds)
  policeSpawnTimer++;
  const spawnDelay = policeUnits.length === 0 ? 60 : Math.min(cfg.interval, 200) * diff.reactMul;
  if (policeUnits.length < cfg.max && policeSpawnTimer > spawnDelay) {
    policeSpawnTimer = 0;
    const type = cfg.types[randInt(0, cfg.types.length - 1)];
    policeUnits.push(createPolice(type));
  }

  // Update each police unit
  for (const p of policeUnits) {
    if (!p.active) continue;

    // Recalculate A* path periodically
    p.recalcTimer--;
    if (p.recalcTimer <= 0) {
      p.recalcTimer = Math.floor(40 + Math.random() * 40); // every ~40-80 frames
      const startNode = findNearestNode(p.x, p.y);
      let targetX = player.x, targetY = player.y;

      // Predictive interception for hard difficulty / high wanted
      if ((cfg.predict || diff.name === 'HARD') && p.behavior === 'intercept') {
        const predTime = 60; // predict 1 second ahead
        targetX = player.x + player.vx * predTime;
        targetY = player.y + player.vy * predTime;
        targetX = clamp(targetX, 0, WORLD_W);
        targetY = clamp(targetY, 0, WORLD_H);
      }

      const endNode = findNearestNode(targetX, targetY);
      p.path = aStar(startNode, endNode);
      p.pathIdx = 0;
    }

    // Follow path
    if (p.path.length > 0 && p.pathIdx < p.path.length) {
      const targetNode = graphNodes[p.path[p.pathIdx]];
      const dx = targetNode.x - p.x, dy = targetNode.y - p.y;
      const d = Math.sqrt(dx * dx + dy * dy);

      if (d < 30) {
        p.pathIdx++;
      } else {
        // Steer toward target
        const targetAngle = Math.atan2(dx, -dy);
        const diff2 = angleDiff(p.angle, targetAngle);
        p.angle += clamp(diff2, -p.hand * 1.2, p.hand * 1.2);
        // Accelerate
        p.speed += p.acc;
        p.speed = Math.min(p.speed, p.maxSpd);
      }
    } else {
      // No path: drive directly toward player
      const dx = player.x - p.x, dy = player.y - p.y;
      const targetAngle = Math.atan2(dx, -dy);
      const diff2 = angleDiff(p.angle, targetAngle);
      p.angle += clamp(diff2, -p.hand, p.hand);
      p.speed += p.acc * 0.5;
      p.speed = Math.min(p.speed, p.maxSpd * 0.6);
    }

    // Friction
    p.speed *= p.fric;

    // Move
    const nx = p.x + Math.sin(p.angle) * p.speed;
    const ny = p.y + (-Math.cos(p.angle)) * p.speed;
    tryMoveEntity(p, nx, ny);
    p.x = clamp(p.x, 10, WORLD_W - 10);
    p.y = clamp(p.y, 10, WORLD_H - 10);

    // Check collision with player
    const pd = dist(p.x, p.y, player.x, player.y);
    if (pd < (p.w + player.w) / 2 + 5) {
      damageEntity(player, 8);
      p.speed *= -0.5;
      player.speed *= 0.5;
      screenShake = 6;
      playCrash();
    }
  }

  policeUnits = policeUnits.filter(p => p.active);
}

// ---- Traffic ----
let trafficVehicles = [];
const TRAFFIC_COLORS = ['#2a6e3f','#6e2a2a','#2a3e6e','#6e5a2a','#4a2a6e','#2a6e6e','#6e6e2a'];

function spawnTraffic() {
  trafficVehicles = [];
  const roadPositions = [10, 20, 30, 50, 60, 70, 90, 100, 110];
  for (let i = 0; i < 40; i++) {
    const isH = Math.random() > 0.5;
    const roadP = roadPositions[randInt(0, roadPositions.length - 1)];
    const pos = rand(5, 115) * TILE;
    trafficVehicles.push({
      x: isH ? pos : (roadP + 0.5) * TILE,
      y: isH ? (roadP + 0.5) * TILE : pos,
      angle: isH ? (Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2) : (Math.random() > 0.5 ? 0 : Math.PI),
      speed: rand(0.5, 1.5),
      w: 12, h: 24,
      col: TRAFFIC_COLORS[randInt(0, TRAFFIC_COLORS.length - 1)]
    });
  }
}

function updateTraffic() {
  for (const t of trafficVehicles) {
    t.x += Math.sin(t.angle) * t.speed;
    t.y += -Math.cos(t.angle) * t.speed;
    // Wrap around
    if (t.x < 0) t.x = WORLD_W; if (t.x > WORLD_W) t.x = 0;
    if (t.y < 0) t.y = WORLD_H; if (t.y > WORLD_H) t.y = 0;
    // Collision with player
    const d = dist(t.x, t.y, player.x, player.y);
    if (d < 20) {
      damageEntity(player, 5);
      t.speed = 0;
      player.speed *= 0.6;
      screenShake = 4;
      playCrash();
    }
  }
}

// ---- Wanted Level ----
let wantedLevel = 1, maxWanted = 1, wantedTimer = 0, escapeTimer = 0;

function updateWanted(frameCount) {
  const diff = DIFFICULTY[currentDifficulty];
  wantedTimer++;
  if (wantedTimer > 600 / diff.wantedMul && wantedLevel < 5) {
    wantedLevel++;
    maxWanted = Math.max(maxWanted, wantedLevel);
    wantedTimer = 0;
  }

  // Escape mechanic: if far from all police
  let nearest = Infinity;
  for (const p of policeUnits) nearest = Math.min(nearest, dist(p.x, p.y, player.x, player.y));
  if (nearest > 600 && policeUnits.length > 0) {
    escapeTimer++;
    if (escapeTimer > 300) { // 5 seconds far away
      if (wantedLevel > 1) wantedLevel--;
      escapeTimer = 0;
    }
  } else {
    escapeTimer = 0;
  }
}
