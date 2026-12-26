/* ============================================================
 * 入口 —— 创建引擎与 UI
 * ============================================================ */
window.addEventListener('DOMContentLoaded', () => {
  const engine = new AimTrainer(document.getElementById('game'));
  window.trainer = engine;   // 避免与 <canvas id="game"> 的 window.game 命名属性冲突
  engine.start();
  window.ui = new UI(engine);
});
