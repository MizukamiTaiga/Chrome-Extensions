// YouTube: Enterキーで「広告をスキップ」を押す拡張機能 (v1.2)
// - スキップ可能な広告が出ているときだけ Enter を横取りする
// - 検索ボックス・コメント欄など入力中は横取りしない
// - プレイヤー外のボタン/リンクにフォーカスがあるときは、その Enter 動作を優先する
//   （プレイヤー内のボタンにフォーカスがあっても、広告中はスキップを優先する）
// - 動作ログは DevTools コンソールに [EnterSkip] として出す（原因切り分け用）
(() => {
  'use strict';

  const SKIP_SELECTORS = [
    '.ytp-skip-ad-button',
    '.ytp-ad-skip-button-modern',
    '.ytp-ad-skip-button',
    '.ytp-skip-ad-button-container button',
    '[id^="skip-button"]',
  ];

  const log = (...args) => console.log('[EnterSkip]', ...args);

  function isVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    const style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function findSkipButton() {
    // まず既知のセレクタで探す
    for (const selector of SKIP_SELECTORS) {
      const el = document.querySelector(selector);
      if (isVisible(el)) return el.querySelector('button') || el;
    }
    // クラス名が変わった場合の保険: プレイヤー内で「スキップ / Skip」と書かれたボタンを探す
    const player = document.querySelector('#movie_player');
    if (player) {
      for (const btn of player.querySelectorAll('button, [role="button"]')) {
        if (isVisible(btn) && /スキップ|skip/i.test(btn.textContent || '')) {
          return btn;
        }
      }
    }
    return null;
  }


  // .click() だけでは新プレイヤーが反応しないため、マウスで押す一連のイベントを再現する
  function realisticClick(el) {
    const rect = el.getBoundingClientRect();
    const base = {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
      button: 0,
    };
    el.dispatchEvent(new PointerEvent('pointerdown', { ...base, buttons: 1 }));
    el.dispatchEvent(new MouseEvent('mousedown', { ...base, buttons: 1 }));
    el.dispatchEvent(new PointerEvent('pointerup', { ...base, buttons: 0 }));
    el.dispatchEvent(new MouseEvent('mouseup', { ...base, buttons: 0 }));
    el.dispatchEvent(new MouseEvent('click', { ...base, buttons: 0 }));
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
      if (isTypingContext(e.target) || isTypingContext(active)) {
        log('入力中のため Enter は横取りしません');
        return;
      }

      const skipButton = findSkipButton();
      if (!skipButton) {
        log('スキップボタンが見つかりません（広告が出ていないか、まだ押せない状態）');
        return;
      }

      // プレイヤーの外にあるボタン/リンクにフォーカスがあるときだけ、その動作を優先する
      const player = document.querySelector('#movie_player');
      if (isInteractiveFocus(active) && player && !player.contains(active)) {
        log('プレイヤー外のボタンにフォーカスがあるため、そちらの Enter 動作を優先します');
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      log('スキップボタンをクリックしました', skipButton);
      realisticClick(skipButton);
    },
    true // キャプチャ段階で拾って、YouTube側のEnter処理より先に判定する
  );

  log('拡張機能が読み込まれました (v1.2)');
})();
