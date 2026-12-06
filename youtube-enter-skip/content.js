// YouTube: Enterキーで「広告をスキップ」を押す拡張機能 (v1.5.1)
//
// 仕組み:
// - プログラムから作ったクリック（.click() や合成マウスイベント）は、
//   YouTubeの新プレイヤーが「本物の操作ではない」と判定して無視する。
// - そこで、スキップボタンが出現したら自動でキーボードフォーカスを移しておく。
//   フォーカス済みのボタンへの Enter はブラウザ標準のボタン押下になり、
//   本物の操作として処理される（＝あんたがTabで合わせてた操作の自動化）。
// - 検索ボックス・コメント欄など入力中は横取りしないし、フォーカスも奪わない。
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
    for (const selector of SKIP_SELECTORS) {
      const el = document.querySelector(selector);
      if (isVisible(el)) return el.querySelector('button') || el;
    }
    // クラス名が変わった場合の保険: プレイヤー内で「スキップ / Skip」と書かれた要素を探す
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

  // フォーカスを奪ってよい状況か（視聴中＝body/プレイヤー/動画にフォーカスがある時だけ）
  function focusIsNeutral() {
    const ae = document.activeElement;
    if (!ae || ae === document.body || ae === document.documentElement) return true;
    if (ae.tagName === 'VIDEO') return true;
    if (isTypingContext(ae)) return false;
    const player = document.querySelector('#movie_player');
    return !!(player && player.contains(ae));
  }

  function tryFocusSkipButton() {
    const btn = findSkipButton();
    if (!btn) return;
    if (document.activeElement === btn) return;
    if (!focusIsNeutral()) return;
    btn.focus({ preventScroll: true });
    if (document.activeElement === btn) {
      log('スキップボタンにフォーカスしました（Enterでスキップできます）', btn);
    }
  }

  // スキップボタンの出現を監視する（チェックは最大でも100msに1回）
  let scheduled = false;
  function scheduleCheck() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      tryFocusSkipButton();
    }, 100);
  }
  // ボタンは「後から表示だけ切り替わる」こともあるので、属性の変化も見る
  new MutationObserver(scheduleCheck).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style', 'class'],
  });
  scheduleCheck();
  // 取りこぼし対策: 定期チェックも併用する
  setInterval(tryFocusSkipButton, 200);

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Enter' || e.repeat) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;

      const active = document.activeElement;
      if (isTypingContext(e.target) || isTypingContext(active)) return;

      const skipButton = findSkipButton();
      if (!skipButton) return;

      if (active === skipButton) {
        // フォーカス済み: ブラウザ標準のボタン押下（本物のクリック）に任せる
        log('フォーカス済みボタンへのEnterです（標準の押下でスキップされます）');
        return;
      }

      // プレイヤーの外にあるボタン/リンクにフォーカスがあるときは、その動作を優先する
      const player = document.querySelector('#movie_player');
      if (isInteractiveFocus(active) && player && !player.contains(active)) return;

      // まだフォーカスが無い場合は、このEnterでフォーカスだけ移す（次回のEnterで押下される）
      e.preventDefault();
      e.stopPropagation();
      skipButton.focus({ preventScroll: true });
      log('スキップボタンにフォーカスしました。もう一度Enterを押すとスキップします', skipButton);
    },
    true
  );

  log('拡張機能が読み込まれました (v1.5.1)');
})();
