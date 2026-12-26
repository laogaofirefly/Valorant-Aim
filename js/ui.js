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
    this._bindSummary();
    this._currentMode = 'gridshot';

    // 监听引擎事件
    engine.on('lock', (locked) => this._onLock(locked));
    engine.on('spread', (s) => { this._spread = s; });
    engine.on('modeEnd', (result) => this._onModeEnd(result));

    // 准星渲染循环 + 模式 HUD 刷新
    const render = () => {
      requestAnimationFrame(render);
      this._drawCrosshair();
      this.updateModeHUD();
    };
    requestAnimationFrame(render);

    // 初始显示
    document.getElementById('menu').classList.add('show');
    this._renderHistory();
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
    this._gameOver = false;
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
    this._gameOver = false;
    document.getElementById('pause').classList.remove('show');
    document.getElementById('menu').classList.add('show');
    if (this.engine.mode) { this.engine.mode.stop(); this.engine.mode = null; }
    this.engine.clearTargets();
    this.engine.clearBulletHoles();
    this._renderHistory();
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
      // 模式已自然结束（显示总结面板）时不弹暂停
      if (this._gameOver) return;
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

  /* ============ 成绩总结 ============ */
  _bindSummary() {
    document.getElementById('btn-again').addEventListener('click', () => this._again());
    document.getElementById('btn-summary-menu').addEventListener('click', () => this._summaryToMenu());
  }

  _onModeEnd(result) {
    this._gameOver = true;
    const prevBest = HistoryStore.best(result.mode, 'score');
    const list = HistoryStore.add(result.mode, result);
    const isRecord = !prevBest || result.score > prevBest.score;
    // 退出鼠标锁定
    if (document.pointerLockElement) document.exitPointerLock();
    // 填充总结面板
    this._fillSummary(result, list, isRecord);
    document.getElementById('hud').classList.remove('show');
    document.getElementById('summary').classList.add('show');
    this._lastResult = result;
  }

  _fillSummary(result, list, isRecord) {
    const modeDef = MODES[result.mode];
    document.getElementById('sum-mode').textContent = modeDef.icon + ' ' + modeDef.name;
    document.getElementById('sum-score').textContent = result.score;
    document.getElementById('sum-kills').textContent = result.kills;
    document.getElementById('sum-combo').textContent = result.combo;
    document.getElementById('sum-acc').textContent = result.acc + '%';
    if (result.hs !== undefined) {
      document.getElementById('sum-hs-wrap').style.display = '';
      document.getElementById('sum-hs').textContent = result.hs + '%';
    } else {
      document.getElementById('sum-hs-wrap').style.display = 'none';
    }
    const best = HistoryStore.best(result.mode, 'score');
    document.getElementById('sum-best').textContent = best
      ? `历史最佳 ${best.score} 分（${new Date(best.date).toLocaleDateString()}）`
      : '这是你的第一次训练';
    document.getElementById('sum-record').classList.toggle('show', isRecord);
    this._drawTrend(result.mode);
  }

  _drawTrend(modeId) {
    const cv = document.getElementById('trend-chart');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const list = HistoryStore.get(modeId);
    if (list.length < 2) {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('完成 2 次以上训练后显示进步曲线', W / 2, H / 2);
      return;
    }
    const recent = list.slice(-20);
    const scores = recent.map(r => r.score);
    const max = Math.max(...scores), min = Math.min(...scores);
    const range = (max - min) || 1;
    const pad = 22;
    const n = recent.length;
    const stepX = (W - pad * 2) / (n - 1);
    const y = (v) => H - pad - (v - min) / range * (H - pad * 2);
    // 网格线
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 3; i++) {
      const yy = pad + i * (H - pad * 2) / 3;
      ctx.beginPath(); ctx.moveTo(pad, yy); ctx.lineTo(W - pad, yy); ctx.stroke();
    }
    // 折线
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    recent.forEach((r, i) => {
      const x = pad + i * stepX;
      const yy = y(r.score);
      i === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    });
    ctx.stroke();
    // 数据点
    ctx.fillStyle = '#00ff88';
    recent.forEach((r, i) => {
      ctx.beginPath(); ctx.arc(pad + i * stepX, y(r.score), 3, 0, Math.PI * 2); ctx.fill();
    });
    // 最新值标注
    const last = recent[n - 1];
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`最新 ${last.score}`, W - pad, Math.max(pad, y(last.score) - 8));
  }

  _again() {
    this._gameOver = false;
    document.getElementById('summary').classList.remove('show');
    document.getElementById('hud').classList.add('show');
    this.engine.canvas.requestPointerLock();
    this._pendingStart = true;
  }

  _summaryToMenu() {
    this._gameOver = false;
    document.getElementById('summary').classList.remove('show');
    document.getElementById('menu').classList.add('show');
    if (this.engine.mode) { this.engine.mode.stop(); this.engine.mode = null; }
    this.engine.clearTargets();
    this.engine.clearBulletHoles();
    this._renderHistory();
  }

  /* ============ 历史记录 ============ */
  _renderHistory() {
    const container = document.getElementById('history-list');
    if (!container) return;
    const order = ['gridshot', 'practice', 'tracking', 'reaction', 'recoil'];
    let html = '';
    order.forEach(id => {
      const def = MODES[id];
      const list = HistoryStore.get(id);
      const best = HistoryStore.best(id, 'score');
      const recent = list.slice(-1)[0];
      html += `<div class="hist-row">
        <span class="hist-mode">${def.icon} ${def.name}</span>
        <span class="hist-best">${best ? '最佳 <b>' + best.score + '</b>' : '—'}</span>
        <span class="hist-last">${recent ? '最近 ' + recent.score + '（' + recent.acc + '%）' : '未训练'}</span>
        <span class="hist-count">${list.length} 次</span>
      </div>`;
    });
    container.innerHTML = html;

    // 清空按钮（两次点击确认，避免误触）
    const clearBtn = document.getElementById('hist-clear');
    clearBtn.dataset.armed = '0';
    clearBtn.textContent = '清空记录';
    clearBtn.onclick = () => {
      if (clearBtn.dataset.armed === '1') {
        HistoryStore.clear();
        this._renderHistory();
      } else {
        clearBtn.dataset.armed = '1';
        clearBtn.textContent = '确认清空？';
        setTimeout(() => { clearBtn.dataset.armed = '0'; clearBtn.textContent = '清空记录'; }, 3000);
      }
    };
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
