let renderer, scene, camera, sunLight;
let gameState = "menu", gfx = "medium", camSens = 5, lang = "en";

let crystals = parseInt(localStorage.getItem("ms_crystals") || "100", 10);
let unlocked = JSON.parse(localStorage.getItem("ms_unlocked") || "[0]");
let heroLevels = JSON.parse(localStorage.getItem("ms_levels") || "[1,1,1,1,1]");
let heroCostumes = JSON.parse(localStorage.getItem("ms_costumes") || "[0,0,0,0,0]");
let bestChap = parseInt(localStorage.getItem("ms_bestchap") || "0", 10);
let selectedHero = parseInt(localStorage.getItem("ms_selhero") || "0", 10);
let previewHeroIdx = selectedHero;

let previewObj = null, previewRot = 0, playerObj = null, currentWorld = null;
let enemies = [], projectiles = [], fxRings = [];
let activeChapter = 0, isFreeMission = false, freeMapIdx = 0;

let pHp = 100, pMaxHp = 100, pEn = 100, pMaxEn = 100;
let pVelY = 0, onGround = true, jumpTapTime = 0;
let camYaw = 0, camPitch = 0.35;
let shieldTimer = 0, dashTimer = 0, atkAnim = 0, ultCd = 0, walkTime = 0;
let joyX = 0, joyY = 0, joyTouchId = null, camTouchId = null, lastCamX = 0, lastCamY = 0;
let keys = {};

function initGame() {
  const canvas = document.getElementById("gameCanvas");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050b09);
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);

  scene.add(new THREE.HemisphereLight(0xd1fae5, 0x0f172a, 0.9));
  sunLight = new THREE.DirectionalLight(0xffffff, 1.25);
  sunLight.position.set(25, 45, 20);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  scene.add(sunLight);

  buildPreviewHero();
  renderLists();
  updateCrystalUI();
  bindControls();

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  requestAnimationFrame(loop);
}

function saveData() {
  localStorage.setItem("ms_crystals", crystals);
  localStorage.setItem("ms_unlocked", JSON.stringify(unlocked));
  localStorage.setItem("ms_levels", JSON.stringify(heroLevels));
  localStorage.setItem("ms_costumes", JSON.stringify(heroCostumes));
  localStorage.setItem("ms_bestchap", bestChap);
  localStorage.setItem("ms_selhero", selectedHero);
}

function updateCrystalUI() {
  document.getElementById("crystalDisplay").textContent = `⚡ Energy Crystals: ${crystals}`;
  document.getElementById("charCrystals").textContent = `⚡ ${crystals}`;
}

function buildPreviewHero() {
  if (previewObj) scene.remove(previewObj.group);
  previewObj = buildHeroMesh(previewHeroIdx, heroCostumes[previewHeroIdx] || 0);
  scene.add(previewObj.group);
  updateCharCard();
}

function updateCharCard() {
  const h = HERO_DATA[previewHeroIdx], isUnl = unlocked.includes(previewHeroIdx), lvl = heroLevels[previewHeroIdx] || 1;
  document.getElementById("heroName").textContent = `${h.name} (Lv.${lvl})`;
  document.getElementById("heroRole").textContent = h.role;
  document.getElementById("heroDesc").textContent = h.desc;
  document.getElementById("heroPowers").innerHTML = h.powers.map(p => `<span>${p}</span>`).join("");
  document.getElementById("upgradeBtn").textContent = `⬆ Upgrade (${lvl * 50}⚡)`;
  document.getElementById("heroSelectBtn").textContent = isUnl ? (selectedHero === previewHeroIdx ? "Selected ✓" : "Select Hero") : `Unlock (${h.cost}⚡)`;
}

