import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const WEAPON_CONFIGS = {
  ak: {
    file: 'models/weapon_rifle_ak.glb',
    label: 'AK-74M • 360° İNCELE',
    scale: 1.0,
    rotY: -0.68,
    camDist: 1.55,
    fov: 35,
  },
  awm: {
    file: 'models/weapon_sniper.glb',
    label: 'AWM .338 • 360° İNCELE',
    scale: 1.0,
    rotY: -0.64,
    camDist: 1.72,
    fov: 34,
  },
  vector: {
    file: 'models/weapon_vector.glb',
    label: 'KRISS VECTOR • 360° İNCELE',
    scale: 1.0,
    rotY: -0.72,
    camDist: 1.48,
    fov: 35,
  },
  karambit: {
    file: 'models/weapon_karambit.glb',
    label: 'KARAMBİT G10 • 360° İNCELE',
    scale: 1.0,
    rotY: -0.45,
    camDist: 1.42,
    fov: 34,
  },
  p226: {
    file: 'models/weapon_pistol.glb',
    label: 'P226 • 360° İNCELE',
    scale: 1.0,
    rotY: -0.62,
    camDist: 1.45,
    fov: 34,
  },
  medkit: {
    file: 'models/medkit.glb',
    label: 'İLK YARDIM ÇANTASI • 360° İNCELE',
    scale: 1.0,
    rotY: -0.5,
    camDist: 1.48,
    fov: 34,
  },
  c4: {
    file: 'models/c4_bomb.glb',
    label: 'C4 BOMBA • 360° İNCELE',
    scale: 1.0,
    rotY: -0.45,
    camDist: 1.48,
    fov: 34,
  },
};

const OPERATOR_CONFIGS = {
  ct_rifleman: { file: 'models/ct_rifleman.glb', accent: 0x3b82f6 },
  ct_heavy: { file: 'models/ct_heavy.glb', accent: 0x2dd4bf },
  t_recon: { file: 'models/t_recon.glb', accent: 0xf5a623 },
};

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function scheduleIdle(fn) {
  if (typeof window.requestIdleCallback === 'function') {
    return window.requestIdleCallback(fn, { timeout: 2500 });
  }
  return window.setTimeout(fn, 350);
}

function loadGltfWithProgress(loader, url, onProgress) {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      resolve,
      (xhr) => {
        if (!onProgress || !xhr) return;
        if (xhr.lengthComputable && xhr.total > 0) {
          const pct = Math.min(100, Math.max(0, Math.round((xhr.loaded / xhr.total) * 100)));
          onProgress(pct);
        }
      },
      reject,
    );
  });
}

function createStudioRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

function createFloorDisc(radius, colorHex, ringColorHex) {
  const group = new THREE.Group();
  const discGeo = new THREE.CircleGeometry(radius, 64);
  const discMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.85,
    metalness: 0.12,
    transparent: true,
    opacity: 0.48,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.receiveShadow = true;
  group.add(disc);

  const ringGeo = new THREE.RingGeometry(radius * 0.82, radius * 0.845, 72);
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColorHex,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.004;
  group.add(ring);
  return { group, ringMat };
}

