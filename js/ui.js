/* ============================================================
 * UI —— 准星渲染 / 主菜单 / 设置面板 / 灵敏度换算
 * ============================================================ */

class UI {
  constructor(engine) {
    this.engine = engine;
    this.crosshairCanvas = document.getElementById('crosshair');
    this._resizeCrosshair();
    this._buildWeaponList();
    this._bindMenu();
    this._bindSettings();
    this._currentMode = 'practice';

    // 监听引擎事件
    engine.on('lock', (locked) => this._onLock(locked));
    engine.on('spread', (s) => { this._spread = s; });

    // 准星渲染循环 + 模式 HUD 刷新
    const render = () => {
      requestAnimationFrame(render);
      this._drawCrosshair();
      this.updateModeHUD();
    };
    requestAnimationFrame(render);

    // 初始显示
    document.getElementById('menu').classList.add('show');
  }

  _resizeCrosshair() {
    this.crosshairCanvas.width = window.innerWidth;
    this.crosshairCanvas.height = window.innerHeight;
  }

  /* ============ 准星 ============ */
  _drawCrosshair() {
    const s = this.engine.settings;
    const ctx = this.crosshairCanvas.getContext('2d');
    const w = this.crosshairCanvas.width, h = this.crosshairCanvas.height;
    ctx.clearRect(0, 0, w, h);
    if (document.getElementById('menu').classList.contains('show')) return;

    const cx = w / 2, cy = h / 2;
    const spreadPx = (this._spread || 0) * 30;
    const gap = s.crosshairGap + spreadPx;
    const size = s.crosshairSize;
    const t = s.crosshairThickness;

    ctx.lineWidth = t;
    if (s.crosshairOutline) {
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = t + 2;
      this._strokeCross(ctx, cx, cy, gap, size);
    }
    ctx.strokeStyle = s.crosshairColor;
    ctx.lineWidth = t;
    this._strokeCross(ctx, cx, cy, gap, size);
    if (s.crosshairDot) {
      ctx.fillStyle = s.crosshairColor;
      ctx.fillRect(cx - t / 2, cy - t / 2, t, t);
    }
  }

