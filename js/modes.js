/* ============================================================
 * 四种练枪模式：固定靶打靶 / 移动靶跟踪 / 反应训练 / 后坐力压枪
 * ============================================================ */

class Mode {
  constructor(engine) { this.engine = engine; this.elapsed = 0; }
  start() { this.elapsed = 0; }
  stop() {}
  update(dt) { this.elapsed += dt; }
  onShot(data) {}
  reset() {}
  getHUD() { return ''; }
  _dist() { return this.engine.settings.targetDistance; }
}

/* ================= 固定靶打靶 ================= */
class PracticeMode extends Mode {
  constructor(engine) { super(engine); this.roundTime = 60; this.remaining = 60; this.kills = 0; }
  start() {
    super.start();
    this.kills = 0;
    this.remaining = this.roundTime;
    this.engine.clearTargets();
    this._spawnRow();
  }
  _spawnRow() {
    const d = this._dist();
    const xs = [-4, -2, 0, 2, 4];
    xs.forEach(x => {
      const t = new HumanoidTarget(this.engine, { hp: 150, position: new THREE.Vector3(x, 0, -d) });
      this.engine.addTarget(t);
    });
  }
  update(dt) {
    super.update(dt);
    this.remaining -= dt;
    if (this.remaining <= 0) this.remaining = 0;
    // 补位：被击杀的假人 0.9s 后原地重生（反向遍历避免改数组问题）
    const toRespawn = [];
    for (let i = this.engine.targets.length - 1; i >= 0; i--) {
      const t = this.engine.targets[i];
      if (t.type !== 'humanoid') continue;
      if (!t.alive && t._respawnTimer === undefined) t._respawnTimer = 0.9;
      if (t._respawnTimer !== undefined) {
        t._respawnTimer -= dt;
        if (t._respawnTimer <= 0) {
          toRespawn.push(t.group.position.clone());
          this.engine.removeTarget(t);
        }
      }
    }
    toRespawn.forEach(pos => {
      this.engine.addTarget(new HumanoidTarget(this.engine, { hp: 150, position: pos }));
    });
  }
  onShot(data) {
    if (data.hit && data.hit.killed) this.kills++;
  }
  getHUD() {
    return `<div class="mode-stat">⏱ 剩余 <b>${Math.ceil(this.remaining)}</b>s</div>
            <div class="mode-stat">击杀 <b>${this.kills}</b></div>
            <div class="mode-hint">爆头伤害最高 · 站桩命中率更高 · 移动会大幅降低精度</div>`;
  }
}

/* ================= 移动靶跟踪 ================= */
class TrackingMode extends Mode {
  constructor(engine) { super(engine); this.phase = 0; }
  start() {
    super.start();
    this.engine.clearTargets();
    this.engine.clearBulletHoles();
    const d = this._dist();
    const configs = [
      { y: 1.3, z: -d, amp: 4, speed: 0.8, color: 0xff5566, type: 'horizontal' },
      { y: 2.0, z: -d + 4, amp: 3, speed: 0.6, color: 0xffaa33, type: 'horizontal', phase: 2 },
      { y: 1.0, z: -d + 8, amp: 5, speed: 0.5, color: 0x55aaff, type: 'circle', radius: 2.5 },
    ];
    configs.forEach(c => {
      const t = new OrbTarget(this.engine, {
        radius: 0.24, color: c.color,
        position: new THREE.Vector3(0, c.y, c.z),
        motion: { type: c.type, amplitude: c.amp, speed: c.speed, radius: c.radius || 0, phase: c.phase || 0, centerX: 0, y: c.y, z: c.z },
      });
      this.engine.addTarget(t);
    });
  }
  update(dt) {
    super.update(dt);
    this.phase += dt;
    this.engine.targets.forEach(t => {
      if (t.type === 'orb' && t.motion) {
        const m = t.motion;
        if (m.type === 'horizontal') {
          t.group.position.x = m.centerX + Math.sin(this.phase * m.speed + m.phase) * m.amplitude;
        } else if (m.type === 'circle') {
          t.group.position.x = m.centerX + Math.cos(this.phase * m.speed + m.phase) * m.radius;
          t.group.position.y = m.y + Math.sin(this.phase * m.speed * 1.4 + m.phase) * 0.7;
        }
      }
    });
  }
  onShot(data) {
    if (data.hit && data.hit.killed) {
      // 命中后重生到随机位置继续移动
      const t = data.hit.target;
      if (t && t.motion) {
        t.alive = true;
        t.group.scale.set(1, 1, 1);
        t.group.position.x = (Math.random() - 0.5) * 10;
        t.group.position.y = 1.0 + Math.random() * 1.2;
      }
    }
  }
  getHUD() {
    const acc = this.engine.stats.shots > 0 ? Math.round(this.engine.stats.hits / this.engine.stats.shots * 100) : 0;
    return `<div class="mode-stat">跟枪命中率 <b>${acc}%</b></div>
            <div class="mode-hint">移动靶练习平滑瞄准与跟枪 · 命中即刷新新靶</div>`;
  }
}

