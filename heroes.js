const HERO_DATA = [
  {
    id: "sentinel", name: "THE SENTINEL", role: "Multiverse Guardian",
    desc: "Armored warrior with glowing emerald core, silver mask, dark green hood & cape.",
    powers: ["Energy Blast", "Energy Shield", "Quantum Dash", "Ultimate Nova", "Super Jump"],
    armor: 0x064e3b, secondary: 0x090d0b, mask: 0xcbd5e1, glow: 0x10b981,
    hasHood: true, hasCape: true, pitch: 1.0, cost: 0,
    costumes: [
      { name: "Classic Sentinel", armor: 0x064e3b, glow: 0x10b981 },
      { name: "Shadow Emerald", armor: 0x111827, glow: 0x34d399 },
      { name: "Quantum Gold", armor: 0x1e293b, glow: 0xfbbf24 }
    ]
  },
  {
    id: "inferno", name: "INFERNO", role: "Pyro Armored Striker",
    desc: "Red & black thermal armor wielding blazing fire projectiles and heat blasts.",
    powers: ["Fire Blast", "Heat Shield", "Flame Dash", "Solar Inferno", "Super Jump"],
    armor: 0x991b1b, secondary: 0x111827, mask: 0x374151, glow: 0xf97316,
    hasHood: false, hasCape: false, pitch: 0.85, cost: 100,
    costumes: [
      { name: "Molten Core", armor: 0x991b1b, glow: 0xf97316 },
      { name: "Obsidian Flame", armor: 0x18181b, glow: 0xef4444 }
    ]
  },
  {
    id: "volt", name: "VOLT", role: "Hyper Speed Lightning",
    desc: "Blue & silver speedster armor charged with high-voltage lightning energy.",
    powers: ["Lightning Bolt", "Static Barrier", "Hyper Dash", "Thunder Storm", "Super Jump"],
    armor: 0x1d4ed8, secondary: 0xe2e8f0, mask: 0x94a3b8, glow: 0x38bdf8,
    hasHood: false, hasCape: false, pitch: 1.35, cost: 150,
    costumes: [
      { name: "Storm Blue", armor: 0x1d4ed8, glow: 0x38bdf8 },
      { name: "Silver Bolt", armor: 0x475569, glow: 0x67e8f9 }
    ]
  },
  {
    id: "phantom", name: "PHANTOM", role: "Shadow Assassin",
    desc: "Purple & black stealth suit with shadow teleportation and temporary invisibility.",
    powers: ["Shadow Orb", "Shadow Cloak", "Shadow Blink", "Void Collapse", "Super Jump"],
    armor: 0x4c1d95, secondary: 0x09090b, mask: 0x1f2937, glow: 0xc084fc,
    hasHood: true, hasCape: true, pitch: 0.75, cost: 200,
    costumes: [
      { name: "Void Violet", armor: 0x4c1d95, glow: 0xc084fc },
      { name: "Midnight Ghost", armor: 0x0f172a, glow: 0xe879f9 }
    ]
  },
  {
    id: "nova", name: "NOVA", role: "Cosmic Sovereign",
    desc: "White & silver futuristic armor channeling pure cosmic starlight energy.",
    powers: ["Cosmic Beam", "Cosmic Shield", "Starlight Dash", "Supernova", "Super Jump"],
    armor: 0xe2e8f0, secondary: 0x475569, mask: 0xf8fafc, glow: 0xfbbf24,
    hasHood: false, hasCape: true, pitch: 1.15, cost: 250,
    costumes: [
      { name: "Starlight White", armor: 0xe2e8f0, glow: 0xfbbf24 },
      { name: "Astral Cyan", armor: 0xcbd5e1, glow: 0x22d3ee }
    ]
  }
];