function switchHero(d) { previewHeroIdx = (previewHeroIdx + d + HERO_DATA.length) % HERO_DATA.length; buildPreviewHero(); }
function cycleCostume() {
  const list = HERO_DATA[previewHeroIdx].costumes;
  heroCostumes[previewHeroIdx] = ((heroCostumes[previewHeroIdx] || 0) + 1) % list.length;
  saveData(); buildPreviewHero();
}
function upgradeHero() {
  if (!unlocked.includes(previewHeroIdx)) return alert("Unlock this hero first!");
  const cost = (heroLevels[previewHeroIdx] || 1) * 50;
  if (crystals < cost) return alert(`Need ${cost} Energy Crystals!`);
  crystals -= cost; heroLevels[previewHeroIdx] = (heroLevels[previewHeroIdx] || 1) + 1;
  saveData(); updateCrystalUI(); updateCharCard();
}
function selectHero() {
  const h = HERO_DATA[previewHeroIdx];
  if (!unlocked.includes(previewHeroIdx)) {
    if (crystals >= h.cost) {
      crystals -= h.cost; unlocked.push(previewHeroIdx); selectedHero = previewHeroIdx;
      saveData(); updateCrystalUI(); updateCharCard();
    } else alert(`Need ${h.cost} Crystals or clear Story Chapters to unlock ${h.name}!`);
    return;
  }
  selectedHero = previewHeroIdx; saveData(); updateCharCard();
}

function renderLists() {
  const cl = document.getElementById("chaptersList"); cl.innerHTML = "";
  STORY_CHAPTERS.forEach((c, idx) => {
    const locked = idx > bestChap, d = document.createElement("div");
    d.className = "list-item";
    d.innerHTML = `<div><h4>Ch ${c.ch}: ${c.title}</h4><p>${WORLD_MAPS[c.map].name} • Reward: ${c.reward}⚡</p></div><span>${locked ? "🔒" : "▶ Play"}</span>`;
    d.onclick = () => { if (!locked) startMission(idx, false); else alert("Complete previous chapters first!"); };
    cl.appendChild(d);
  });
  const ml = document.getElementById("mapsList"); ml.innerHTML = "";
  WORLD_MAPS.forEach(m => {
    const d = document.createElement("div"); d.className = "list-item";
    d.innerHTML = `<div><h4>${m.name}</h4><p>${m.desc}</p></div><span>▶ Enter</span>`;
    d.onclick = () => startMission(m.id, true);
    ml.appendChild(d);
  });
}
function openMenu(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  document.getElementById("hud").classList.add("hidden");
  stopMusic();
  if (id === "charMenu") { gameState = "char"; cleanupWorld(); buildPreviewHero(); }
  else { gameState = "menu"; if (id === "chaptersMenu" || id === "missionsMenu") renderLists(); }
}

function startStoryOrContinue(cont) { startMission(cont ? Math.min(bestChap, STORY_CHAPTERS.length - 1) : 0, false); }

function cleanupWorld() {
  if (currentWorld) { scene.remove(currentWorld.worldGroup); currentWorld = null; }
  if (playerObj) { scene.remove(playerObj.group); playerObj = null; }
  enemies.forEach(e => scene.remove(e.group)); enemies = [];
  projectiles.forEach(p => scene.remove(p.mesh)); projectiles = [];
  fxRings.forEach(r => scene.remove(r.mesh)); fxRings = [];
}