function resizeRenderer(renderer, camera, shell) {
  const w = Math.max(240, shell.clientWidth || 640);
  const h = Math.max(240, shell.clientHeight || 420);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function normalizeAndCenter(root, targetSize, seatOnFloor = false) {
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const s = targetSize / maxDim;
  root.scale.setScalar(s);

  box.setFromObject(root);
  box.getCenter(center);
  root.position.x -= center.x;
  root.position.z -= center.z;
  if (seatOnFloor) {
    root.position.y -= box.min.y;
  } else {
    root.position.y -= center.y;
  }
}

class HeroStage {
  constructor() {
    this.canvas = document.getElementById('hero-canvas');
    this.shell = document.getElementById('hero-stage-shell');
    this.loaderEl = document.getElementById('hero-loader');
    this.loaderText = document.getElementById('hero-loader-text');
    this.fallbackEl = document.getElementById('hero-fallback');
    this.pauseBtn = document.getElementById('hero-pause-btn');
    this.retryBtn = document.getElementById('hero-retry-btn');
    if (!this.canvas || !this.shell) return;

    this.paused = REDUCED_MOTION;
    this.currentOp = 'ct_rifleman';
    this.currentAnim = 'Idle';
    this.mixer = null;
    this.actions = {};
    this.activeAction = null;
    this.modelRoot = null;
    this.cache = new Map();
    this.inFlight = new Map();
    this.preloadScheduled = false;
    this.clock = new THREE.Clock();
    this.loader = new GLTFLoader();
    this.visible = true;
    this.rafId = null;

    try {
      this.renderer = createStudioRenderer(this.canvas);
    } catch (_) {
      this.showFallback();
      return;
    }

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.85;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.08, 40);
    this.camera.position.set(0.35, 1.38, 3.65);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.minPolarAngle = Math.PI * 0.28;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.target.set(0, 0.92, 0);
    this.controls.autoRotate = !this.paused;
    this.controls.autoRotateSpeed = 0.72;
    this.controls.update();

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.25);
    keyLight.position.set(2.4, 4.2, 3.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    this.scene.add(keyLight);

    this.rimLight = new THREE.DirectionalLight(0x3b82f6, 1.85);
    this.rimLight.position.set(-2.8, 2.4, -2.5);
    this.scene.add(this.rimLight);

    const fillLight = new THREE.HemisphereLight(0x9fc2f5, 0x181c22, 0.65);
    this.scene.add(fillLight);

    const { group: floorGrp, ringMat } = createFloorDisc(1.15, 0x0b111b, 0x3b82f6);
    this.ringMat = ringMat;
    this.scene.add(floorGrp);

    this.stageGroup = new THREE.Group();
    this.scene.add(this.stageGroup);

    this.bindEvents();
    resizeRenderer(this.renderer, this.camera, this.shell);
    this.updatePauseLabel();
    this.loadOperator(this.currentOp);
    this.syncLoop();
  }

  bindEvents() {
    window.addEventListener('resize', () => resizeRenderer(this.renderer, this.camera, this.shell));
    document.addEventListener('visibilitychange', () => this.syncLoop());

    document.querySelectorAll('[data-operator]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const op = btn.getAttribute('data-operator');
        if (!op || !OPERATOR_CONFIGS[op] || op === this.currentOp) return;
        document.querySelectorAll('[data-operator]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        this.loadOperator(op);
      });
    });

    document.querySelectorAll('[data-anim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const anim = btn.getAttribute('data-anim');
        if (!anim) return;
        document.querySelectorAll('[data-anim]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        this.playAnim(anim);
      });
    });

    if (this.pauseBtn) {
      this.pauseBtn.addEventListener('click', () => {
        this.paused = !this.paused;
        this.controls.autoRotate = !this.paused;
        this.updatePauseLabel();
      });
    }

    if (this.retryBtn) {
      this.retryBtn.addEventListener('click', () => this.loadOperator(this.currentOp));
    }

    const io = new IntersectionObserver((entries) => {
      this.visible = entries[0]?.isIntersecting ?? true;
      this.syncLoop();
    }, { threshold: 0.05 });
    io.observe(this.shell);
  }

  syncLoop() {
    const active = Boolean(this.renderer) && this.visible && !document.hidden;
    if (active && this.rafId === null) {
      this.clock.getDelta();
      this.rafId = requestAnimationFrame(() => this.animate());
    } else if (!active && this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  updatePauseLabel() {
    if (!this.pauseBtn) return;
    this.pauseBtn.textContent = this.paused ? 'OYNAT' : 'DURDUR';
  }

  showFallback() {
    if (this.loaderEl) this.loaderEl.hidden = true;
    if (this.fallbackEl) this.fallbackEl.hidden = false;
  }

  fetchOperator(opKey, onProgress) {
    if (this.cache.has(opKey)) {
      return Promise.resolve(this.cache.get(opKey));
    }
    if (this.inFlight.has(opKey)) {
      return this.inFlight.get(opKey);
    }
    const cfg = OPERATOR_CONFIGS[opKey];
    const promise = loadGltfWithProgress(this.loader, cfg.file, onProgress)
      .then((gltf) => {
        this.cache.set(opKey, gltf);
        this.inFlight.delete(opKey);
        return gltf;
      })
      .catch((err) => {
        this.inFlight.delete(opKey);
        throw err;
      });
    this.inFlight.set(opKey, promise);
    return promise;
  }

  scheduleBackgroundPreload() {
    if (this.preloadScheduled) return;
    this.preloadScheduled = true;
    const queue = ['t_recon', 'ct_heavy'];
    const preloadNext = () => {
      if (queue.length === 0) return;
      const nextKey = queue.shift();
      if (this.cache.has(nextKey) || this.inFlight.has(nextKey)) {
        preloadNext();
        return;
      }
      this.fetchOperator(nextKey)
        .catch(() => {})
        .finally(() => scheduleIdle(preloadNext));
    };
    scheduleIdle(preloadNext);
  }

  async loadOperator(opKey) {
    this.currentOp = opKey;
    const cfg = OPERATOR_CONFIGS[opKey];
    if (!cfg) return;
    if (this.fallbackEl) this.fallbackEl.hidden = true;
    if (this.loaderEl) this.loaderEl.hidden = false;
    if (this.loaderText) {
      this.loaderText.textContent = this.cache.has(opKey) ? 'Operatör hazırlanıyor...' : 'Operatör yükleniyor... 0%';
    }

    this.rimLight.color.setHex(cfg.accent);
    this.ringMat.color.setHex(cfg.accent);

    try {
      const gltf = await this.fetchOperator(opKey, (pct) => {
        if (this.currentOp === opKey && this.loaderText) {
          this.loaderText.textContent = `Operatör yükleniyor... ${pct}%`;
        }
      });
      if (this.currentOp !== opKey) return;

      while (this.stageGroup.children.length > 0) {
        this.stageGroup.remove(this.stageGroup.children[0]);
      }
      if (this.mixer) {
        this.mixer.stopAllAction();
        this.mixer = null;
      }
      this.actions = {};
      this.activeAction = null;

      const root = gltf.scene;
      root.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      root.rotation.set(0, -0.22, 0);
      normalizeAndCenter(root, 1.85, true);
      this.stageGroup.add(root);
      this.modelRoot = root;

      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(root);
        for (const clip of gltf.animations) {
          const action = this.mixer.clipAction(clip);
          this.actions[clip.name] = action;
        }
        this.playAnim(this.currentAnim, true);
      }

      if (this.loaderEl) this.loaderEl.hidden = true;
      this.renderer.render(this.scene, this.camera);
      this.syncLoop();

      if (opKey === 'ct_rifleman') {
        requestAnimationFrame(() => this.scheduleBackgroundPreload());
      }
    } catch (_) {
      this.showFallback();
    }
  }

  playAnim(animName, instant = false) {
    this.currentAnim = animName;
    if (!this.mixer) return;
    const next = this.actions[animName] || this.actions.Idle || Object.values(this.actions)[0];
    if (!next) return;
    if (this.activeAction === next && !instant) return;
    next.reset();
    next.setLoop(THREE.LoopRepeat, Infinity);
    next.fadeIn(instant ? 0 : 0.25);
    next.play();
    if (this.activeAction && this.activeAction !== next) {
      this.activeAction.crossFadeTo(next, instant ? 0 : 0.25, true);
    }
    this.activeAction = next;
  }

  animate() {
    this.rafId = null;
    if (!this.visible || document.hidden) return;
    this.rafId = requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.mixer && !this.paused) {
      this.mixer.update(dt);
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

class ArmoryStage {
  constructor() {
    this.canvas = document.getElementById('armory-canvas');
    this.shell = document.getElementById('armory-stage-shell');
    this.loaderEl = document.getElementById('armory-loader');
    this.loaderText = document.getElementById('armory-loader-text');
    this.fallbackEl = document.getElementById('armory-fallback');
    this.labelEl = document.getElementById('armory-active-label');
    this.resetBtn = document.getElementById('armory-reset-btn');
    this.pauseBtn = document.getElementById('armory-pause-btn');
    this.retryBtn = document.getElementById('armory-retry-btn');
    if (!this.canvas || !this.shell) return;

    this.paused = REDUCED_MOTION;
    this.currentKey = 'ak';
    this.cache = new Map();
    this.inFlight = new Map();
    this.loader = new GLTFLoader();
    this.visible = false;
    this.initialized = false;
    this.rafId = null;
    this.targetCamPos = new THREE.Vector3(1.18, 0.34, 1.15);

    if (this.pauseBtn) this.pauseBtn.textContent = this.paused ? 'OYNAT' : 'DURDUR';
    this.bindPreInitEvents();
  }

  bindPreInitEvents() {
    window.addEventListener('breachline:weapon-select', (e) => {
      const key = e.detail?.key;
      if (!key || !WEAPON_CONFIGS[key]) return;
      this.currentKey = key;
      if (!this.initialized) {
        this.initStage();
      } else {
        this.loadWeapon(key);
      }
    });

    const lazyObserver = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        lazyObserver.disconnect();
        if (!this.initialized) {
          this.initStage();
        }
      }
    }, { rootMargin: '260px' });
    lazyObserver.observe(this.shell);
  }

  initStage() {
    if (this.initialized) return;
    this.initialized = true;

    try {
      this.renderer = createStudioRenderer(this.canvas);
    } catch (_) {
      if (this.loaderEl) this.loaderEl.hidden = true;
      if (this.fallbackEl) this.fallbackEl.hidden = false;
      return;
    }

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 1.05;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.04, 30);
    this.camera.position.copy(this.targetCamPos);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.72;
    this.controls.maxDistance = 2.6;
    this.controls.target.set(0, 0, 0);
    this.controls.autoRotate = !this.paused;
    this.controls.autoRotateSpeed = 1.1;

    const key = new THREE.DirectionalLight(0xfff5e4, 2.3);
    key.position.set(2.5, 3.2, 2.6);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x2dd4bf, 1.25);
    rim.position.set(-2.4, 1.5, -2.2);
    this.scene.add(rim);

    const gold = new THREE.DirectionalLight(0xf5a623, 0.9);
    gold.position.set(1.2, -1.0, -2.0);
    this.scene.add(gold);

    const { group: floorGrp } = createFloorDisc(0.88, 0x0b111b, 0xf5a623);
    floorGrp.position.y = -0.34;
    this.scene.add(floorGrp);

    this.modelGroup = new THREE.Group();
    this.scene.add(this.modelGroup);

    this.bindStageEvents();
    resizeRenderer(this.renderer, this.camera, this.shell);
    this.visible = true;
    this.loadWeapon(this.currentKey);
    this.syncLoop();
  }

  bindStageEvents() {
    window.addEventListener('resize', () => resizeRenderer(this.renderer, this.camera, this.shell));
    document.addEventListener('visibilitychange', () => this.syncLoop());

    if (this.resetBtn) {
      this.resetBtn.addEventListener('click', () => {
        const cfg = WEAPON_CONFIGS[this.currentKey];
        if (!cfg) return;
        this.camera.position.set(cfg.camDist * 0.78, cfg.camDist * 0.22, cfg.camDist * 0.72);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
      });
    }

    if (this.pauseBtn) {
      this.pauseBtn.addEventListener('click', () => {
        this.paused = !this.paused;
        this.controls.autoRotate = !this.paused;
        this.pauseBtn.textContent = this.paused ? 'OYNAT' : 'DURDUR';
      });
    }

    if (this.retryBtn) {
      this.retryBtn.addEventListener('click', () => this.loadWeapon(this.currentKey));
    }

    const io = new IntersectionObserver((entries) => {
      this.visible = entries[0]?.isIntersecting ?? true;
      this.syncLoop();
    }, { threshold: 0.05 });
    io.observe(this.shell);
  }

  syncLoop() {
    const active = this.initialized && Boolean(this.renderer) && this.visible && !document.hidden;
    if (active && this.rafId === null) {
      this.rafId = requestAnimationFrame(() => this.animate());
    } else if (!active && this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  fetchWeapon(key, onProgress) {
    if (this.cache.has(key)) {
      return Promise.resolve(this.cache.get(key));
    }
    if (this.inFlight.has(key)) {
      return this.inFlight.get(key);
    }
    const cfg = WEAPON_CONFIGS[key];
    const promise = loadGltfWithProgress(this.loader, cfg.file, onProgress)
      .then((gltf) => {
        this.cache.set(key, gltf);
        this.inFlight.delete(key);
        return gltf;
      })
      .catch((err) => {
        this.inFlight.delete(key);
        throw err;
      });
    this.inFlight.set(key, promise);
    return promise;
  }

  async loadWeapon(key) {
    const cfg = WEAPON_CONFIGS[key];
    if (!cfg) return;
    this.currentKey = key;
    if (this.labelEl) this.labelEl.textContent = cfg.label;
    if (this.fallbackEl) this.fallbackEl.hidden = true;
    if (this.loaderEl) this.loaderEl.hidden = false;
    if (this.loaderText) {
      this.loaderText.textContent = this.cache.has(key) ? '3D model hazırlanıyor...' : '3D model yükleniyor... 0%';
    }

    try {
      const gltf = await this.fetchWeapon(key, (pct) => {
        if (this.currentKey === key && this.loaderText) {
          this.loaderText.textContent = `3D model yükleniyor... ${pct}%`;
        }
      });
      if (this.currentKey !== key) return;

      while (this.modelGroup.children.length > 0) {
        this.modelGroup.remove(this.modelGroup.children[0]);
      }

      const clone = gltf.scene.clone(true);
      clone.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.name && m.name.toLowerCase().includes('lens')) {
              m.transparent = true;
              m.opacity = 0.24;
              m.depthWrite = false;
              m.side = THREE.DoubleSide;
            }
          });
        }
      });
      clone.rotation.set(0, cfg.rotY, 0);
      normalizeAndCenter(clone, 1.08 * (cfg.scale || 1.0), false);
      this.modelGroup.add(clone);

      this.camera.fov = cfg.fov;
      this.camera.position.set(cfg.camDist * 0.78, cfg.camDist * 0.22, cfg.camDist * 0.72);
      this.camera.updateProjectionMatrix();
      this.controls.target.set(0, 0, 0);
      this.controls.update();

      if (this.loaderEl) this.loaderEl.hidden = true;
      this.renderer.render(this.scene, this.camera);
    } catch (_) {
      if (this.loaderEl) this.loaderEl.hidden = true;
      if (this.fallbackEl) this.fallbackEl.hidden = false;
    }
  }

  animate() {
    this.rafId = null;
    if (!this.visible || document.hidden) return;
    this.rafId = requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

new HeroStage();
new ArmoryStage();
