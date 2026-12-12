/* Home screen icon updater.
   iPhones save a web app's icon once, when it's added, and never refresh it. So when the icon
   changes, this shows a short "get the new icon" card inside the installed app, and a step-by-step
   helper in Safari.

   HOW IT KNOWS WHICH ICON A PHONE HAS: site.webmanifest's start_url carries ?icon=<version>.
   An app added to the home screen always launches with the start_url it was added with, so the
   launch URL tells us which icon that phone has. Installs from before this existed have no ?icon.

   TO ROLL OUT A NEW ICON (all three steps, same version string everywhere):
     1. Save the new PNGs under assets/icons/ with the version in the file name.
     2. Change ICON_VERSION and ICON_FILE below.
     3. Change start_url in site.webmanifest to ./index.html?icon=<same version>, and the icon
        file names in it and in every page's apple-touch-icon link. */
(function () {
  'use strict';
  var ICON_VERSION = '2026-12-family';
  var ICON_FILE = 'assets/icons/apple-touch-icon.png?v=2';
  var SITE = 'https://vacation.cooneysparadise.com/';

  var params = new URLSearchParams(location.search);
  var standalone = window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // The installed app's launch URL says which icon it was added with. Remember it, because
  // moving between pages drops the ?icon= part.
  if (standalone && params.has('icon')) set('installedIcon', params.get('icon'));
  var installed = get('installedIcon');
  // In Safari, stamp the address too, in case iOS saves the page address instead of start_url.
  if (!standalone && isIOS && params.get('icon') !== ICON_VERSION && history.replaceState) {
    params.set('icon', ICON_VERSION);
    history.replaceState(null, '', location.pathname + '?' + params.toString() + location.hash);
  }

  var css = '.iu-card{position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;max-width:520px;margin:0 auto;border-radius:22px;padding:16px 16px 14px;background:linear-gradient(180deg,#fff8ea,#ffeccc);color:#1b0d25;border:2px solid #ffd166;box-shadow:0 18px 50px rgba(0,0,0,.45);font:600 15px/1.4 Inter,system-ui,-apple-system,sans-serif}' +
    '.iu-card h3{margin:0 0 8px;font:900 20px/1.15 Georgia,serif;display:flex;gap:10px;align-items:center}' +
    '.iu-card img{width:54px;height:54px;border-radius:13px;flex:0 0 auto;box-shadow:0 4px 12px rgba(0,0,0,.25)}' +
    '.iu-card ol{margin:6px 0 12px;padding-left:22px}.iu-card li{margin:5px 0}.iu-card b{color:#a31e8f}' +
    '.iu-row{display:flex;gap:8px;flex-wrap:wrap}.iu-btn{flex:1 1 auto;min-height:46px;border-radius:999px;border:0;font:900 15px Inter,system-ui,sans-serif;padding:8px 14px;cursor:pointer;background:linear-gradient(135deg,#ffd166,#ff8fab);color:#1b0d25}' +
    '.iu-btn.ghost{background:transparent;border:1px solid rgba(27,13,37,.35)}.iu-link{display:block;margin:4px 0 10px;padding:8px 10px;border-radius:12px;background:#1b0d25;color:#ffd166;font:900 15px ui-monospace,monospace;text-align:center;word-break:break-all}' +
    '.iu-arrow{text-align:center;font-size:30px;line-height:1;margin-top:6px;animation:iuBob 1s ease-in-out infinite}@keyframes iuBob{50%{transform:translateY(6px)}}';

  function card(html) {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var el = document.createElement('div'); el.className = 'iu-card'; el.setAttribute('role', 'dialog'); el.innerHTML = html;
    document.body.appendChild(el);
    return el;
  }

  function showUpdateCard() {
    var el = card(
      '<h3><img src="' + ICON_FILE + '" alt="">New app icon!</h3>' +
      '<div>Your iPhone won’t swap it by itself, so it takes 30 seconds:</div>' +
      '<ol>' +
      '<li>Open <b>Safari</b> and go to:<span class="iu-link">vacation.cooneysparadise.com</span></li>' +
      '<li>Tap <b>Share</b> (the square with the arrow), then <b>Add to Home Screen</b>, then <b>Add</b>.</li>' +
      '<li>Back on the home screen, press and hold the <b>old</b> icon and remove it.</li>' +
      '</ol>' +
      '<div class="iu-row"><button class="iu-btn" type="button" data-iu="copy">Copy the link</button>' +
      '<button class="iu-btn ghost" type="button" data-iu="later">Later</button></div>');
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-iu]'); if (!b) return;
      if (b.getAttribute('data-iu') === 'copy') {
        var done = function () { b.textContent = 'Copied! Now open Safari'; };
        if (navigator.clipboard) navigator.clipboard.writeText(SITE).then(done, done); else done();
      } else { el.remove(); try { sessionStorage.setItem('iuLater', '1'); } catch (e) {} }
    });
  }

  function showSafariHelper() {
    var el = card(
      '<h3><img src="' + ICON_FILE + '" alt="">Add the new icon</h3>' +
      '<ol><li>Tap <b>Share</b> at the bottom of Safari (the square with the arrow).</li>' +
      '<li>Scroll down, tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>' +
      '<li>Then press and hold your <b>old</b> icon and remove it.</li></ol>' +
      '<div class="iu-row"><button class="iu-btn ghost" type="button" data-iu="close">Got it</button></div>' +
      '<div class="iu-arrow" aria-hidden="true">⬇️</div>');
    el.addEventListener('click', function (ev) { if (ev.target.closest('[data-iu]')) { el.remove(); set('iuSafariSeen', ICON_VERSION); } });
  }

  function go() {
    var later = false; try { later = sessionStorage.getItem('iuLater') === '1'; } catch (e) {}
    if (standalone) {
      if (installed !== ICON_VERSION && !later) showUpdateCard();
    } else if (isIOS && get('iuSafariSeen') !== ICON_VERSION && (params.has('install') || document.referrer === '')) {
      // In Safari on an iPhone: walk them through Add to Home Screen once per new icon.
      showSafariHelper();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