function startMission(index, freeMode) {
  initSfx(); startMusic();
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById("hud").classList.remove("hidden");
  if (previewObj) { scene.remove(previewObj.group); previewObj = null; }
  cleanupWorld();

  isFreeMission = freeMode; activeChapter = freeMode ? 0 : index;
  freeMapIdx = freeMode ? index : STORY_CHAPTERS[index].map;
  currentWorld = buildWorldScene(scene, freeMapIdx, gfx);
  playerObj = buildHeroMesh(selectedHero, heroCostumes[selectedHero] || 0);
  scene.add(playerObj.group);

  const lvl = heroLevels[selectedHero] || 1;
  pMaxHp = 100 + (lvl - 1) * 25; pHp = pMaxHp;
  pMaxEn = 100 + (lvl - 1) * 15; pEn = pMaxEn;
  pVelY = 0; onGround = true; camYaw = 0; shieldTimer = 0; dashTimer = 0; ultCd = 0;

  const eList = freeMode ? ["soldier", "robot", "warrior", "drone"] : STORY_CHAPTERS[activeChapter].enemies;
  eList.forEach((etype, i) => {
    const e = buildEnemyMesh(etype), a = (i / eList.length) * Math.PI * 2;
    const dist = etype === "architect" ? 20 : 14 + (i % 3) * 4;
    e.group.position.set(Math.sin(a) * dist, e.cfg.fly ? 2.6 : 0, -Math.cos(a) * dist);
    scene.add(e.group); enemies.push(e);
  });

  document.getElementById("hudHeroName").textContent = HERO_DATA[selectedHero].name;
  const sb = document.getElementById("storyBox");
  sb.textContent = freeMode ? `${WORLD_MAPS[freeMapIdx].name} — Free Patrol` : STORY_CHAPTERS[activeChapter][lang];
  sb.classList.remove("hidden");
  setTimeout(() => sb.classList.add("hidden"), 4500);
  gameState = "play"; updateHud();
}

function togglePause() {
  if (gameState === "play") { gameState = "paused"; stopMusic(); document.getElementById("pauseMenu").classList.add("active"); }
  else if (gameState === "paused") { gameState = "play"; startMusic(); document.getElementById("pauseMenu").classList.remove("active"); }
}
function restartMission() { startMission(isFreeMission ? freeMapIdx : activeChapter, isFreeMission); }
function quitToMenu() { cleanupWorld(); openMenu("mainMenu"); buildPreviewHero(); }
function nextChapter() { if (activeChapter + 1 < STORY_CHAPTERS.length) startMission(activeChapter + 1, false); else quitToMenu(); }

function applySettings() {
  gfx = document.getElementById("gfxSel").value;
  camSens = parseInt(document.getElementById("sensRange").value, 10);
  lang = document.getElementById("langSel").value;
  renderer.shadowMap.enabled = gfx !== "low";
  renderer.setPixelRatio(gfx === "high" ? Math.min(window.devicePixelRatio, 2) : (gfx === "medium" ? 1.25 : 0.9));
}

function doMeleeAttack() {
  if (gameState !== "play" || !playerObj) return;
  atkAnim = 0.28; sfxHit();
  const dmg = 22 + ((heroLevels[selectedHero] || 1) - 1) * 6;
  const fwd = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerObj.group.rotation.y);
  enemies.slice().forEach(e => {
    if (e.group.position.distanceTo(playerObj.group.position) < 3.8) {
      damageEnemy(e, dmg);
      e.group.position.addScaledVector(fwd, 1.1);
    }
  });
}

function doEnergyBlast() {
  if (gameState !== "play" || !playerObj || pEn < 12) return;
  pEn -= 12; atkAnim = 0.22; sfxBlast(HERO_DATA[selectedHero].pitch);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), new THREE.MeshBasicMaterial({ color: playerObj.glowColor }));
  const dir = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerObj.group.rotation.y);
  mesh.position.copy(playerObj.group.position).add(new THREE.Vector3(0, 1.45, 0)).addScaledVector(dir, 0.9);
  scene.add(mesh);
  projectiles.push({ mesh, dir, speed: 28, dmg: 26 + ((heroLevels[selectedHero] || 1) - 1) * 7, life: 1.8, friendly: true });
}

function doShield() {
  if (gameState !== "play" || !playerObj || pEn < 20) return;
  pEn -= 20; shieldTimer = 4.0; sfxShield();
  playerObj.shieldMesh.visible = true;
  if (selectedHero === 3) { playerObj.armorMat.transparent = true; playerObj.armorMat.opacity = 0.35; }
}

