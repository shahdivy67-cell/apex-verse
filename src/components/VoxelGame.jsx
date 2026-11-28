import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useApp } from '../context/AppContext';
import { Box, Users, Sun, Moon } from 'lucide-react';

const BLOCK_TYPES = [
  { id: 1, name: 'Grass', color: '#4ade80' },
  { id: 2, name: 'Dirt', color: '#854d0e' },
  { id: 3, name: 'Stone', color: '#64748b' },
  { id: 4, name: 'Wood', color: '#9a3412' },
  { id: 5, name: 'Leaves', color: '#15803d' },
  { id: 6, name: 'Glass', color: '#bae6fd' },
  { id: 7, name: 'Glowstone', color: '#fde047' },
  { id: 8, name: 'Diamond', color: '#22d3ee' },
  { id: 9, name: 'Obsidian', color: '#3b0764' }
];

function makePixelTex(drawFn) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  drawFn(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function noiseFill(ctx, baseColors) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = baseColors[(x * 7 + y * 13 + x * y) % baseColors.length];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function buildBlockMaterials() {
  const grassTop = makePixelTex((ctx) => noiseFill(ctx, ['#4ade80', '#22c55e', '#16a34a', '#86efac']));
  const dirtTex = makePixelTex((ctx) => noiseFill(ctx, ['#78350f', '#854d0e', '#713f12', '#92400e']));
  const grassSide = makePixelTex((ctx) => {
    noiseFill(ctx, ['#78350f', '#854d0e', '#713f12', '#92400e']);
    for (let x = 0; x < 16; x++) {
      const h = 3 + ((x * 5) % 3);
      ctx.fillStyle = x % 2 === 0 ? '#22c55e' : '#16a34a';
      ctx.fillRect(x, 0, 1, h);
    }
  });
  const stoneTex = makePixelTex((ctx) => noiseFill(ctx, ['#64748b', '#475569', '#94a3b8', '#52525b']));
  const woodSide = makePixelTex((ctx) => {
    noiseFill(ctx, ['#7c2d12', '#9a3412', '#431407']);
    for (let x = 0; x < 16; x += 4) {
      ctx.fillStyle = '#431407';
      ctx.fillRect(x, 0, 1, 16);
    }
  });
  const woodTop = makePixelTex((ctx) => {
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(5, 5, 6, 6);
  });
  const leavesTex = makePixelTex((ctx) => noiseFill(ctx, ['#15803d', '#166534', '#22c55e', '#14532d']));
  const glassTex = makePixelTex((ctx) => {
    ctx.fillStyle = 'rgba(186,230,253,0.28)';
    ctx.fillRect(0, 0, 16, 16);
    ctx.strokeStyle = '#e0f2fe';
    ctx.strokeRect(0.5, 0.5, 15, 15);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 3, 2, 2);
    ctx.fillRect(4, 4, 2, 2);
  });
  const glowTex = makePixelTex((ctx) => noiseFill(ctx, ['#fde047', '#facc15', '#fef08a', '#ca8a04']));
  const diamondTex = makePixelTex((ctx) => {
    noiseFill(ctx, ['#64748b', '#475569', '#52525b']);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(3, 4, 3, 2);
    ctx.fillRect(10, 9, 3, 3);
    ctx.fillRect(5, 11, 2, 2);
  });
  const obsidianTex = makePixelTex((ctx) => noiseFill(ctx, ['#1e1b4b', '#3b0764', '#09090b', '#4c1d95']));

  return {
    1: [
      new THREE.MeshStandardMaterial({ map: grassSide }),
      new THREE.MeshStandardMaterial({ map: grassSide }),
      new THREE.MeshStandardMaterial({ map: grassTop }),
      new THREE.MeshStandardMaterial({ map: dirtTex }),
      new THREE.MeshStandardMaterial({ map: grassSide }),
      new THREE.MeshStandardMaterial({ map: grassSide })
    ],
    2: new THREE.MeshStandardMaterial({ map: dirtTex }),
    3: new THREE.MeshStandardMaterial({ map: stoneTex }),
    4: [
      new THREE.MeshStandardMaterial({ map: woodSide }),
      new THREE.MeshStandardMaterial({ map: woodSide }),
      new THREE.MeshStandardMaterial({ map: woodTop }),
      new THREE.MeshStandardMaterial({ map: woodTop }),
      new THREE.MeshStandardMaterial({ map: woodSide }),
      new THREE.MeshStandardMaterial({ map: woodSide })
    ],
    5: new THREE.MeshStandardMaterial({ map: leavesTex }),
    6: new THREE.MeshStandardMaterial({ map: glassTex, transparent: true, opacity: 0.72 }),
    7: new THREE.MeshStandardMaterial({ map: glowTex, emissive: new THREE.Color('#ca8a04'), emissiveIntensity: 0.6 }),
    8: new THREE.MeshStandardMaterial({ map: diamondTex }),
    9: new THREE.MeshStandardMaterial({ map: obsidianTex })
  };
}

