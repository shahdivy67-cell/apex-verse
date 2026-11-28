import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useApp } from '../context/AppContext';
import { Trophy, Flame, Gauge, Camera, Users, Flag, Volume2, VolumeX } from 'lucide-react';

const CARS = [
  { id: 'apex-gt', name: 'Apex GT3 RS', topSpeed: 295, accel: 1.05, grip: 1.2, defaultColor: '#10b981' },
  { id: 'valkyrie-x', name: 'Valkyrie Hyper-X', topSpeed: 355, accel: 1.28, grip: 0.98, defaultColor: '#06b6d4' },
  { id: 'neon-drift', name: 'Neon Drift Spec', topSpeed: 305, accel: 1.15, grip: 1.3, defaultColor: '#ec4899' },
  { id: 'titan-v12', name: 'Titan V12 Evo', topSpeed: 330, accel: 1.38, grip: 1.04, defaultColor: '#f59e0b' }
];

function createRoadTexture(isArcade) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isArcade ? '#0f172a' : '#24272e';
  ctx.fillRect(0, 0, 512, 512);

  // Asphalt grain
  for (let i = 0; i < 4000; i++) {
    const v = Math.floor(Math.random() * 30 + (isArcade ? 18 : 32));
    ctx.fillStyle = `rgb(${v},${v},${v + 5})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // Side curbs / neon strips
  ctx.fillStyle = isArcade ? '#06b6d4' : '#ef4444';
  ctx.fillRect(0, 0, 20, 256);
  ctx.fillRect(492, 0, 20, 256);
  ctx.fillStyle = isArcade ? '#ec4899' : '#ffffff';
  ctx.fillRect(0, 256, 20, 256);
  ctx.fillRect(492, 256, 20, 256);

  // Dashed center line
  ctx.fillStyle = isArcade ? 'rgba(56,189,248,0.85)' : 'rgba(255,255,255,0.8)';
  ctx.fillRect(250, 32, 12, 180);
  ctx.fillRect(250, 288, 12, 180);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function createGroundTexture(isArcade) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isArcade ? '#060914' : '#285223';
  ctx.fillRect(0, 0, 256, 256);
  if (isArcade) {
    ctx.strokeStyle = 'rgba(6,182,212,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 256, 256);
    ctx.beginPath();
    ctx.moveTo(128, 0); ctx.lineTo(128, 256);
    ctx.moveTo(0, 128); ctx.lineTo(256, 128);
    ctx.stroke();
  } else {
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#2f6129' : '#20451c';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(80, 80);
  return tex;
}

function createLabelSprite(text, color = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.roundRect(8, 12, 240, 40, 12);
  ctx.fill();
  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(4, 1, 1);
  sprite.position.set(0, 2.5, 0);
  return sprite;
}

function buildSupercar(colorHex, isArcade) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    metalness: 0.75,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.4, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.95, roughness: 0.05 });

  // Main sculpted lower body
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.48, 4.6), bodyMat);
  lower.position.y = 0.5;
  lower.castShadow = true;
  group.add(lower);

  // Sloped front hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.28, 1.5), bodyMat);
  hood.position.set(0, 0.72, 1.35);
  hood.rotation.x = 0.12;
  hood.castShadow = true;
  group.add(hood);

  // Aerodynamic cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.48, 2.0), glassMat);
  cabin.position.set(0, 0.98, -0.15);
  cabin.castShadow = true;
  group.add(cabin);

  // Sidepods / skirts
  const skirtL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25, 2.6), carbonMat);
  skirtL.position.set(-1.12, 0.35, 0);
  const skirtR = skirtL.clone();
  skirtR.position.x = 1.12;
  group.add(skirtL, skirtR);

  // GT Rear Wing + Struts
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.45), carbonMat);
  wing.position.set(0, 1.24, -2.1);
  const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.2), carbonMat);
  strutL.position.set(-0.6, 1.0, -2.1);
  const strutR = strutL.clone();
  strutR.position.x = 0.6;
  group.add(wing, strutL, strutR);

  // Headlights
  const headMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.08), headMat);
  hl1.position.set(-0.72, 0.56, 2.31);
  const hl2 = hl1.clone();
  hl2.position.x = 0.72;
  group.add(hl1, hl2);

  // Brake / Taillight bar
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 0.08), tailMat);
  tailBar.position.set(0, 0.68, -2.31);
  group.add(tailBar);

  // Neon underglow in Arcade mode
  if (isArcade) {
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 4.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.08;
    group.add(glow);
  }

  // Spinning Wheels
  const wheels = [];
  const tireGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.32, 8);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });

  const wPos = [
    [-1.1, 0.4, 1.42],
    [1.1, 0.4, 1.42],
    [-1.1, 0.4, -1.42],
    [1.1, 0.4, -1.42]
  ];
  for (const [wx, wy, wz] of wPos) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(tireGeo, carbonMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.castShadow = true;
    wGroup.add(tire, rim);
    group.add(wGroup);
    wheels.push(wGroup);
  }

  return { group, wheels, tailMat };
}

export default function RacingGame({ initialMode = 'arcade' }) {
  const { user, token, sendWs, subscribeWs } = useApp();
  const mountRef = useRef(null);

  const [mode, setMode] = useState(initialMode);
  const [selectedCar, setSelectedCar] = useState(CARS[0]);
  const [carColor, setCarColor] = useState(CARS[0].defaultColor);
  const [camMode, setCamMode] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [hud, setHud] = useState({
    speed: 0,
    nitro: 100,
    lap: 1,
    lapTime: 0,
    bestLap: null,
    drifting: false,
    peers: 0,
    miniMapCars: []
  });
  const [records, setRecords] = useState([]);
  const [showGarage, setShowGarage] = useState(false);

  const camModeRef = useRef(camMode);
  camModeRef.current = camMode;
  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;

  useEffect(() => { setMode(initialMode); }, [initialMode]);

  useEffect(() => {
    fetch('/api/race/records')
      .then((r) => r.json())
      .then((d) => setRecords(d.records || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isArcade = mode === 'arcade';
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isArcade ? 0x040714 : 0x7dd3fc);
    scene.fog = new THREE.FogExp2(isArcade ? 0x040714 : 0xa5dffb, isArcade ? 0.0038 : 0.002);

    const camera = new THREE.PerspectiveCamera(72, container.clientWidth / container.clientHeight, 0.2, 1200);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(isArcade ? 0x475569 : 0xffffff, isArcade ? 1.0 : 0.8));
    const sun = new THREE.DirectionalLight(isArcade ? 0x38bdf8 : 0xfff5e4, isArcade ? 1.6 : 2.2);
    sun.position.set(100, 160, 80);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);

    const groundGeo = new THREE.PlaneGeometry(1600, 1600);
    groundGeo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(
      groundGeo,
      new THREE.MeshStandardMaterial({ map: createGroundTexture(isArcade), roughness: 0.92 })
    );
    ground.receiveShadow = true;
    scene.add(ground);

    const trackPoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 145),
      new THREE.Vector3(95, 0, 225),
      new THREE.Vector3(215, 0, 195),
      new THREE.Vector3(245, 0, 65),
      new THREE.Vector3(175, 0, -65),
      new THREE.Vector3(215, 0, -185),
      new THREE.Vector3(80, 0, -235),
      new THREE.Vector3(-45, 0, -145)
    ];
    const curve = new THREE.CatmullRomCurve3(trackPoints, true);
    const samples = 260;
    const roadWidth = 19;

    const roadGeo = new THREE.BufferGeometry();
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= samples; i++) {
      const t = (i % samples) / samples;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3(-tan.z, 0, tan.x);
      const left = pt.clone().addScaledVector(side, roadWidth / 2);
      const right = pt.clone().addScaledVector(side, -roadWidth / 2);
      positions.push(left.x, 0.06, left.z, right.x, 0.06, right.z);
      uvs.push(0, i * 0.35, 1, i * 0.35);
      if (i < samples) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    roadGeo.setIndex(indices);
    roadGeo.computeVertexNormals();

    const roadMesh = new THREE.Mesh(
      roadGeo,
      new THREE.MeshStandardMaterial({ map: createRoadTexture(isArcade), roughness: 0.5, metalness: 0.12 })
    );
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Start/Finish Arch
    const startPt = curve.getPointAt(0);
    const archGroup = new THREE.Group();
    const archMat = new THREE.MeshStandardMaterial({
      color: isArcade ? 0x06b6d4 : 0xef4444,
      emissive: isArcade ? 0x0891b2 : 0x000000
    });
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 9.5, 1.2), archMat);
    p1.position.set(-roadWidth / 2 - 1, 4.75, 0);
    const p2 = p1.clone();
    p2.position.x = roadWidth / 2 + 1;
    const banner = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 3.2, 2.2, 1.2), archMat);
    banner.position.set(0, 8.8, 0);
    archGroup.add(p1, p2, banner);
    archGroup.position.copy(startPt);
    scene.add(archGroup);

    // Stunt Ramps in Arcade mode
    const ramps = [];
    if (isArcade) {
      const rampGeo = new THREE.BoxGeometry(8, 0.5, 10);
      const rampMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.6 });
      for (const rt of [0.18, 0.52, 0.82]) {
        const pt = curve.getPointAt(rt);
        const tan = curve.getTangentAt(rt);
        const ramp = new THREE.Mesh(rampGeo, rampMat);
        ramp.position.set(pt.x, 0.7, pt.z);
        ramp.rotation.y = Math.atan2(tan.x, tan.z);
        ramp.rotation.x = -0.22;
        scene.add(ramp);
        ramps.push(ramp.position.clone());
      }
    }

    // Scenery
    for (let i = 0; i < 55; i++) {
      const ang = (i / 55) * Math.PI * 2;
      const rad = 285 + (i % 4) * 55;
      const bx = Math.cos(ang) * rad;
      const bz = Math.sin(ang) * rad;
      if (isArcade) {
        const h = 30 + (i % 6) * 20;
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(18, h, 18),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: i % 2 === 0 ? 0x083344 : 0x4a044e, emissiveIntensity: 0.75 })
        );
        b.position.set(bx, h / 2, bz);
        scene.add(b);
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 4.5), new THREE.MeshStandardMaterial({ color: 0x5c4033 }));
        trunk.position.set(bx, 2.25, bz);
        const leaves = new THREE.Mesh(new THREE.ConeGeometry(4, 9, 7), new THREE.MeshStandardMaterial({ color: 0x166534 }));
        leaves.position.set(bx, 7.5, bz);
        scene.add(trunk, leaves);
      }
    }

    // Nitro pickups
    const nitroPickups = [];
    if (isArcade) {
      const orbGeo = new THREE.OctahedronGeometry(1.15, 0);
      const orbMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      for (let i = 1; i <= 9; i++) {
        const pt = curve.getPointAt(i / 10);
        const orb = new THREE.Mesh(orbGeo, orbMat);
        orb.position.set(pt.x, 1.4, pt.z);
        scene.add(orb);
        nitroPickups.push({ mesh: orb, active: true, respawn: 0 });
      }
    }

    // Particle pool (Nitro flames + Drift smoke)
    const particles = [];
    const partGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    function spawnParticle(pos, colorHex, life = 0.45) {
      const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 }));
      m.position.copy(pos);
      scene.add(m);
      particles.push({ mesh: m, life, maxLife: life, vy: 1 + Math.random() * 2 });
    }

    // Player Car
    const player = buildSupercar(carColor, isArcade);
    const startTan = curve.getTangentAt(0);
    const initYaw = Math.atan2(startTan.x, startTan.z);
    player.group.position.copy(startPt);
    player.group.rotation.y = initYaw;
    scene.add(player.group);

    // AI Opponents
    const aiCars = [0, 1, 2].map((idx) => {
      const c = CARS[(idx + 1) % CARS.length];
      const built = buildSupercar(c.defaultColor, isArcade);
      built.group.add(createLabelSprite(`AI-${c.name.split(' ')[0]}`, '#fbbf24'));
      scene.add(built.group);
      return { ...built, t: 0.025 * (idx + 1), speed: 0.044 + idx * 0.004 };
    });

    // Multiplayer Opponents
    const remoteCars = new Map();
    const unsubWs = subscribeWs((msg) => {
      if (msg.type === 'race_players' && msg.mode === mode) {
        for (const p of msg.players) {
          if (p.username === user?.username) continue;
          if (!remoteCars.has(p.username)) {
            const built = buildSupercar(p.color || '#38bdf8', isArcade);
            built.group.add(createLabelSprite(p.username, '#34d399'));
            scene.add(built.group);
            remoteCars.set(p.username, { ...built, target: p });
          }
        }
      } else if (msg.type === 'race_player_update' && msg.mode === mode) {
        const p = msg.player;
        if (!remoteCars.has(p.username)) {
          const built = buildSupercar(p.color || '#38bdf8', isArcade);
          built.group.add(createLabelSprite(p.username, '#34d399'));
          scene.add(built.group);
          remoteCars.set(p.username, { ...built, target: p });
        } else {
          remoteCars.get(p.username).target = p;
        }
      } else if (msg.type === 'race_player_left' && msg.mode === mode) {
        const rc = remoteCars.get(msg.username);
        if (rc) {
          scene.remove(rc.group);
          remoteCars.delete(msg.username);
        }
      }
    });
    sendWs({ type: 'race_join', mode });

    // Optional procedural Web Audio engine sound
    let audioCtx = null;
    let osc = null;
    let gainNode = null;
    const initAudio = () => {
      if (audioCtx) return;
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      osc = audioCtx.createOscillator();
      gainNode = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 65;
      gainNode.gain.value = 0;
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.start();
    };

    const keys = {};
    const onKeyDown = (e) => { keys[e.code] = true; };
    const onKeyUp = (e) => { keys[e.code] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Countdown 3..2..1..GO
    let cd = 3;
    setCountdown(3);
    const cdTimer = setInterval(() => {
      cd -= 1;
      setCountdown(cd);
      if (cd <= 0) clearInterval(cdTimer);
    }, 850);

    let speed = 0;
    let velY = 0;
    let yaw = initYaw;
    let nitro = 100;
    let lap = 1;
    let lapStart = performance.now();
    let bestLap = null;
    let passedHalf = false;
    let lastNetSend = 0;
    let lastHudUpdate = 0;
    let animId = 0;
    let prevTime = performance.now();

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      const canDrive = cd <= 0;
      const forward = canDrive && (keys['KeyW'] || keys['ArrowUp']);
      const brake = canDrive && (keys['KeyS'] || keys['ArrowDown']);
      const left = canDrive && (keys['KeyA'] || keys['ArrowLeft']);
      const right = canDrive && (keys['KeyD'] || keys['ArrowRight']);
      const drift = canDrive && keys['Space'];
      const usingNitro = canDrive && (keys['ShiftLeft'] || keys['ShiftRight']) && nitro > 1 && isArcade;

      const maxSpd = (selectedCar.topSpeed / 3.2) * (usingNitro ? 1.42 : 1.0);
      const accelForce = 42 * selectedCar.accel * (usingNitro ? 2.0 : 1.0);

      if (forward) speed += accelForce * dt;
      else if (brake) speed -= 56 * dt;
      else speed *= Math.pow(0.55, dt);

      player.tailMat.color.setHex(brake ? 0xff6b81 : 0xff1e42);

      if (usingNitro) nitro = Math.max(0, nitro - 28 * dt);
      else if (isArcade) nitro = Math.min(100, nitro + (drift && Math.abs(speed) > 15 ? 20 : 4) * dt);

      speed = Math.max(-25, Math.min(maxSpd, speed));

      const steerRate = (drift ? 2.5 : 1.75) * selectedCar.grip;
      const steerFactor = Math.min(1, Math.abs(speed) / 10) * (speed >= 0 ? 1 : -1);
      if (left) yaw += steerRate * steerFactor * dt;
      if (right) yaw -= steerRate * steerFactor * dt;

      player.group.rotation.y = yaw;
      player.group.position.x += Math.sin(yaw) * speed * dt;
      player.group.position.z += Math.cos(yaw) * speed * dt;

      // Stunt ramp jumps
      for (const rPos of ramps) {
        if (Math.hypot(player.group.position.x - rPos.x, player.group.position.z - rPos.z) < 6 && player.group.position.y < 1.5 && speed > 30) {
          velY = 14;
        }
      }
      velY -= 26 * dt;
      player.group.position.y = Math.max(0, player.group.position.y + velY * dt);
      if (player.group.position.y === 0) velY = 0;

      // Spin wheels
      for (const w of player.wheels) w.rotation.x += speed * dt * 0.8;

      // Spawn nitro flames & drift smoke
      if (usingNitro) {
        const ex = player.group.position.clone().add(new THREE.Vector3(-Math.sin(yaw) * 2.4, 0.45, -Math.cos(yaw) * 2.4));
        spawnParticle(ex, Math.random() > 0.4 ? 0x22d3ee : 0xf472b6, 0.3);
      } else if (drift && Math.abs(speed) > 18) {
        const tire = player.group.position.clone().add(new THREE.Vector3(-Math.sin(yaw) * 1.6, 0.2, -Math.cos(yaw) * 1.6));
        spawnParticle(tire, 0x94a3b8, 0.4);
      }

      // Update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.scale.multiplyScalar(0.95);
        pt.mesh.material.opacity = Math.max(0, pt.life / pt.maxLife);
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          particles.splice(i, 1);
        }
      }

      // Audio update
      if (soundOnRef.current) {
        initAudio();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        osc.frequency.value = 55 + Math.abs(speed) * 2.2 + (usingNitro ? 45 : 0);
        gainNode.gain.value = 0.045;
      } else if (gainNode) {
        gainNode.gain.value = 0;
      }

      // Pickups & Laps
      for (const p of nitroPickups) {
        p.mesh.rotation.y += 2.5 * dt;
        if (p.active && p.mesh.position.distanceTo(player.group.position) < 3.8) {
          p.active = false;
          p.mesh.visible = false;
          p.respawn = now + 5500;
          nitro = Math.min(100, nitro + 40);
        } else if (!p.active && now > p.respawn) {
          p.active = true;
          p.mesh.visible = true;
        }
      }

      if (Math.hypot(player.group.position.x - 190, player.group.position.z + 120) < 55) passedHalf = true;
      if (passedHalf && player.group.position.distanceTo(startPt) < 22) {
        passedHalf = false;
        const lapMs = now - lapStart;
        lapStart = now;
        lap += 1;
        if (!bestLap || lapMs < bestLap) {
          bestLap = lapMs;
          if (token) {
            fetch('/api/race/records', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ mode, carId: selectedCar.id, bestLapMs: Math.round(bestLap), totalMs: Math.round(lapMs) })
            })
              .then((r) => r.json())
              .then((d) => setRecords(d.records || []))
              .catch(() => {});
          }
        }
      }

      for (const ai of aiCars) {
        ai.t = (ai.t + ai.speed * dt) % 1;
        const pt = curve.getPointAt(ai.t);
        const tan = curve.getTangentAt(ai.t);
        ai.group.position.copy(pt);
        ai.group.rotation.y = Math.atan2(tan.x, tan.z);
        for (const w of ai.wheels) w.rotation.x += 20 * dt;
      }

      for (const rc of remoteCars.values()) {
        const t = rc.target;
        rc.group.position.lerp(new THREE.Vector3(t.x, t.y || 0, t.z), 0.25);
        rc.group.rotation.y = t.rotY || 0;
      }

      // Camera
      const cm = camModeRef.current;
      const targetFov = usingNitro ? 88 : 70 + Math.abs(speed) * 0.12;
      camera.fov += (targetFov - camera.fov) * 0.14;
      camera.updateProjectionMatrix();

      if (cm === 0) {
        const shake = usingNitro ? (Math.random() - 0.5) * 0.15 : 0;
        const camOffset = new THREE.Vector3(-Math.sin(yaw) * 10.5 + shake, 4.3 + shake, -Math.cos(yaw) * 10.5);
        camera.position.lerp(player.group.position.clone().add(camOffset), 0.18);
        camera.lookAt(player.group.position.x + Math.sin(yaw) * 9, player.group.position.y + 1.2, player.group.position.z + Math.cos(yaw) * 9);
      } else if (cm === 1) {
        camera.position.set(player.group.position.x + Math.sin(yaw) * 0.9, player.group.position.y + 1.55, player.group.position.z + Math.cos(yaw) * 0.9);
        camera.lookAt(player.group.position.x + Math.sin(yaw) * 20, player.group.position.y + 1.2, player.group.position.z + Math.cos(yaw) * 20);
      } else {
        camera.position.set(player.group.position.x, player.group.position.y + 1.15, player.group.position.z);
        camera.lookAt(player.group.position.x + Math.sin(yaw) * 20, player.group.position.y + 1.05, player.group.position.z + Math.cos(yaw) * 20);
      }

      renderer.render(scene, camera);

      if (now - lastNetSend > 50) {
        lastNetSend = now;
        sendWs({
          type: 'race_state',
          mode,
          carId: selectedCar.id,
          carColor,
          x: player.group.position.x,
          y: player.group.position.y,
          z: player.group.position.z,
          rotY: yaw,
          speed,
          nitro: usingNitro,
          lap
        });
      }

      if (now - lastHudUpdate > 80) {
        lastHudUpdate = now;
        const mapCars = [
          { x: player.group.position.x, z: player.group.position.z, color: '#10b981', me: true },
          ...aiCars.map((a) => ({ x: a.group.position.x, z: a.group.position.z, color: '#fbbf24' })),
          ...Array.from(remoteCars.values()).map((r) => ({ x: r.group.position.x, z: r.group.position.z, color: '#38bdf8' }))
        ];
        setHud({
          speed: Math.round(Math.abs(speed) * 3.2),
          nitro: Math.round(nitro),
          lap,
          lapTime: now - lapStart,
          bestLap,
          drifting: !!drift && Math.abs(speed) > 15,
          peers: remoteCars.size,
          miniMapCars: mapCars
        });
      }
    };

    animId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      clearInterval(cdTimer);
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (osc) osc.stop();
      if (audioCtx) audioCtx.close();
      unsubWs();
      sendWs({ type: 'race_leave' });
      renderer.dispose();
    };
  }, [mode, selectedCar, carColor]);

  const fmtMs = (ms) => {
    if (!ms) return '--:--.--';
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const remS = s % 60;
    const cs = Math.floor((ms % 1000) / 10);
    return `${m}:${remS < 10 ? '0' : ''}${remS}.${cs < 10 ? '0' : ''}${cs}`;
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <div ref={mountRef} className="h-full w-full" />

      {/* Countdown Overlay */}
      {countdown > 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="font-display text-8xl font-black text-amber-400 drop-shadow-[0_0_30px_rgba(251,191,36,0.8)] animate-pulse">
            {countdown}
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="pointer-events-none absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/15 bg-black/70 p-1.5 backdrop-blur-md">
          <button
            onClick={() => setMode('circuit')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              mode === 'circuit' ? 'bg-emerald-500 text-black' : 'text-zinc-300 hover:text-white'
            }`}
          >
            Pro Circuit (RR3 Style)
          </button>
          <button
            onClick={() => setMode('arcade')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              mode === 'arcade' ? 'bg-cyan-400 text-black' : 'text-zinc-300 hover:text-white'
            }`}
          >
            Arcade Nitro (Asphalt Style)
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-emerald-300 backdrop-blur-md">
            <Users className="h-3.5 w-3.5" />
            <span>{hud.peers + 1} Live Racers</span>
          </div>
          <button
            onClick={() => setSoundOn((v) => !v)}
            className="rounded-xl border border-white/15 bg-black/70 p-2 text-white backdrop-blur-md hover:bg-white/10"
            title="Toggle Engine Audio"
          >
            {soundOn ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4 text-zinc-400" />}
          </button>
          <button
            onClick={() => setCamMode((c) => (c + 1) % 3)}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/10"
          >
            <Camera className="h-3.5 w-3.5" />
            {camMode === 0 ? 'Chase' : camMode === 1 ? 'Hood' : 'Cockpit'}
          </button>
          <button
            onClick={() => setShowGarage((v) => !v)}
            className="rounded-xl border border-cyan-400/40 bg-cyan-500/20 px-3 py-1.5 text-xs font-bold text-cyan-200 backdrop-blur-md hover:bg-cyan-500/30"
          >
            Garage (All Unlocked)
          </button>
        </div>
      </div>

      {/* Live Mini-Map (Top-Right below bar) */}
      <div className="pointer-events-none absolute right-4 top-16 rounded-2xl border border-white/15 bg-black/70 p-2 backdrop-blur-md">
        <svg width="110" height="110" viewBox="-120 -260 400 520">
          <path
            d="M 0 0 L 0 145 L 95 225 L 215 195 L 245 65 L 175 -65 L 215 -185 L 80 -235 L -45 -145 Z"
            fill="none"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="18"
            strokeLinejoin="round"
          />
          {hud.miniMapCars.map((mc, i) => (
            <circle key={i} cx={mc.x} cy={mc.z} r={mc.me ? 16 : 12} fill={mc.color} />
          ))}
        </svg>
      </div>

      {/* Bottom Speedometer & Nitro HUD */}
      <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex items-end justify-between">
        <div className="rounded-2xl border border-white/15 bg-black/75 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Flag className="h-3.5 w-3.5 text-emerald-400" />
            <span>LAP {hud.lap}</span>
            <span className="text-zinc-600">•</span>
            <span>{fmtMs(hud.lapTime)}</span>
          </div>
          <div className="mt-1 text-xs text-amber-300">Best: {fmtMs(hud.bestLap)}</div>
          <div className="mt-2 text-[11px] text-zinc-400">
            <kbd className="rounded bg-white/10 px-1">WASD</kbd> Drive •{' '}
            <kbd className="rounded bg-white/10 px-1">Space</kbd> Drift •{' '}
            <kbd className="rounded bg-white/10 px-1">Shift</kbd> Nitro
          </div>
        </div>

        <div className="flex items-end gap-4 rounded-2xl border border-white/15 bg-black/75 px-5 py-3 backdrop-blur-md">
          {mode === 'arcade' && (
            <div className="w-36">
              <div className="mb-1 flex items-center justify-between text-xs font-bold text-cyan-300">
                <span className="flex items-center gap-1"><Flame className="h-3.5 w-3.5" /> NITRO</span>
                <span>{hud.nitro}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-500 transition-all"
                  style={{ width: `${hud.nitro}%` }}
                />
              </div>
              {hud.drifting && <div className="mt-1 text-[10px] font-bold text-pink-400">DRIFT CHARGING!</div>}
            </div>
          )}
          <div className="text-right">
            <div className="font-display text-4xl font-black tracking-tight text-white">{hud.speed}</div>
            <div className="flex items-center justify-end gap-1 text-[11px] font-semibold text-zinc-400">
              <Gauge className="h-3 w-3" /> KM/H
            </div>
          </div>
        </div>
      </div>

      {/* Garage Modal */}
      {showGarage && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0d121d] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">AlivGames GARAGE — ALL CARS FREE</h3>
              <button
                onClick={() => setShowGarage(false)}
                className="rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
              >
                Resume Race
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CARS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => { setSelectedCar(c); setCarColor(c.defaultColor); }}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    selectedCar.id === c.id ? 'border-emerald-400 bg-emerald-500/15' : 'border-white/10 bg-white/5 hover:border-white/25'
                  }`}
                >
                  <div className="font-bold text-white">{c.name}</div>
                  <div className="mt-1 text-xs text-zinc-400">
                    Top Speed: {c.topSpeed} km/h • Accel: {c.accel}x • Grip: {c.grip}x
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <span className="text-xs font-semibold text-zinc-400">Custom Paint:</span>
              {['#10b981', '#06b6d4', '#ec4899', '#f59e0b', '#ef4444', '#8b5cf6', '#ffffff'].map((hex) => (
                <button
                  key={hex}
                  onClick={() => setCarColor(hex)}
                  className={`h-6 w-6 rounded-full border-2 ${carColor === hex ? 'border-white scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            {records.length > 0 && (
              <div className="mt-5 border-t border-white/10 pt-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Trophy className="h-3.5 w-3.5" /> Global Best Laps
                </div>
                <div className="max-h-32 space-y-1 overflow-y-auto text-xs">
                  {records.slice(0, 8).map((r, i) => (
                    <div key={i} className="flex justify-between rounded bg-white/5 px-2.5 py-1 text-zinc-300">
                      <span>#{i + 1} {r.username} ({r.mode})</span>
                      <span className="font-mono text-emerald-300">{fmtMs(r.bestLapMs)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