function doDash() {
  if (gameState !== "play" || !playerObj || pEn < 15) return;
  pEn -= 15; dashTimer = 0.2; sfxDash();
  spawnRing(playerObj.group.position, playerObj.glowColor, 2.5);
}

function doJump() {
  if (gameState !== "play") return;
  const now = performance.now();
  if (onGround) {
    pVelY = (now - jumpTapTime < 350) ? 14.5 : 9.5;
    onGround = false; sfxJump();
  }
  jumpTapTime = now;
}
function doUlt() {
  if (gameState !== "play" || !playerObj || ultCd > 0 || pEn < 40) return;
  pEn -= 40; ultCd = 7.0; atkAnim = 0.5; sfxUlt();
  spawnRing(playerObj.group.position, playerObj.glowColor, 12.0);
  const dmg = 90 + ((heroLevels[selectedHero] || 1) - 1) * 20;
  enemies.slice().forEach(e => {
    if (e.group.position.distanceTo(playerObj.group.position) < 12.5) damageEnemy(e, dmg);
  });
}

function spawnRing(pos, col, maxScale) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.9, 24),
    new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(pos.x, 0.25, pos.z);
  scene.add(mesh);
  fxRings.push({ mesh, life: 0.5, maxScale });
}

function damageEnemy(e, dmg) {
  e.hp -= dmg;
  if (e.hp <= 0) {
    spawnRing(e.group.position, e.cfg.glow, 3.0);
    scene.remove(e.group);
    const idx = enemies.indexOf(e);
    if (idx > -1) enemies.splice(idx, 1);
    crystals += e.cfg.boss ? 50 : 12;
    saveData(); updateCrystalUI();
    if (enemies.length === 0) finishMission(true);
  }
}

function finishMission(won) {
  gameState = "end"; stopMusic();
  const title = document.getElementById("endTitle"), desc = document.getElementById("endDesc"), nBtn = document.getElementById("nextChapBtn");
  if (won) {
    sfxVictory();
    const rew = isFreeMission ? 40 : STORY_CHAPTERS[activeChapter].reward;
    crystals += rew;
    let extra = "";
    if (!isFreeMission) {
      if (activeChapter + 1 > bestChap) bestChap = activeChapter + 1;
      const ul = STORY_CHAPTERS[activeChapter].unlock;
      if (ul >= 0 && !unlocked.includes(ul)) { unlocked.push(ul); extra = `\nUnlocked Hero: ${HERO_DATA[ul].name}!`; }
    }
    saveData(); updateCrystalUI();
    title.textContent = "MISSION COMPLETE!";
    desc.textContent = `Victory! Earned +${rew} Energy Crystals!${extra}`;
    nBtn.style.display = (!isFreeMission && activeChapter + 1 < STORY_CHAPTERS.length) ? "block" : "none";
  } else {
    title.textContent = "DEFEATED!";
    desc.textContent = "Use Shield, Quantum Dash & Energy Blast to defeat your foes!";
    nBtn.style.display = "none";
  }
  document.getElementById("endMenu").classList.add("active");
}

