/* ============================================================
 * 核心引擎 —— Three.js 靶场场景 / 玩家手感 / 射击 / 后坐力 / 靶子
 * ============================================================ */

class AimTrainer {
  constructor(canvas) {
    this.canvas = canvas;
    this.audio = new AudioEngine();

    /* ---- 设置（默认值）---- */
    this.settings = {
      sensCm: 30,        // cm / 360°
      fovH: 103,         // 水平 FOV（无畏契约默认）
      targetDistance: 15,// 靶子距离(米)
      volume: 0.6,
      showTrajectory: true,
      crosshairColor: '#00ff88',
      crosshairGap: 8,
      crosshairSize: 8,
      crosshairThickness: 3,
      crosshairDot: true,
      crosshairOutline: true,
    };
    this.degPerPixel = 360 / (this.settings.sensCm * 37.8); // 假设 96 像素/英寸

    /* ---- 玩家状态 ---- */
    this.player = {
      pos: new THREE.Vector3(0, 1.7, 0),   // 眼睛高度 1.7m
      vel: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      onGround: true,
      crouching: false,
      eyeHeight: 1.7,
      crouchHeight: 1.2,
      // 后坐力偏移（临时，停火后恢复）
      recoilPitch: 0,
      recoilYaw: 0,
    };

    /* ---- 武器状态 ---- */
    this.weaponId = 'vandal';
    this.ammo = WEAPONS.vandal.magazine;
    this.reserve = WEAPONS.vandal.reserve;
    this.firing = false;
    this.fireTimer = 0;
    this.recoilIndex = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.ads = false;
    this.equipTimer = 0;
    this.weaponModel = null;

    /* ---- 输入 ---- */
    this.keys = {};
    this.mouseDown = false;
    this.pointerLocked = false;

    /* ---- 场景对象 ---- */
    this.targets = [];
    this.trajectoryMarks = [];
    this.bulletHoles = [];

    /* ---- 统计 ---- */
    this.stats = { shots: 0, hits: 0, headshots: 0, kills: 0 };

    /* ---- 模式 ---- */
    this.mode = null;

    /* ---- 飘字 DOM ---- */
    this.floatTexts = [];

    this._initScene();
    this._initLights();
    this._initEnvironment();
    this._bindEvents();
  }

