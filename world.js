const WORLD_MAPS = [
  { id: 0, name: "Destroyed Metropolis", desc: "Ruined futuristic city, skyscrapers & rooftops", sky: 0x09131c, ground: 0x1e293b, fog: 0x0f172a, rain: true },
  { id: 1, name: "Secret Laboratory", desc: "Advanced underground lab & green energy reactors", sky: 0x04120c, ground: 0x0f172a, fog: 0x064e3b, rain: false },
  { id: 2, name: "Alien Dimension", desc: "Strange violet planet, floating rocks & monoliths", sky: 0x1e0936, ground: 0x2e1065, fog: 0x3b0764, rain: false },
  { id: 3, name: "Quantum Realm", desc: "Multiverse portals & cosmic energy platforms", sky: 0x020617, ground: 0x0f172a, fog: 0x1e1b4b, rain: false },
  { id: 4, name: "The Architect's Fortress", desc: "Dark citadel & final boss battle arena", sky: 0x0a0505, ground: 0x18181b, fog: 0x271206, rain: true }
];

const STORY_CHAPTERS = [
  { ch: 1, title: "Awakening", map: 0, enemies: ["soldier", "soldier", "soldier"], reward: 60, unlock: -1,
    en: "Your emerald core awakens! Defeat the scouts and master your powers.",
    hi: "Tumhari green energy jaag chuki hai! Dushmanon ko hara kar apni shakti azmao!" },
  { ch: 2, title: "City Under Attack", map: 0, enemies: ["soldier", "soldier", "robot", "drone"], reward: 80, unlock: -1,
    en: "Metropolis is under siege! Clear the streets and sky drones.",
    hi: "Metropolis par hamla hua hai! Robots aur Sky Drones ko khatam karo!" },
  { ch: 3, title: "The Laboratory", map: 1, enemies: ["robot", "robot", "miniboss"], reward: 100, unlock: 1,
    en: "Infiltrate the Secret Lab and defeat the Reactor Titan! (Unlocks INFERNO)",
    hi: "Secret Lab mein ghuso aur Reactor Titan ko harao! (INFERNO unlock hoga)" },
  { ch: 4, title: "First Encounter", map: 1, enemies: ["elite", "drone", "architect"], reward: 120, unlock: -1,
    en: "THE ARCHITECT appears! Survive his cosmic assault!",
    hi: "THE ARCHITECT saamne aa gaya hai! Uski cosmic powers se muqabla karo!" },
  { ch: 5, title: "The Lost Dimension", map: 2, enemies: ["creature", "creature", "drone", "warrior"], reward: 130, unlock: 2,
    en: "Explore the Alien Dimension and stop the Void Creatures! (Unlocks VOLT)",
    hi: "Alien Dimension mein khatarnak creatures ko roko! (VOLT unlock hoga)" },
  { ch: 6, title: "New Allies", map: 2, enemies: ["warrior", "creature", "elite", "miniboss"], reward: 150, unlock: 3,
    en: "Break the enemy stronghold to rescue allies! (Unlocks PHANTOM)",
    hi: "Dushman ka adda todo aur naye heroes ko azaad karo! (PHANTOM unlock hoga)" },
  { ch: 7, title: "The Portal", map: 3, enemies: ["drone", "creature", "elite", "miniboss"], reward: 170, unlock: 4,
    en: "Enter the Quantum Realm and stabilize the portals! (Unlocks NOVA)",
    hi: "Quantum Realm ke portals bachao! (NOVA unlock hoga)" },
  { ch: 8, title: "The Invasion", map: 0, enemies: ["soldier", "robot", "warrior", "drone", "elite"], reward: 180, unlock: -1,
    en: "The Architect's army invades the city! Hold the line!",
    hi: "Dushmanon ki poori fauj shehar mein aa gayi hai! Sabko harao!" },
  { ch: 9, title: "The Final Gate", map: 4, enemies: ["warrior", "elite", "elite", "miniboss"], reward: 200, unlock: -1,
    en: "Breach The Architect's Fortress and unlock the Final Arena!",
    hi: "Fortress ka gate todo aur aakhri jung ke liye tayyar ho jao!" },
  { ch: 10, title: "Doomsday", map: 4, enemies: ["elite", "drone", "architect"], reward: 350, unlock: -1,
    en: "FINAL BATTLE: Defeat THE ARCHITECT and save the entire Multiverse!",
    hi: "AAKHRI JUNG: THE ARCHITECT ko harao aur poore Multiverse ko bachao!" }
];