function bindControls() {
  const jb = document.getElementById("joyBase"), jk = document.getElementById("joyKnob");
  const updateJoy = (cx, cy) => {
    const r = jb.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
    const maxR = r.width / 2 - 16, dist = Math.min(maxR, Math.hypot(dx, dy)), ang = Math.atan2(dy, dx);
    const nx = Math.cos(ang) * dist, ny = Math.sin(ang) * dist;
    jk.style.transform = `translate(${nx}px, ${ny}px)`;
    joyX = nx / maxR; joyY = ny / maxR;
  };
  jb.addEventListener("touchstart", e => { e.preventDefault(); initSfx(); joyTouchId = e.changedTouches[0].identifier; updateJoy(e.changedTouches[0].clientX, e.changedTouches[0].clientY); }, { passive: false });
  jb.addEventListener("touchmove", e => { e.preventDefault(); for (let t of e.changedTouches) if (t.identifier === joyTouchId) updateJoy(t.clientX, t.clientY); }, { passive: false });
  const endJoy = e => { for (let t of e.changedTouches) if (t.identifier === joyTouchId) { joyTouchId = null; joyX = 0; joyY = 0; jk.style.transform = "translate(0,0)"; } };
  jb.addEventListener("touchend", endJoy); jb.addEventListener("touchcancel", endJoy);

  const cvs = document.getElementById("gameCanvas");
  cvs.addEventListener("touchstart", e => { if (camTouchId === null) { camTouchId = e.changedTouches[0].identifier; lastCamX = e.changedTouches[0].clientX; lastCamY = e.changedTouches[0].clientY; } }, { passive: true });
  cvs.addEventListener("touchmove", e => {
    for (let t of e.changedTouches) if (t.identifier === camTouchId) {
      const dx = t.clientX - lastCamX, dy = t.clientY - lastCamY;
      lastCamX = t.clientX; lastCamY = t.clientY;
      if (gameState === "char") previewRot += dx * 0.012;
      else if (gameState === "play") {
        camYaw -= dx * 0.0014 * camSens;
        camPitch = Math.max(0.08, Math.min(0.95, camPitch + dy * 0.001 * camSens));
      }
    }
  }, { passive: true });
  cvs.addEventListener("touchend", e => { for (let t of e.changedTouches) if (t.identifier === camTouchId) camTouchId = null; });

  const tap = (id, fn) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("touchstart", e => { e.preventDefault(); initSfx(); fn(); }, { passive: false });
    el.addEventListener("mousedown", e => { e.preventDefault(); initSfx(); fn(); });
  };
  tap("btnAtk", doMeleeAttack); tap("btnBlast", doEnergyBlast); tap("btnShield", doShield);
  tap("btnDash", doDash); tap("btnJump", doJump); tap("btnUlt", doUlt);

  window.addEventListener("keydown", e => { keys[e.code] = true; if (e.code === "Space") doJump(); if (e.code === "KeyJ") doMeleeAttack(); if (e.code === "KeyK") doEnergyBlast(); if (e.code === "KeyL") doShield(); if (e.code === "ShiftLeft") doDash(); if (e.code === "KeyU") doUlt(); });
  window.addEventListener("keyup", e => keys[e.code] = false);
}