  _strokeCross(ctx, cx, cy, gap, size) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - gap - size); ctx.lineTo(cx, cy - gap);
    ctx.moveTo(cx, cy + gap); ctx.lineTo(cx, cy + gap + size);
    ctx.moveTo(cx - gap - size, cy); ctx.lineTo(cx - gap, cy);
    ctx.moveTo(cx + gap, cy); ctx.lineTo(cx + gap + size, cy);
    ctx.stroke();
  }

  /* ============ 武器列表 ============ */
  _buildWeaponList() {
    const container = document.getElementById('weapon-list');
    const groups = {};
    WEAPON_ORDER.forEach(id => {
      const w = WEAPONS[id];
      (groups[w.category] = groups[w.category] || []).push(id);
    });
    let html = '';
    Object.keys(groups).forEach(cat => {
      html += `<div class="weapon-cat">${CATEGORY_NAMES[cat]}</div><div class="weapon-grid">`;
      groups[cat].forEach(id => {
        const w = WEAPONS[id];
        html += `<button class="weapon-btn" data-id="${id}" title="${w.name}">
          <span class="w-name">${w.cn}</span>
          <span class="w-sub">${w.magazine}发 · ${w.fireRate}发/s</span>
        </button>`;
      });
      html += '</div>';
    });
    container.innerHTML = html;
    container.querySelectorAll('.weapon-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.weapon-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.engine.switchWeapon(btn.dataset.id);
        this._updateWeaponInfo(btn.dataset.id);
      });
    });
    container.querySelector('.weapon-btn[data-id="vandal"]').classList.add('active');
    this._updateWeaponInfo('vandal');
  }

  _updateWeaponInfo(id) {
    const w = WEAPONS[id];
    document.getElementById('w-info-name').textContent = `${w.cn} ${w.name}`;
    document.getElementById('w-info-cat').textContent = CATEGORY_NAMES[w.category] || '';
    document.getElementById('w-info-dmg').textContent = `爆头 ${w.damage.head} · 身体 ${w.damage.body} · 腿 ${w.damage.leg}`;
    document.getElementById('w-info-rate').textContent = `射速 ${w.fireRate} 发/秒 · 弹匣 ${w.magazine} · 移速 ${w.moveSpeed} m/s`;
  }

  /* ============ 菜单 ============ */
  _bindMenu() {
    // 模式选择
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this._currentMode = btn.dataset.mode;
        document.getElementById('mode-desc').textContent = MODES[this._currentMode].desc;
      });
    });

    document.getElementById('btn-start').addEventListener('click', () => this._start());
    document.getElementById('btn-resume').addEventListener('click', () => this._resume());
    document.getElementById('btn-exit').addEventListener('click', () => this._exitToMenu());
  }

  _start() {
    this.engine.audio.init();
    this.engine.audio.resume();
    document.getElementById('menu').classList.remove('show');
    document.getElementById('pause').classList.remove('show');
    this.engine.canvas.requestPointerLock();
    // 锁定成功后启动（见 _onLock）
    this._pendingStart = true;
  }

  _resume() {
    document.getElementById('pause').classList.remove('show');
    this.engine.canvas.requestPointerLock();
    this._pendingStart = true;
  }

  _exitToMenu() {
    document.getElementById('pause').classList.remove('show');
    document.getElementById('menu').classList.add('show');
    if (this.engine.mode) { this.engine.mode.stop(); this.engine.mode = null; }
    this.engine.clearTargets();
    this.engine.clearBulletHoles();
  }

  _onLock(locked) {
    if (locked) {
      document.getElementById('hud').classList.add('show');
      if (this._pendingStart) {
        this._pendingStart = false;
        this._launchMode();
      }
    } else {
      document.getElementById('hud').classList.remove('show');
      // 游戏进行中解锁 = 暂停
      if (this.engine.mode && !document.getElementById('menu').classList.contains('show')) {
        document.getElementById('pause').classList.add('show');
      }
    }
  }

  _launchMode() {
    if (this.engine.mode) this.engine.mode.stop();
    const modeDef = MODES[this._currentMode];
    this.engine.mode = new modeDef.cls(this.engine);
    this.engine.mode.start();
    // 重置统计
    this.engine.stats = { shots: 0, hits: 0, headshots: 0, kills: 0 };
    document.getElementById('hud-mode-name').textContent = modeDef.icon + ' ' + modeDef.name;
  }

  /* ============ 设置面板 ============ */
  _bindSettings() {
    const eng = this.engine;

    // 灵敏度滑条（cm/360）
    const sensSlider = document.getElementById('sens-slider');
    const sensVal = document.getElementById('sens-val');
    sensSlider.value = eng.settings.sensCm;
    sensVal.textContent = eng.settings.sensCm + ' cm/360°';
    sensSlider.addEventListener('input', () => {
      const v = parseFloat(sensSlider.value);
      eng.setSens(v);
      sensVal.textContent = v + ' cm/360°';
    });

    // 灵敏度换算助手
    document.getElementById('calc-apply').addEventListener('click', () => {
      const sens = parseFloat(document.getElementById('calc-sens').value);
      const dpi = parseFloat(document.getElementById('calc-dpi').value);
      if (sens > 0 && dpi > 0) {
        const cm360 = Math.round(5200 / (sens * dpi) * 10) / 10;
        sensSlider.value = Math.max(5, Math.min(100, cm360));
        eng.setSens(parseFloat(sensSlider.value));
        sensVal.textContent = cm360 + ' cm/360°';
        document.getElementById('calc-result').textContent =
          `已匹配：游戏内 ${sens} × DPI ${dpi} = eDPI ${Math.round(sens * dpi)} → ${cm360} cm/360°`;
      }
    });

    // FOV
    const fovSlider = document.getElementById('fov-slider');
    const fovVal = document.getElementById('fov-val');
    fovSlider.value = eng.settings.fovH;
    fovVal.textContent = eng.settings.fovH + '°';
    fovSlider.addEventListener('input', () => {
      eng.setFov(parseFloat(fovSlider.value));
      fovVal.textContent = fovSlider.value + '°';
    });

    // 音量
    document.getElementById('vol-slider').addEventListener('input', (e) => {
      eng.settings.volume = parseFloat(e.target.value);
      if (eng.audio.master) eng.audio.master.gain.value = eng.settings.volume;
    });

    // 弹道痕迹
    document.getElementById('opt-traj').addEventListener('change', (e) => {
      eng.settings.showTrajectory = e.target.checked;
    });

    // 准星设置
    const s = eng.settings;
    document.getElementById('ch-color').addEventListener('input', (e) => s.crosshairColor = e.target.value);
    document.getElementById('ch-gap').addEventListener('input', (e) => s.crosshairGap = parseFloat(e.target.value));
    document.getElementById('ch-size').addEventListener('input', (e) => s.crosshairSize = parseFloat(e.target.value));
    document.getElementById('ch-thick').addEventListener('input', (e) => s.crosshairThickness = parseFloat(e.target.value));
    document.getElementById('ch-dot').addEventListener('change', (e) => s.crosshairDot = e.target.checked);
    document.getElementById('ch-outline').addEventListener('change', (e) => s.crosshairOutline = e.target.checked);
  }

  /* 供模式每帧更新 HUD 附加信息 */
  updateModeHUD() {
    const el = document.getElementById('hud-mode-info');
    if (this.engine.mode && el) el.innerHTML = this.engine.mode.getHUD();
  }
}
