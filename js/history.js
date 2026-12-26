/* ============================================================
 * 成绩历史 —— localStorage 持久化训练记录（参考 OpenAimTrainer 的 data_manager）
 * ============================================================ */

const HistoryStore = {
  KEY: 'valorant-aim-history',
  MAX: 50, // 每种模式最多保留 50 条记录

  _load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  },

  _save(data) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('历史记录保存失败（存储可能已满）', e);
    }
  },

  /* 追加一条成绩，返回该模式的最新完整历史 */
  add(modeId, result) {
    const data = this._load();
    const list = data[modeId] || (data[modeId] = []);
    list.push(Object.assign({ date: Date.now() }, result));
    if (list.length > this.MAX) list.splice(0, list.length - this.MAX);
    this._save(data);
    return list;
  },

  /* 读取某模式历史（升序，最早的在前） */
  get(modeId) {
    return this._load()[modeId] || [];
  },

  /* 读取全部历史 */
  getAll() {
    return this._load();
  },

  /* 某模式的历史最佳（按 key 取最大值） */
  best(modeId, key) {
    const list = this.get(modeId);
    if (!list.length) return null;
    return list.reduce((a, b) => (b[key] > a[key] ? b : a), list[0]);
  },

  /* 清除全部历史 */
  clear() {
    try { localStorage.removeItem(this.KEY); } catch (e) {}
  }
};