function buildWorldScene(scene, mapIdx, gfx) {
  const m = WORLD_MAPS[mapIdx] || WORLD_MAPS[0];
  const worldGroup = new THREE.Group();
  const animObjs = [];

  scene.background = new THREE.Color(m.sky);
  scene.fog = new THREE.FogExp2(m.fog, gfx === "low" ? 0.008 : 0.012);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ color: m.ground, roughness: 0.85, metalness: 0.2 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  const border = new THREE.Mesh(
    new THREE.RingGeometry(48, 50, 48),
    new THREE.MeshBasicMaterial({ color: mapIdx === 4 ? 0xf59e0b : 0x10b981, side: THREE.DoubleSide })
  );
  border.rotation.x = -Math.PI / 2;
  border.position.y = 0.05;
  worldGroup.add(border);

  if (mapIdx === 0) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 120), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.03;
    worldGroup.add(road);
    const bMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.3 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dist = 36 + (i % 3) * 10, h = 14 + (i % 5) * 6;
      const b = new THREE.Mesh(new THREE.BoxGeometry(8, h, 8), i % 2 === 0 ? bMat : winMat);
      b.position.set(Math.cos(a) * dist, h / 2, Math.sin(a) * dist);
      b.castShadow = true;
      worldGroup.add(b);
    }
  } else if (mapIdx === 1) {
    const pMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
    const rMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.8, transparent: true, opacity: 0.75 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, rx = Math.cos(a) * 26, rz = Math.sin(a) * 26;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 1.5, 12), pMat);
      base.position.set(rx, 0.75, rz);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 7, 12), rMat);
      tube.position.set(rx, 5, rz);
      worldGroup.add(base, tube);
    }
  } else if (mapIdx === 2) {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.8 });
    const crysMat = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xc084fc, emissiveIntensity: 1.5 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.5 + (i % 3)), rockMat);
      rock.position.set(Math.cos(a) * 28, 4 + (i % 4) * 2, Math.sin(a) * 28);
      const crys = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.5, 5), crysMat);
      crys.position.set(Math.cos(a) * 20, 2.2, Math.sin(a) * 20);
      worldGroup.add(rock, crys);
      animObjs.push({ mesh: rock, float: true, baseY: rock.position.y, phase: i });
    }
  } else if (mapIdx === 3) {
    const pCols = [0x10b981, 0x38bdf8, 0xf97316, 0xc084fc];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const portal = new THREE.Mesh(
        new THREE.TorusGeometry(3.8, 0.35, 10, 28),
        new THREE.MeshStandardMaterial({ color: pCols[i % 4], emissive: pCols[i % 4], emissiveIntensity: 2.0 })
      );
      portal.position.set(Math.cos(a) * 28, 5, Math.sin(a) * 28);
      portal.lookAt(0, 5, 0);
      worldGroup.add(portal);
      animObjs.push({ mesh: portal, spin: true });
    }
  } else {
    const obMat = new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.7 });
    const brMat = new THREE.MeshStandardMaterial({ color: 0xb45309, emissive: 0x10b981, emissiveIntensity: 0.4 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(2.5, 14, 2.5), obMat);
      pil.position.set(Math.cos(a) * 30, 7, Math.sin(a) * 30);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 3.2), brMat);
      cap.position.set(pil.position.x, 14.5, pil.position.z);
      worldGroup.add(pil, cap);
    }
  }

  let rainPoints = null;
  if (m.rain && gfx !== "low") {
    const cnt = gfx === "high" ? 360 : 160;
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt * 3; i += 3) {
      arr[i] = (Math.random() - 0.5) * 65;
      arr[i + 1] = Math.random() * 24;
      arr[i + 2] = (Math.random() - 0.5) * 65;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    rainPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x6ee7b7, size: 0.22, transparent: true, opacity: 0.6 }));
    worldGroup.add(rainPoints);
  }

  scene.add(worldGroup);
  return { worldGroup, rainPoints, animObjs };
}