/* ================= 反应训练 ================= */
class ReactionMode extends Mode {
  constructor(engine) { super(engine); this.reactTimes = []; this.visibleTime = 0; this.spawnTime = 0; }
  start() {
    super.start();
    this.reactTimes = [];
    this.engine.clearTargets();
    this.engine.clearBulletHoles();
    this._spawn();
  }
  _spawn() {
    this.engine.clearTargets();
    const d = this._dist();
    const x = (Math.random() - 0.5) * 16;
    const y = 0.9 + Math.random() * 1.4;
    const t = new OrbTarget(this.engine, {
      radius: 0.3, color: 0x44dd66,
      position: new THREE.Vector3(x, y, -d),
    });
    this.engine.addTarget(t);
    this.visibleTime = 0.9;
    this.spawnTime = performance.now();
  }
  update(dt) {
    super.update(dt);
    this.visibleTime -= dt;
    if (this.visibleTime <= 0) this._spawn();
  }
  onShot(data) {
    if (data.hit && data.hit.killed) {
      const rt = (performance.now() - this.spawnTime) / 1000;
      this.reactTimes.push(rt);
      this._spawn();
    }
  }
  getHUD() {
    const avg = this.reactTimes.length ? (this.reactTimes.reduce((a, b) => a + b, 0) / this.reactTimes.length * 1000).toFixed(0) : '—';
    const best = this.reactTimes.length ? Math.min(...this.reactTimes) * 1000 : 0;
    return `<div class="mode-stat">平均反应 <b>${avg}</b> ms</div>
            <div class="mode-stat">最快 <b>${best.toFixed(0)}</b> ms</div>
            <div class="mode-stat">命中 <b>${this.reactTimes.length}</b></div>
            <div class="mode-hint">靶子 0.9s 后消失 · 练习快速定位与甩枪</div>`;
  }
}

/* ================= 后坐力压枪 ================= */
class RecoilMode extends Mode {
  constructor(engine) { super(engine); this.recording = null; }
  start() {
    super.start();
    this.engine.clearTargets();
    this.engine.clearBulletHoles();
    this.recording = null;
    this.engine.player.pos.set(0, this.engine.player.eyeHeight, -30);
    this.engine.player.yaw = 0; this.engine.player.pitch = 0;
  }
  onShot(data) {
    // 记录弹孔位置用于统计
    if (data.point) {
      if (!this.recording) this.recording = { points: [] };
      this.recording.points.push(data.point.clone());
    }
  }
  reset() {
    this.engine.clearBulletHoles();
    this.recording = null;
  }
  getHUD() {
    let html = `<div class="mode-hint">按住左键连发观察弹道 · 向下拉鼠标(压枪)抵消上跳</div>`;
    if (this.recording && this.recording.points.length >= 2) {
      const pts = this.recording.points;
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      let maxR = 0;
      pts.forEach(p => maxR = Math.max(maxR, Math.hypot(p.x - cx, p.y - cy)));
      const spreadY = Math.max(...pts.map(p => p.y)) - Math.min(...pts.map(p => p.y));
      html += `<div class="mode-stat">弹着点 <b>${pts.length}</b></div>
               <div class="mode-stat">散布半径 <b>${(maxR * 100).toFixed(0)}</b> cm</div>
               <div class="mode-stat">垂直上跳 <b>${(spreadY * 100).toFixed(0)}</b> cm</div>`;
    }
    return html;
  }
}

/* ================= 模式注册 ================= */
const MODES = {
  practice: { name: '固定靶打靶', icon: '🎯', cls: PracticeMode, desc: '一排假人，练习定位、爆头与连发精度' },
  tracking: { name: '移动靶跟踪', icon: '🔁', cls: TrackingMode, desc: '移动靶练习平滑跟枪' },
  reaction: { name: '反应训练', icon: '⚡', cls: ReactionMode, desc: '靶子随机闪现，练习反应与甩枪' },
  recoil:   { name: '后坐力压枪', icon: '📐', cls: RecoilMode, desc: '观察弹道并练习压枪控制' },
};