function updateHud() {
  document.getElementById("hpBar").style.width = Math.max(0, (pHp / pMaxHp) * 100) + "%";
  document.getElementById("enBar").style.width = Math.max(0, (pEn / pMaxEn) * 100) + "%";
  document.getElementById("objText").textContent = `Enemies Left: ${enemies.length}`;
  const boss = enemies.find(e => e.cfg.boss || e.cfg.name === "Reactor Titan");
  const bw = document.getElementById("bossBarWrap");
  if (boss) {
    bw.classList.remove("hidden");
    document.getElementById("bossName").textContent = boss.cfg.name;
    document.getElementById("bossBar").style.width = Math.max(0, (boss.hp / boss.maxHp) * 100) + "%";
  } else bw.classList.add("hidden");

  const mm = document.getElementById("minimap").getContext("2d");
  mm.clearRect(0, 0, 68, 68);
  mm.fillStyle = "#10b981"; mm.beginPath(); mm.arc(34, 34, 4, 0, Math.PI * 2); mm.fill();
  if (playerObj) {
    enemies.forEach(e => {
      const dx = (e.group.position.x - playerObj.group.position.x) * 0.7;
      const dz = (e.group.position.z - playerObj.group.position.z) * 0.7;
      mm.fillStyle = e.cfg.boss ? "#fbbf24" : "#ef4444";
      mm.beginPath(); mm.arc(Math.max(4, Math.min(64, 34 + dx)), Math.max(4, Math.min(64, 34 + dz)), e.cfg.boss ? 4 : 3, 0, Math.PI * 2); mm.fill();
    });
  }
}
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;

  if ((gameState === "menu" || gameState === "char") && previewObj) {
    previewRot += dt * 0.45;
    previewObj.group.rotation.y = previewRot;
    camera.position.set(0, 1.8, 4.6);
    camera.lookAt(0, 1.35, 0);
  } else if (gameState === "play" && playerObj) {
    pEn = Math.min(pMaxEn, pEn + 12 * dt);
    if (ultCd > 0) ultCd -= dt;
    if (shieldTimer > 0) {
      shieldTimer -= dt;
      playerObj.shieldMesh.rotation.y += dt * 2.5;
      if (shieldTimer <= 0) { playerObj.shieldMesh.visible = false; playerObj.armorMat.opacity = 1; playerObj.armorMat.transparent = false; }
    }

    // Input Movement
    let ix = joyX, iy = joyY;
    if (keys["KeyA"] || keys["ArrowLeft"]) ix = -1;
    if (keys["KeyD"] || keys["ArrowRight"]) ix = 1;
    if (keys["KeyW"] || keys["ArrowUp"]) iy = -1;
    if (keys["KeyS"] || keys["ArrowDown"]) iy = 1;

    const moveMag = Math.min(1, Math.hypot(ix, iy));
    if (dashTimer > 0) {
      dashTimer -= dt;
      const fwd = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerObj.group.rotation.y);
      playerObj.group.position.addScaledVector(fwd, 26 * dt);
    } else if (moveMag > 0.08) {
      const spd = (selectedHero === 2 ? 10.5 : 8.2) * (moveMag > 0.75 ? 1.25 : 0.75);
      const fwd = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
      const moveVec = fwd.multiplyScalar(-iy).add(right.multiplyScalar(ix)).normalize();
      playerObj.group.position.addScaledVector(moveVec, spd * dt);
      playerObj.group.rotation.y = Math.atan2(-moveVec.x, -moveVec.z);
      walkTime += dt * 11;
      playerObj.legL.rotation.x = Math.sin(walkTime) * 0.65;
      playerObj.legR.rotation.x = -Math.sin(walkTime) * 0.65;
      if (atkAnim <= 0) {
        playerObj.armL.rotation.x = -Math.sin(walkTime) * 0.5;
        playerObj.armR.rotation.x = Math.sin(walkTime) * 0.5;
      }
      if (playerObj.cape) playerObj.cape.rotation.x = 0.25 + Math.sin(walkTime) * 0.08;
    } else {
      playerObj.legL.rotation.x *= 0.85; playerObj.legR.rotation.x *= 0.85;
      if (atkAnim <= 0) { playerObj.armL.rotation.x *= 0.85; playerObj.armR.rotation.x *= 0.85; }
    }

    if (atkAnim > 0) { atkAnim -= dt; playerObj.armR.rotation.x = -1.7; }

    // Gravity & Bounds
    pVelY -= 25 * dt;
    playerObj.group.position.y += pVelY * dt;
    if (playerObj.group.position.y <= 0) { playerObj.group.position.y = 0; pVelY = 0; onGround = true; }
    const distFromCenter = Math.hypot(playerObj.group.position.x, playerObj.group.position.z);
    if (distFromCenter > 48) { const s = 48 / distFromCenter; playerObj.group.position.x *= s; playerObj.group.position.z *= s; }

    // Enemies & Boss AI
    const cloaked = selectedHero === 3 && shieldTimer > 0;
    enemies.forEach(e => {
      const toP = playerObj.group.position.clone().sub(e.group.position); toP.y = 0;
      const dist = toP.length();
      if (!cloaked && dist > 0.1) {
        toP.normalize(); e.group.lookAt(playerObj.group.position.x, e.group.position.y, playerObj.group.position.z);
        if (dist > (e.cfg.fly ? 8 : 2.3)) e.group.position.addScaledVector(toP, e.cfg.spd * dt);
      }
      e.atkTimer -= dt;
      if (!cloaked && e.atkTimer <= 0) {
        if (dist < 2.6 && !e.cfg.fly) {
          e.atkTimer = 1.3;
          pHp -= e.cfg.dmg * (shieldTimer > 0 ? 0.15 : 1);
          if (pHp <= 0) { pHp = 0; finishMission(false); }
        } else if ((e.cfg.fly || e.cfg.boss) && dist < 24) {
          e.atkTimer = e.cfg.boss ? 1.8 : 2.4;
          const pm = new THREE.Mesh(new THREE.SphereGeometry(0.26), new THREE.MeshBasicMaterial({ color: e.cfg.glow }));
          const d = playerObj.group.position.clone().add(new THREE.Vector3(0, 1.2, 0)).sub(e.group.position).normalize();
          pm.position.copy(e.group.position).add(new THREE.Vector3(0, 1.2, 0));
          scene.add(pm);
          projectiles.push({ mesh: pm, dir: d, speed: 16, dmg: e.cfg.dmg, life: 2.2, friendly: false });
        }
      }
      if (e.cfg.boss) {
        e.teleportTimer += dt;
        if (e.teleportTimer > 6.5) {
          e.teleportTimer = 0;
          const ang = Math.random() * Math.PI * 2;
          e.group.position.set(Math.cos(ang) * 16, 0, Math.sin(ang) * 16);
          spawnRing(e.group.position, 0x10b981, 3.5);
        }
      }
    });

    // Projectiles & FX
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i]; p.life -= dt;
      p.mesh.position.addScaledVector(p.dir, p.speed * dt);
      let hit = p.life <= 0;
      if (p.friendly) {
        for (let j = enemies.length - 1; j >= 0; j--) {
          if (p.mesh.position.distanceTo(enemies[j].group.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < 1.6) {
            damageEnemy(enemies[j], p.dmg); hit = true; break;
          }
        }
      } else if (p.mesh.position.distanceTo(playerObj.group.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < 1.3) {
        pHp -= p.dmg * (shieldTimer > 0 ? 0.15 : 1); hit = true;
        if (pHp <= 0) { pHp = 0; finishMission(false); }
      }
      if (hit) { scene.remove(p.mesh); projectiles.splice(i, 1); }
    }

    for (let i = fxRings.length - 1; i >= 0; i--) {
      const r = fxRings[i]; r.life -= dt;
      const sc = 1 + (1 - r.life / 0.5) * r.maxScale;
      r.mesh.scale.set(sc, sc, 1); r.mesh.material.opacity = Math.max(0, r.life * 1.6);
      if (r.life <= 0) { scene.remove(r.mesh); fxRings.splice(i, 1); }
    }

    if (currentWorld) {
      if (currentWorld.rainPoints) {
        currentWorld.rainPoints.position.set(playerObj.group.position.x, 0, playerObj.group.position.z);
        const arr = currentWorld.rainPoints.geometry.attributes.position.array;
        for (let i = 1; i < arr.length; i += 3) { arr[i] -= dt * 28; if (arr[i] < 0) arr[i] = 24; }
        currentWorld.rainPoints.geometry.attributes.position.needsUpdate = true;
      }
      currentWorld.animObjs.forEach(o => {
        if (o.spin) o.mesh.rotation.z += dt * 1.5;
        if (o.float) o.mesh.position.y = o.baseY + Math.sin(now * 0.002 + o.phase) * 1.1;
      });
    }

    const camDist = 6.2;
    camera.position.set(
      playerObj.group.position.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      playerObj.group.position.y + 1.6 + Math.sin(camPitch) * camDist,
      playerObj.group.position.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
    );
    camera.lookAt(playerObj.group.position.x, playerObj.group.position.y + 1.4, playerObj.group.position.z);
    updateHud();
  }

  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
window.addEventListener("DOMContentLoaded", initGame);
          