function keyOf(x, y, z) {
  return `${x},${y},${z}`;
}

function terrainHeight(x, z) {
  return Math.floor(Math.sin(x * 0.14) * 2.2 + Math.cos(z * 0.14) * 2.2 + Math.sin((x + z) * 0.07) * 1.5);
}

function buildPlayerAvatar(username, colorHex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.0, 0.4),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex) })
  );
  body.position.y = 0.9;
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.55, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xfde68a })
  );
  head.position.y = 1.7;
  g.add(body, head);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.roundRect(16, 12, 224, 40, 10);
  ctx.fill();
  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.fillStyle = '#34d399';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(username, 128, 32);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
  sprite.scale.set(2.4, 0.6, 1);
  sprite.position.y = 2.4;
  g.add(sprite);
  return g;
}

export default function VoxelGame() {
  const { user, sendWs, subscribeWs } = useApp();
  const mountRef = useRef(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [locked, setLocked] = useState(false);
  const [isNight, setIsNight] = useState(false);
  const [peerCount, setPeerCount] = useState(0);

  const selectedRef = useRef(BLOCK_TYPES[0]);
  selectedRef.current = BLOCK_TYPES[selectedIdx];
  const handMeshRef = useRef(null);
  const materialsRef = useRef(null);

  useEffect(() => {
    if (handMeshRef.current && materialsRef.current) {
      handMeshRef.current.material = materialsRef.current[BLOCK_TYPES[selectedIdx].id];
    }
  }, [selectedIdx]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isNight ? 0x050816 : 0x7dd3fc);
    scene.fog = new THREE.FogExp2(isNight ? 0x050816 : 0xbae6fd, 0.015);

    const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 220);
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, isNight ? 0.35 : 0.65));
    scene.add(new THREE.HemisphereLight(isNight ? 0x1e293b : 0xbae6fd, 0x3f2e18, isNight ? 0.3 : 0.55));
    const sun = new THREE.DirectionalLight(isNight ? 0x60a5fa : 0xfffbeb, isNight ? 0.5 : 1.45);
    sun.position.set(28, 48, 22);
    sun.castShadow = true;
    scene.add(sun);

    // Translucent water plane in valleys
    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, transparent: true, opacity: 0.62, roughness: 0.12, metalness: 0.3 })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -1.2;
    scene.add(waterMesh);

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const materials = buildBlockMaterials();
    materialsRef.current = materials;

    // Held block in right hand
    const handBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), materials[selectedRef.current.id]);
    handBlock.position.set(0.48, -0.38, -0.68);
    handBlock.rotation.set(0.2, 0.4, 0);
    camera.add(handBlock);
    handMeshRef.current = handBlock;

    // Selection wireframe
    const wireBox = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)),
      new THREE.LineBasicMaterial({ color: 0x000000 })
    );
    wireBox.visible = false;
    scene.add(wireBox);

    // Floating pixel clouds
    const clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: isNight ? 0.25 : 0.85 });
    for (let i = 0; i < 12; i++) {
      const cl = new THREE.Mesh(new THREE.BoxGeometry(6 + (i % 3) * 3, 1.2, 4), cloudMat);
      cl.position.set(-40 + i * 8, 22 + (i % 3) * 2, -25 + (i % 4) * 14);
      scene.add(cl);
      clouds.push(cl);
    }

    // Break particles
    const breakParticles = [];
    const pGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    function spawnBreakParticles(x, y, z, colorHex) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(pGeo, mat);
        m.position.set(x + (Math.random() - 0.5) * 0.5, y + (Math.random() - 0.5) * 0.5, z + (Math.random() - 0.5) * 0.5);
        scene.add(m);
        breakParticles.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 4,
          vy: Math.random() * 4 + 1,
          vz: (Math.random() - 0.5) * 4,
          life: 0.5
        });
      }
    }

    const blocks = new Map();
    function setBlock(x, y, z, typeId) {
      const k = keyOf(x, y, z);
      const existing = blocks.get(k);
      if (existing) {
        scene.remove(existing.mesh);
        blocks.delete(k);
      }
      if (!typeId || typeId === 0) return;
      const mat = materials[typeId];
      if (!mat) return;
      const mesh = new THREE.Mesh(boxGeo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { x, y, z, key: k, typeId };
      scene.add(mesh);
      blocks.set(k, { mesh, type: typeId });
    }

    // Generate 32x32 world with trees
    const R = 16;
    for (let x = -R; x <= R; x++) {
      for (let z = -R; z <= R; z++) {
        const h = terrainHeight(x, z);
        setBlock(x, h, z, 1);
        setBlock(x, h - 1, z, 2);
        setBlock(x, h - 2, z, 3);
        if ((x * 13 + z * 7) % 29 === 0 && Math.abs(x) < R - 2 && Math.abs(z) < R - 2) {
          for (let ty = 1; ty <= 3; ty++) setBlock(x, h + ty, z, 4);
          for (let lx = -1; lx <= 1; lx++) {
            for (let lz = -1; lz <= 1; lz++) setBlock(x + lx, h + 4, z + lz, 5);
          }
          setBlock(x, h + 5, z, 5);
        }
      }
    }

    const remotePlayers = new Map();
    const unsubWs = subscribeWs((msg) => {
      if (msg.type === 'voxel_snapshot') {
        for (const [k, bType] of Object.entries(msg.edits || {})) {
          const [bx, by, bz] = k.split(',').map(Number);
          setBlock(bx, by, bz, bType);
        }
        for (const p of msg.players || []) {
          if (p.username === user?.username) continue;
          const av = buildPlayerAvatar(p.username, p.color || '#34d399');
          av.position.set(p.x, p.y - 1.6, p.z);
          scene.add(av);
          remotePlayers.set(p.username, av);
        }
        setPeerCount(remotePlayers.size);
      } else if (msg.type === 'voxel_block_update') {
        const [bx, by, bz] = msg.key.split(',').map(Number);
        setBlock(bx, by, bz, msg.blockType);
      } else if (msg.type === 'voxel_player_move') {
        const p = msg.player;
        let av = remotePlayers.get(p.username);
        if (!av) {
          av = buildPlayerAvatar(p.username, p.color || '#34d399');
          scene.add(av);
          remotePlayers.set(p.username, av);
          setPeerCount(remotePlayers.size);
        }
        av.position.set(p.x, p.y - 1.6, p.z);
        av.rotation.y = p.rotY || 0;
      } else if (msg.type === 'voxel_player_left') {
        const av = remotePlayers.get(msg.username);
        if (av) {
          scene.remove(av);
          remotePlayers.delete(msg.username);
          setPeerCount(remotePlayers.size);
        }
      }
    });
    sendWs({ type: 'voxel_join' });

    const pos = new THREE.Vector3(0, 6, 4);
    let velY = 0;
    let yaw = 0;
    let pitch = 0;
    let canJump = false;
    let swingTime = 0;
    const keys = {};

    const onPointerLockChange = () => setLocked(document.pointerLockElement === renderer.domElement);
    const onMouseMove = (e) => {
      if (document.pointerLockElement !== renderer.domElement) return;
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, pitch - e.movementY * 0.0022));
    };

    const raycaster = new THREE.Raycaster();
    raycaster.far = 8;

    const onMouseDown = (e) => {
      if (document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock();
        return;
      }
      swingTime = 0.2;
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      const meshes = Array.from(blocks.values()).map((b) => b.mesh);
      const hits = raycaster.intersectObjects(meshes, false);
      if (!hits.length) return;
      const hit = hits[0];
      const { x, y, z, key, typeId } = hit.object.userData;

      if (e.button === 0) {
        const bt = BLOCK_TYPES.find((b) => b.id === typeId);
        spawnBreakParticles(x, y, z, bt?.color || '#94a3b8');
        setBlock(x, y, z, 0);
        sendWs({ type: 'voxel_block', key, blockType: 0 });
      } else if (e.button === 2) {
        const n = hit.face.normal;
        const nx = x + Math.round(n.x);
        const ny = y + Math.round(n.y);
        const nz = z + Math.round(n.z);
        const bt = selectedRef.current.id;
        setBlock(nx, ny, nz, bt);
        sendWs({ type: 'voxel_block', key: keyOf(nx, ny, nz), blockType: bt });
      }
    };

    const onContextMenu = (e) => e.preventDefault();
    const onKeyDown = (e) => {
      keys[e.code] = true;
      if (e.code.startsWith('Digit')) {
        const num = Number(e.code.replace('Digit', ''));
        if (num >= 1 && num <= 9) setSelectedIdx(num - 1);
      }
    };
    const onKeyUp = (e) => { keys[e.code] = false; };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let animId = 0;
    let prev = performance.now();
    let lastNet = 0;

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;

      const speed = keys['ShiftLeft'] ? 10.5 : 6.5;
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      let moveX = 0;
      let moveZ = 0;
      if (keys['KeyW']) { moveX += fwdX; moveZ += fwdZ; }
      if (keys['KeyS']) { moveX -= fwdX; moveZ -= fwdZ; }
      if (keys['KeyD']) { moveX += rightX; moveZ += rightZ; }
      if (keys['KeyA']) { moveX -= rightX; moveZ -= rightZ; }

      const len = Math.hypot(moveX, moveZ);
      if (len > 0) {
        pos.x += (moveX / len) * speed * dt;
        pos.z += (moveZ / len) * speed * dt;
      }

      velY -= 22 * dt;
      pos.y += velY * dt;

      const bx = Math.round(pos.x);
      const bz = Math.round(pos.z);
      let groundY = -10;
      for (let checkY = Math.floor(pos.y); checkY >= -10; checkY--) {
        if (blocks.has(keyOf(bx, checkY, bz))) {
          groundY = checkY + 0.5;
          break;
        }
      }
      if (pos.y < groundY + 1.65) {
        pos.y = groundY + 1.65;
        velY = 0;
        canJump = true;
      }
      if (keys['Space'] && canJump) {
        velY = 8.5;
        canJump = false;
      }
      if (pos.y < -15) {
        pos.set(0, 8, 0);
        velY = 0;
      }

      camera.position.copy(pos);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // Hand bob & swing
      const bob = len > 0 ? Math.sin(now * 0.01) * 0.025 : 0;
      if (swingTime > 0) swingTime = Math.max(0, swingTime - dt);
      handBlock.position.y = -0.38 + bob;
      handBlock.rotation.x = 0.2 - swingTime * 4;

      // Wireframe target highlight
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      const hits = raycaster.intersectObjects(Array.from(blocks.values()).map((b) => b.mesh), false);
      if (hits.length) {
        wireBox.visible = true;
        wireBox.position.copy(hits[0].object.position);
      } else {
        wireBox.visible = false;
      }

      // Clouds
      for (const cl of clouds) {
        cl.position.x += 0.6 * dt;
        if (cl.position.x > 55) cl.position.x = -55;
      }

      // Break particles
      for (let i = breakParticles.length - 1; i >= 0; i--) {
        const bp = breakParticles[i];
        bp.life -= dt;
        bp.vy -= 14 * dt;
        bp.mesh.position.x += bp.vx * dt;
        bp.mesh.position.y += bp.vy * dt;
        bp.mesh.position.z += bp.vz * dt;
        if (bp.life <= 0) {
          scene.remove(bp.mesh);
          breakParticles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);

      if (now - lastNet > 70) {
        lastNet = now;
        sendWs({ type: 'voxel_move', x: pos.x, y: pos.y, z: pos.z, rotY: yaw });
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
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      unsubWs();
      sendWs({ type: 'voxel_leave' });
      renderer.dispose();
    };
  }, [isNight]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <div ref={mountRef} className="h-full w-full cursor-crosshair" />

      {/* Crosshair */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-4 w-4 border-2 border-white/80 shadow" />
      </div>

      {/* Top HUD */}
      <div className="pointer-events-none absolute left-4 right-4 top-4 flex items-center justify-between">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/15 bg-black/70 px-3 py-1.5 text-xs backdrop-blur-md">
          <Box className="h-4 w-4 text-emerald-400" />
          <span className="font-bold text-white">VOXEL SANDBOX (Pixel-Art Multiplayer World)</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-emerald-300 backdrop-blur-md">
            <Users className="h-3.5 w-3.5" />
            <span>{peerCount + 1} Builders</span>
          </div>
          <button
            onClick={() => setIsNight((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/10"
          >
            {isNight ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-cyan-300" />}
            {isNight ? 'Day' : 'Night'}
          </button>
        </div>
      </div>

      {!locked && (
        <div className="pointer-events-none absolute inset-x-0 top-20 flex justify-center">
          <div className="rounded-xl border border-emerald-500/40 bg-black/80 px-4 py-2 text-xs text-emerald-300 backdrop-blur-md">
            Click anywhere to lock mouse • <b>WASD</b> Move • <b>Space</b> Jump • <b>Left-Click</b> Break • <b>Right-Click</b> Place • <b>1-9</b> Block
          </div>
        </div>
      )}

      {/* Hotbar */}
      <div className="pointer-events-none absolute bottom-5 inset-x-0 flex justify-center">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-white/15 bg-black/80 p-2 backdrop-blur-md">
          {BLOCK_TYPES.map((b, idx) => (
            <button
              key={b.id}
              onClick={() => setSelectedIdx(idx)}
              className={`flex flex-col items-center rounded-xl px-2.5 py-1.5 transition ${
                selectedIdx === idx ? 'bg-white/20 ring-2 ring-emerald-400' : 'hover:bg-white/10'
              }`}
            >
              <div className="h-6 w-6 rounded border border-white/30 shadow" style={{ backgroundColor: b.color }} />
              <span className="mt-1 text-[10px] text-zinc-300">{idx + 1}. {b.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