  /* ================= 场景初始化 ================= */
  _initScene() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8aa0b8);
    this.scene.fog = new THREE.Fog(0x8aa0b8, 40, 160);

    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 400);
    this.camera.rotation.order = 'YXZ';
    this._updateFov();

    this.raycaster = new THREE.Raycaster();
    this.clock = new THREE.Clock();
  }

  _updateFov() {
    const aspect = window.innerWidth / window.innerHeight;
    const vFov = 2 * Math.atan(Math.tan((this.settings.fovH * Math.PI / 180) / 2) / aspect) * 180 / Math.PI;
    this.camera.fov = vFov;
    this.camera.updateProjectionMatrix();
  }

  _initLights() {
    const hemi = new THREE.HemisphereLight(0xdfeafc, 0x556677, 1.0);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(30, 50, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60;
    sun.shadow.camera.far = 200;
    this.scene.add(sun);
  }

  _initEnvironment() {
    // 地面
    const groundGeo = new THREE.PlaneGeometry(200, 200);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x7d8ea0, roughness: 0.9 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 网格线
    const grid = new THREE.GridHelper(200, 80, 0x39434f, 0x39434f);
    grid.material.transparent = true;
    grid.material.opacity = 0.25;
    grid.position.y = 0.01;
    this.scene.add(grid);

    // 训练区平台
    const platGeo = new THREE.BoxGeometry(30, 0.2, 30);
    const platMat = new THREE.MeshStandardMaterial({ color: 0x6b7c8c, roughness: 0.8 });
    const plat = new THREE.Mesh(platGeo, platMat);
    plat.position.set(0, -0.1, -15);
    plat.receiveShadow = true;
    this.scene.add(plat);
    this.platform = plat;

    // 远处墙体（压枪模式用）
    this.wall = new THREE.Mesh(
      new THREE.BoxGeometry(40, 12, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xcfd8e0, roughness: 0.7 })
    );
    this.wall.position.set(0, 6, -60);
    this.wall.receiveShadow = true;
    this.scene.add(this.wall);

    // 几根柱子做参照
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x4a5766, roughness: 0.6 });
    for (let i = -2; i <= 2; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 12, 16), pillarMat);
      p.position.set(i * 8, 6, -60);
      p.castShadow = true;
      this.scene.add(p);
    }

    // 手持武器模型（简化）
    this._buildWeaponModel();
  }

  _buildWeaponModel() {
    this.weaponModel = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.12, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.5, metalness: 0.6 })
    );
    body.position.set(0, -0.02, 0);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.3, 12),
      new THREE.MeshStandardMaterial({ color: 0x111, roughness: 0.4, metalness: 0.8 })
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0, -0.4);
    const grip = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.18, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.6 })
    );
    grip.position.set(0, -0.13, 0.12);
    grip.rotation.x = 0.3;
    this.weaponModel.add(body, barrel, grip);
    this.camera.add(this.weaponModel);
    this.weaponModel.position.set(0.22, -0.24, -0.5);
    this.scene.add(this.camera);
  }

  /* ================= 事件绑定 ================= */
  _bindEvents() {
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      this._emit('lock', this.pointerLocked);
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked) return;
      const dx = e.movementX, dy = e.movementY;
      this.player.yaw -= dx * this.degPerPixel * Math.PI / 180;
      this.player.pitch -= dy * this.degPerPixel * Math.PI / 180;
      const lim = 89 * Math.PI / 180;
      this.player.pitch = Math.max(-lim, Math.min(lim, this.player.pitch));
    });
    document.addEventListener('mousedown', (e) => {
      if (!this.pointerLocked) return;
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2) this.ads = true;
    });
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
      if (e.button === 2) this.ads = false;
    });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyR') this._startReload();
      if (e.code === 'ControlLeft' || e.code === 'ControlRight') this._setCrouch(true);
      if (e.code === 'Space') this._jump();
      // 数字键切枪
      const n = parseInt(e.key);
      if (n >= 1 && n <= WEAPON_ORDER.length) this.switchWeapon(WEAPON_ORDER[n - 1]);
    });
    document.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'ControlLeft' || e.code === 'ControlRight') this._setCrouch(false);
    });
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this._updateFov();
    });
  }

  _jump() {
    if (this.player.onGround) {
      this.player.vel.y = 4.5;
      this.player.onGround = false;
    }
  }

  _setCrouch(c) {
    this.player.crouching = c;
    const target = c ? this.player.crouchHeight : 1.7;
    this.player.eyeHeight = target;
  }

  /* ================= 武器 ================= */
  get weapon() { return WEAPONS[this.weaponId]; }

  switchWeapon(id) {
    if (!WEAPONS[id] || this.reloading) return;
    this.weaponId = id;
    this.ammo = WEAPONS[id].magazine;
    this.reserve = WEAPONS[id].reserve;
    this.recoilIndex = 0;
    this.firing = false;
    this._emit('weapon', id);
  }

  _startReload() {
    if (this.reloading || this.ammo >= this.weapon.magazine) return;
    this.reloading = true;
    this.reloadTimer = this.weapon.reloadTime;
    this.firing = false;
    this.audio.reload();
  }

  _finishReload() {
    const w = this.weapon;
    const need = w.magazine - this.ammo;
    const take = Math.min(need, this.reserve);
    this.ammo += take;
    this.reserve -= take;
    this.reloading = false;
  }

  /* ================= 射击 ================= */
  _tryFire() {
    if (!this.mouseDown || this.reloading || this.equipTimer > 0) return;
    if (this.ammo <= 0) { this._startReload(); return; }
    if (this.fireTimer > 0) return;
    if (!this.weapon.auto) { /* 半自动：只在按下瞬间开火，由 mouseDown 边沿触发 */ }

    this._fireShot();
    this.fireTimer = 1 / this.weapon.fireRate;
  }

  _audioType(w) {
    if (w.category === 'shotgun') return 'shotgun';
    if (w.category === 'sniper') return 'sniper';
    if (w.category === 'heavy') return 'heavy';
    if (w.category === 'smg') return 'smg';
    if (w.category === 'rifle') return 'rifle';
    return 'pistol';
  }

  _fireShot() {
    const w = this.weapon;
    this.ammo--;
    this.stats.shots++;

    // 后坐力（每次射击只应用一次）
    const i = this.recoilIndex;
    this.player.recoilPitch += arrAt(w.recoil.up, i) * Math.PI / 180;
    this.player.recoilYaw += arrAt(w.recoil.side, i) * Math.PI / 180;
    this.recoilIndex++;

    // 基础散布（首发 + 随机 + 移动/ADS 惩罚）
    let spread = (w.recoil.firstSpread || 0.1) + (w.recoil.random || 0.05) * 2;
    if (this.player.vel.length() > 0.5) spread *= 2.2;
    if (this.ads) spread *= 0.7;
    if (this.player.crouching) spread *= 0.8;
    spread = Math.min(spread, 3);

    const pellets = w.pellets || 1;
    const origin = this.camera.position.clone();
    let shotHit = false, shotHead = false, firstHit = null, firstPoint = null;

    // 确保世界矩阵最新（命中检测依赖）
    this.scene.updateMatrixWorld(true);

    for (let p = 0; p < pellets; p++) {
      // 每个弹丸独立散布
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
      const upv = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
      const ang = spread * Math.PI / 180;
      dir.add(right.multiplyScalar((Math.random() - 0.5) * ang));
      dir.add(upv.multiplyScalar((Math.random() - 0.5) * ang));
      dir.normalize();

      this.raycaster.set(origin, dir);
      this.raycaster.far = 200;
      const meshes = [];
      this.targets.forEach(t => t.collectMeshes(meshes));
      meshes.push(this.wall);   // 墙面也参与检测（压枪模式弹道记录）
      const hits = this.raycaster.intersectObjects(meshes, true);

      if (hits.length > 0) {
        const hit = hits[0];
        if (!firstPoint) firstPoint = hit.point.clone();
        const target = this.targets.find(t => t.containsMesh(hit.object));
        if (target) {
          const info = target.registerHit(hit, this.weapon);
          if (info) {
            shotHit = true;
            if (info.isHeadshot) shotHead = true;
            if (info.killed) { this.stats.kills++; this.audio.kill(); }
            if (!firstHit) firstHit = info;
          }
        }
        this._spawnBulletHole(hit.point, hit.object);
      }
    }

    if (shotHit) {
      this.stats.hits++;
      if (shotHead) { this.stats.headshots++; this.audio.headshot(); }
      else this.audio.hit();
      if (firstHit) this._spawnFloatText(firstPoint, firstHit);
    }

    this.audio.gunshot(this._audioType(w));

    // 方法级射击方向（供弹道痕迹与模式回调使用）
    const shotDir = new THREE.Vector3();
    this.camera.getWorldDirection(shotDir);

    // 弹道痕迹
    if (this.settings.showTrajectory) {
      const end = firstPoint ? firstPoint : origin.clone().add(shotDir.clone().multiplyScalar(100));
      this._spawnTrajectory(origin, end);
    }

    if (this.mode && this.mode.onShot) this.mode.onShot({ origin, dir: shotDir, hit: firstHit, point: firstPoint });
  }

  _spawnTrajectory(from, to) {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    const mat = new THREE.LineBasicMaterial({ color: 0xffffcc, transparent: true, opacity: 0.5 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.trajectoryMarks.push({ line, life: 0.08 });
  }

  _spawnBulletHole(point, object) {
    const hole = new THREE.Mesh(
      new THREE.CircleGeometry(0.04, 8),
      new THREE.MeshBasicMaterial({ color: 0x111111 })
    );
    hole.position.copy(point);
    hole.lookAt(this.camera.position);
    // 略微朝相机方向偏移避免 z-fighting
    hole.position.addScaledVector(hole.getWorldDirection(new THREE.Vector3()), 0.005);
    this.scene.add(hole);
    this.bulletHoles.push(hole);
    if (this.bulletHoles.length > 200) {
      const old = this.bulletHoles.shift();
      this.scene.remove(old); old.geometry.dispose(); old.material.dispose();
    }
  }

  _spawnFloatText(point, info) {
    const v = point.clone().project(this.camera);
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = 'float-text' + (info.isHeadshot ? ' head' : '');
    el.textContent = (info.isHeadshot ? '爆头 ' : '') + Math.round(info.damage);
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    document.getElementById('overlay').appendChild(el);
    this.floatTexts.push({ el, life: 0.7 });
    setTimeout(() => { el.remove(); }, 700);
  }

  /* ================= 移动 ================= */
  _updateMovement(dt) {
    const w = this.weapon;
    let speed = w.moveSpeed;
    if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) speed *= 0.52;
    if (this.player.crouching) speed *= 0.5;

    const forward = new THREE.Vector3(-Math.sin(this.player.yaw), 0, -Math.cos(this.player.yaw));
    const right = new THREE.Vector3(Math.cos(this.player.yaw), 0, -Math.sin(this.player.yaw));
    let mx = 0, mz = 0;
    if (this.keys['KeyW']) { mx += forward.x; mz += forward.z; }
    if (this.keys['KeyS']) { mx -= forward.x; mz -= forward.z; }
    if (this.keys['KeyA']) { mx -= right.x; mz -= right.z; }
    if (this.keys['KeyD']) { mx += right.x; mz += right.z; }
    const len = Math.hypot(mx, mz);
    if (len > 0) { mx /= len; mz /= len; }

    this.player.vel.x = mx * speed;
    this.player.vel.z = mz * speed;

    // 重力
    this.player.vel.y -= 9.8 * dt;
    this.player.pos.x += this.player.vel.x * dt;
    this.player.pos.z += this.player.vel.z * dt;
    this.player.pos.y += this.player.vel.y * dt;

    // 地面碰撞
    if (this.player.pos.y <= this.player.eyeHeight) {
      this.player.pos.y = this.player.eyeHeight;
      this.player.vel.y = 0;
      this.player.onGround = true;
    }

    // 活动范围限制
    this.player.pos.x = Math.max(-14, Math.min(14, this.player.pos.x));
    this.player.pos.z = Math.max(-40, Math.min(40, this.player.pos.z));

    // 视角
    this.camera.position.copy(this.player.pos);
    this.camera.rotation.y = this.player.yaw;
    this.camera.rotation.x = this.player.pitch + this.player.recoilPitch;

    // 后坐力恢复
    const rec = w.recoil.recovery * Math.PI / 180 * dt * 60;
    if (!this.firing && this.mouseDown === false) {
      this.player.recoilPitch *= Math.max(0, 1 - dt * 8);
      this.player.recoilYaw *= Math.max(0, 1 - dt * 8);
      this.recoilIndex = Math.max(0, this.recoilIndex - dt * 15);
    }
  }

  /* ================= 主循环 ================= */
  start() {
    this._last = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const dt = Math.min((now - this._last) / 1000, 0.05);
      this._last = now;
      this._update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    requestAnimationFrame(loop);
  }

  _update(dt) {
    // 计时器
    if (this.fireTimer > 0) this.fireTimer -= dt;
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) this._finishReload();
    }
    if (this.equipTimer > 0) this.equipTimer -= dt;

    // 全自动射击（半自动在 mousedown 边沿处理）
    if (this.mouseDown && this.weapon.auto) this._tryFire();

    this._updateMovement(dt);

    // 弹道痕迹生命周期
    for (let i = this.trajectoryMarks.length - 1; i >= 0; i--) {
      const t = this.trajectoryMarks[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose(); t.line.material.dispose();
        this.trajectoryMarks.splice(i, 1);
      }
    }

    // 靶子更新
    this.targets.forEach(t => t.update(dt));

    // 模式更新
    if (this.mode && this.mode.update) this.mode.update(dt);

    this._updateHUD();
  }

  /* ================= HUD ================= */
  _updateHUD() {
    const w = this.weapon;
    const set = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
    set('hud-ammo', this.ammo);
    set('hud-reserve', this.reserve);
    set('hud-weapon', w.cn + ' ' + w.name);
    set('hud-category', CATEGORY_NAMES[w.category] || '');
    set('hud-shots', this.stats.shots);
    set('hud-hits', this.stats.hits);
    set('hud-head', this.stats.headshots);
    set('hud-kills', this.stats.kills);
    set('hud-hsrate', this.stats.shots > 0 ? Math.round(this.stats.headshots / this.stats.shots * 100) + '%' : '0%');
    set('hud-acc', this.stats.shots > 0 ? Math.round(this.stats.hits / this.stats.shots * 100) + '%' : '0%');

    // 准星扩散
    const spread = this._currentSpread();
    this._emit('spread', spread);
  }

  _currentSpread() {
    const w = this.weapon;
    let s = (w.recoil.firstSpread || 0.1) + (w.recoil.random || 0.05) * 2;
    if (this.player.vel.length() > 0.5) s *= 2.2;
    if (this.ads) s *= 0.7;
    if (this.player.crouching) s *= 0.8;
    // 连发会累积散布
    if (this.firing) s += this.recoilIndex * 0.03;
    return Math.min(s, 3);
  }

  /* ================= 事件 ================= */
  _listeners = {};
  on(evt, fn) { (this._listeners[evt] = this._listeners[evt] || []).push(fn); }
  _emit(evt, data) { (this._listeners[evt] || []).forEach(fn => fn(data)); }

  /* ================= 靶子管理 ================= */
  addTarget(target) { this.targets.push(target); this.scene.add(target.group); return target; }
  removeTarget(target) {
    const i = this.targets.indexOf(target);
    if (i >= 0) this.targets.splice(i, 1);
    this.scene.remove(target.group);
    target.dispose();
  }
  clearTargets() {
    while (this.targets.length) this.removeTarget(this.targets[0]);
  }
  clearBulletHoles() {
    while (this.bulletHoles.length) {
      const h = this.bulletHoles.shift();
      this.scene.remove(h); h.geometry.dispose(); h.material.dispose();
    }
  }

  /* ================= 灵敏度 ================= */
  setSens(cm360) {
    this.settings.sensCm = cm360;
    this.degPerPixel = 360 / (cm360 * 37.8);
    this._emit('sens', cm360);
  }
  setFov(fovH) {
    this.settings.fovH = fovH;
    this._updateFov();
  }
}

/* 半自动开火边沿触发（在 mouseDown 时开一枪） */
document.addEventListener('mousedown', (e) => {
  const g = window.trainer;
  if (!g || e.button !== 0) return;
  if (!g.pointerLocked) return;
  if (!g.weapon.auto && g.ammo > 0 && !g.reloading) {
    if (g.fireTimer <= 0) {
      g._fireShot();
      g.fireTimer = 1 / g.weapon.fireRate;
    }
  }
});