function buildHeroMesh(heroIdx, costumeIdx) {
  const h = HERO_DATA[heroIdx] || HERO_DATA[0];
  const cust = (h.costumes && h.costumes[costumeIdx]) || { armor: h.armor, glow: h.glow };
  const g = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({ color: cust.armor, metalness: 0.65, roughness: 0.3 });
  const darkMat = new THREE.MeshStandardMaterial({ color: h.secondary, metalness: 0.5, roughness: 0.45 });
  const maskMat = new THREE.MeshStandardMaterial({ color: h.mask, metalness: 0.85, roughness: 0.2 });
  const glowMat = new THREE.MeshStandardMaterial({ color: cust.glow, emissive: cust.glow, emissiveIntensity: 2.2 });

  // Torso & Chest Energy Core
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.42), armorMat);
  torso.position.y = 1.42;
  torso.castShadow = true;
  g.add(torso);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16), glowMat);
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 1.52, -0.21);
  g.add(core);

  // Heavy Shoulder Pauldrons
  [-0.5, 0.5].forEach(sx => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.46), maskMat);
    sh.position.set(sx, 1.78, 0);
    sh.castShadow = true;
    g.add(sh);
  });

  // Head, Metallic Mask & Glowing Eyes
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), maskMat);
  head.position.y = 2.14;
  head.castShadow = true;
  g.add(head);

  [-0.09, 0.09].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.04), glowMat);
    eye.position.set(ex, 2.18, -0.19);
    g.add(eye);
  });

  if (h.hasHood) {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.46, 0.44), armorMat);
    hood.position.set(0, 2.16, 0.04);
    g.add(hood);
  }

  // Cape
  let cape = null;
  if (h.hasCape) {
    cape = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.35, 0.05), armorMat);
    cape.position.set(0, 1.25, 0.25);
    cape.rotation.x = 0.12;
    g.add(cape);
  }

  // Articulated Arms + Energy Gauntlets
  const makeArm = (x) => {
    const p = new THREE.Group();
    p.position.set(x, 1.74, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.24), darkMat);
    arm.position.y = -0.32;
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.24, 0.26), glowMat);
    gauntlet.position.y = -0.62;
    p.add(arm, gauntlet);
    g.add(p);
    return p;
  };
  const armL = makeArm(-0.54);
  const armR = makeArm(0.54);

  // Articulated Legs + Combat Boots
  const makeLeg = (x) => {
    const p = new THREE.Group();
    p.position.set(x, 0.95, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.3), darkMat);
    leg.position.y = -0.36;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.38), armorMat);
    boot.position.set(0, -0.82, -0.04);
    p.add(leg, boot);
    g.add(p);
    return p;
  };
  const legL = makeLeg(-0.2);
  const legR = makeLeg(0.2);

  // Protective Energy Shield Bubble
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 20, 16),
    new THREE.MeshBasicMaterial({ color: cust.glow, transparent: true, opacity: 0.28, wireframe: true })
  );
  shieldMesh.position.y = 1.3;
  shieldMesh.visible = false;
  g.add(shieldMesh);

  return { group: g, torso, armL, armR, legL, legR, cape, shieldMesh, glowColor: cust.glow, armorMat, glowMat };
}

function buildEnemyMesh(type) {
  const cfg = {
    soldier:   { name: "Shadow Soldier",  hp: 45,  spd: 4.2, dmg: 6,  scale: 1.0,  col: 0x334155, glow: 0xef4444, fly: false },
    robot:     { name: "Mecha Droid",     hp: 75,  spd: 3.8, dmg: 9,  scale: 1.1,  col: 0x64748b, glow: 0xf97316, fly: false },
    warrior:   { name: "Armored Brute",   hp: 115, spd: 3.5, dmg: 12, scale: 1.25, col: 0x1e293b, glow: 0xf59e0b, fly: false },
    drone:     { name: "Sky Drone",       hp: 60,  spd: 5.5, dmg: 7,  scale: 0.9,  col: 0x0f172a, glow: 0x38bdf8, fly: true  },
    creature:  { name: "Void Creature",   hp: 95,  spd: 5.0, dmg: 10, scale: 1.1,  col: 0x581c87, glow: 0xe879f9, fly: false },
    elite:     { name: "Elite Guard",     hp: 150, spd: 4.8, dmg: 14, scale: 1.2,  col: 0x7f1d1d, glow: 0xfef08a, fly: false },
    miniboss:  { name: "Reactor Titan",   hp: 320, spd: 3.9, dmg: 18, scale: 1.55, col: 0x14532d, glow: 0x4ade80, fly: false },
    architect: { name: "THE ARCHITECT",   hp: 750, spd: 5.2, dmg: 22, scale: 1.65, col: 0x09090b, glow: 0x10b981, fly: false, boss: true }
  }[type] || { name: "Soldier", hp: 45, spd: 4.0, dmg: 6, scale: 1.0, col: 0x334155, glow: 0xef4444, fly: false };

  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: cfg.col, metalness: 0.7, roughness: 0.3 });
  const glowMat = new THREE.MeshStandardMaterial({ color: cfg.glow, emissive: cfg.glow, emissiveIntensity: 2.0 });

  if (cfg.fly) {
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.65), mat);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.26), glowMat);
    eye.position.z = -0.5;
    g.add(body, eye);
    g.position.y = 2.6;
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.5), mat);
    body.position.y = 1.2;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), cfg.boss ? new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.9 }) : mat);
    head.position.y = 2.05;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.06), glowMat);
    visor.position.set(0, 2.08, -0.22);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.16), glowMat);
    core.position.set(0, 1.38, -0.24);
    g.add(body, head, visor, core);

    if (cfg.boss) {
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.6, 0.08), mat);
      cape.position.set(0, 1.1, 0.3);
      g.add(cape);
    }
  }

  g.scale.setScalar(cfg.scale);
  return { group: g, cfg, hp: cfg.hp, maxHp: cfg.hp, atkTimer: 0, teleportTimer: 0 };
}
