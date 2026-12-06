// YouTube: Enterキーで「広告をスキップ」を押す拡張機能
// - スキップ可能な広告が出ているときだけ Enter を横取りする
// - 検索ボックス・コメント欄など入力中は横取りしない
// - 他のボタンやリンクにフォーカスがあるときは、そのボタンの Enter 動作を優先する
(() => {
  'use strict';

  const SKIP_SELECTORS = [
    '.ytp-skip-ad-button',
    '.ytp-ad-skip-button-modern',
    '.ytp-ad-skip-button',
  ];

  function isVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    const style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function findSkipButton() {
    // まず既知のクラス名で探す
    for (const selector of SKIP_SELECTORS) {
      const el = document.querySelector(selector);
      if (isVisible(el)) return el.querySelector('button') || el;
    }
    // クラス名が変わった場合の保険: プレイヤー内で「スキップ / Skip」と書かれたボタンを探す
    const player = document.querySelector('#movie_player');
    if (player) {
      for (const btn of player.querySelectorAll('button')) {
        if (isVisible(btn) && /スキップ|skip/i.test(btn.textContent || '')) {
          return btn;
        }
      }
    }
    return null;
  }

  function isTypingContext(el) {
    if (!el) return false;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    return false;
  }

  function isInteractiveFocus(el) {
    if (!el || el === document.body || el === document.documentElement) return false;
    const tag = el.tagName;
    if (tag === 'BUTTON' || tag === 'A') return true;
    const role = typeof el.getAttribute === 'function' ? el.getAttribute('role') : null;
    if (role === 'button' || role === 'slider' || role === 'menuitem' || role === 'tab') return true;
    if (el.classList && el.classList.contains('ytp-button')) return true;
    return false;
  }

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Enter' || e.repeat) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;

      const active = document.activeElement;
      if (isTypingContext(e.target) || isTypingContext(active)) return;
      if (isInteractiveFocus(active)) return;

      const skipButton = findSkipButton();
      if (!skipButton) return; // 広告が出ていないときは Enter 本来の動作のまま

      e.preventDefault();
      e.stopPropagation();
      skipButton.click();
    },
    true // キャプチャ段階で拾って、YouTube側のEnter処理より先に判定する
  );
})();
