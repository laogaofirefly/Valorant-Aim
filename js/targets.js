/* ============================================================
 * 靶子 —— 人形假人(头/身/腿三段判定) + 圆盘靶
 * ============================================================ */

/* 根据距离计算伤害（含衰减插值） */
function calcDamage(weapon, part, dist) {
  let dmg;
  const [s, e] = weapon.falloff || [0, 0];
  if (dist <= s || e <= 0) {
    dmg = weapon.damage[part];
  } else {
    const t = Math.min(1, (dist - s) / (e - s));
    dmg = weapon.damage[part] * (1 - t) + weapon.damageFar[part] * t;
  }
  return dmg;
}

class HumanoidTarget {
  constructor(engine, opts = {}) {
    this.engine = engine;
    this.group = new THREE.Group();
    this.maxHp = opts.hp || 150;
    this.hp = this.maxHp;
    this.alive = true;
    this.type = 'humanoid';
    this.flashTimer = 0;
    this._mats = [];

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xa8c8e2, roughness: 0.5 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0x3d5a75, roughness: 0.5 });
    const legMat  = new THREE.MeshStandardMaterial({ color: 0x6f8faa, roughness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x2f4d66, roughness: 0.6 });
    bodyMat.userData.base = 0xa8c8e2;
    headMat.userData.base = 0x3d5a75;
    legMat.userData.base = 0x6f8faa;
    accentMat.userData.base = 0x2f4d66;
    this._mats.push(bodyMat, headMat, legMat, accentMat);

    // 头
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), headMat);
    head.position.y = 1.72;
    head.userData = { target: this, part: 'head' };
    // 躯干（含肩）
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.3), bodyMat);
    torso.position.y = 1.28;
    torso.userData = { target: this, part: 'body' };
    // 手臂 ×2
    const armGeo = new THREE.BoxGeometry(0.13, 0.56, 0.15);
    const armL = new THREE.Mesh(armGeo, bodyMat);
    armL.position.set(-0.35, 1.22, 0);
    armL.userData = { target: this, part: 'body' };
    const armR = new THREE.Mesh(armGeo, bodyMat);
    armR.position.set(0.35, 1.22, 0);
    armR.userData = { target: this, part: 'body' };
    // 腿 ×2
    const legGeo = new THREE.BoxGeometry(0.22, 0.72, 0.22);
    const legL = new THREE.Mesh(legGeo, legMat);
    legL.position.set(-0.14, 0.42, 0);
    legL.userData = { target: this, part: 'leg' };
    const legR = new THREE.Mesh(legGeo, legMat);
    legR.position.set(0.14, 0.42, 0);
    legR.userData = { target: this, part: 'leg' };
    // 底座
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.1, 16), accentMat);
    base.position.y = 0.05;

    this.group.add(head, torso, armL, armR, legL, legR, base);
    this.meshes = [head, torso, armL, armR, legL, legR];
    this.group.position.copy(opts.position || new THREE.Vector3(0, 0, -15));

    // 血条
    this._buildHpBar();
  }

  _buildHpBar() {
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x222222 })
    );
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x33cc66 })
    );
    this.hpBar = { bg, fill };
    bg.position.y = 2.0; fill.position.y = 2.0;
    fill.position.z = 0.001;
    this.group.add(bg, fill);
  }

  collectMeshes(arr) { arr.push(...this.meshes); }
  containsMesh(mesh) { return mesh.userData.target === this; }

  registerHit(hit, weapon) {
    if (!this.alive) return null;
    const part = hit.object.userData.part;
    const dmg = calcDamage(weapon, part, hit.distance);
    this.hp -= dmg;
    const killed = this.hp <= 0;
    if (killed) this.alive = false;
    this.flashTimer = 0.12;

    // 血条更新
    const ratio = Math.max(0, this.hp / this.maxHp);
    this.hpBar.fill.scale.x = ratio;
    this.hpBar.fill.position.x = -(0.5 - 0.5 * ratio);
    this.hpBar.fill.material.color.setHex(killed ? 0xcc3333 : 0x33cc66);

    return { point: hit.point, part, damage: dmg, killed, isHeadshot: part === 'head', target: this };
  }

  update(dt) {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      const flash = this.flashTimer > 0;
      this._mats.forEach(m => m.color.setHex(flash ? 0xffffff : m.userData.base));
    }
    if (!this.alive) {
      this.group.rotation.x = Math.min(this.group.rotation.x + dt * 4, Math.PI / 2);
      this.group.position.y = Math.max(this.group.position.y - dt * 1.5, -0.1);
    }
    // 血条始终面向相机
    this.hpBar.bg.quaternion.copy(this.engine.camera.quaternion);
    this.hpBar.fill.quaternion.copy(this.engine.camera.quaternion);
  }

  dispose() {
    this.meshes.forEach(m => { m.geometry.dispose(); });
    this._mats.forEach(m => m.dispose());
    this.hpBar.bg.geometry.dispose(); this.hpBar.bg.material.dispose();
    this.hpBar.fill.geometry.dispose(); this.hpBar.fill.material.dispose();
  }
}

class OrbTarget {
  constructor(engine, opts = {}) {
    this.engine = engine;
    this.group = new THREE.Group();
    this.alive = true;
    this.type = 'orb';
    this.radius = opts.radius || 0.28;
    this.flashTimer = 0;
    this._baseColor = opts.color || 0xff5566;

    const mat = new THREE.MeshStandardMaterial({ color: this._baseColor, roughness: 0.4, emissive: 0x331111, emissiveIntensity: 0.4 });
    this._mat = mat;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(this.radius, 24, 24), mat);
    orb.userData = { target: this, part: 'body' };
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(this.radius + 0.06, 0.025, 8, 32),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    this.group.add(orb, ring);
    this.meshes = [orb];
    this.group.position.copy(opts.position || new THREE.Vector3(0, 1.7, -15));
  }

  collectMeshes(arr) { arr.push(...this.meshes); }
  containsMesh(mesh) { return mesh.userData.target === this; }

  registerHit(hit, weapon) {
    if (!this.alive) return null;
    this.alive = false;
    this.flashTimer = 0.1;
    return { point: hit.point, part: 'body', damage: 1, killed: true, isHeadshot: false, target: this };
  }

  /* 供模式复用：在随机空位重生 */
  respawn(position) {
    this.alive = true;
    this.flashTimer = 0;
    this.group.scale.set(1, 1, 1);
    this._mat.color.setHex(this._baseColor);
    this.group.position.copy(position);
  }

  update(dt) {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      this._mat.color.setHex(this.flashTimer > 0 ? 0xffffff : this._baseColor);
    }
    if (!this.alive) {
      this.group.scale.multiplyScalar(Math.max(0, 1 - dt * 6));
    }
  }

  dispose() {
    this.meshes.forEach(m => m.geometry.dispose());
    this._mat.dispose();
    this.group.children.forEach(c => { if (c.geometry) c.geometry.dispose(); if (c.material) c.material.dispose(); });
  }
}
