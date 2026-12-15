// 12/14 대표님: 홈페이지에서 로그인하지 않았거나 앱이 없으면, 만들기·올리기·주문 같은 행동을 할 때 로그인과 앱 받기를 안내한다.
// 앱 안(app=1)에서는 앱이 따로 안내하므로 띄우지 않는다. 같은 안내는 한 행동에 하루 한 번만(닫으면 그날은 조용히).
(function () {
  if (window.CMNudge) return;
  const APP = /[?&]app=1/.test(location.search) || /ChumowonApp/i.test(navigator.userAgent);
  const PLAY = 'https://play.google.com/store/apps/details?id=com.chumowon.app';
  const IOS = 'https://apps.apple.com/kr/app/id6843130282';
  const ua = navigator.userAgent;
  const store = /iPhone|iPad|iPod/i.test(ua) ? IOS : /Android/i.test(ua) ? PLAY : null;
  const MSG = {
    make: ['추모관을 만들려면 로그인이 필요해요', '로그인하면 만든 추모관이 계정에 안전하게 남고, 앱에서도 그대로 이어져요.'],
    upload: ['사진을 올리려면 로그인이 필요해요', '올린 사진은 계정에 남아요. 앱에서는 사진첩에서 바로 고를 수 있어요.'],
    write: ['마음을 남기려면 로그인이 필요해요', '로그인하면 내가 남긴 글과 편지를 언제든 다시 볼 수 있어요.'],
    pet: ['우리 아이와 함께하려면 로그인이 필요해요', '로그인하면 우리 아이 추모관이 동산에 자리를 잡고, 3D로도 만날 수 있어요.'],
    enshrine: ['가족을 모시려면 로그인이 필요해요', '로그인하면 만든 추모관을 기억의 동산에 그대로 모실 수 있어요.'],
    order: ['주문하려면 로그인이 필요해요', '결제와 포인트는 앱에서 가장 편하게 할 수 있어요.'],
    visit: ['공감 추모원 앱으로 더 편하게', '앱에서는 알림으로 기일을 챙기고, 사진첩에서 바로 사진을 올리고, 3D 공간을 더 부드럽게 둘러볼 수 있어요.'],
  };
  const css = document.createElement('style');
  css.textContent = '.cmn-bg{position:fixed;inset:0;background:rgba(10,8,14,.55);display:flex;align-items:flex-end;justify-content:center;z-index:99;padding:16px;padding-bottom:max(16px,env(safe-area-inset-bottom))}.cmn{width:100%;max-width:420px;background:#1d1a24;color:#f4ecdf;border:1px solid rgba(255,255,255,.14);border-radius:20px;padding:20px 18px 16px;font-family:"IBM Plex Sans KR","Apple SD Gothic Neo",sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.5)}.cmn h3{margin:0 0 6px;font-size:18px}.cmn p{margin:0 0 14px;font-size:14.5px;line-height:1.6;opacity:.85}.cmn .b{display:flex;flex-direction:column;gap:8px}.cmn a,.cmn button{display:flex;align-items:center;justify-content:center;min-height:48px;border-radius:14px;font:600 15.5px inherit;font-family:inherit;text-decoration:none;cursor:pointer;border:1px solid rgba(255,255,255,.16);background:transparent;color:inherit}.cmn .main{background:#d9b779;color:#17131c;border:0}.cmn .later{min-height:40px;border:0;opacity:.7;font-weight:500}';
  document.head.appendChild(css);
  const day = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const seen = (k) => { try { return localStorage.getItem('cmn_' + k) === day(); } catch (e) { return false; } };
  const mark = (k) => { try { localStorage.setItem('cmn_' + k, day()); } catch (e) {} };
  function show(kind, force) {
    if (APP) return false; if (!force && seen(kind)) return false;
    const [t, d] = MSG[kind] || MSG.visit; const next = encodeURIComponent(location.pathname + location.search);
    const bg = document.createElement('div'); bg.className = 'cmn-bg'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = `<div class="cmn"><h3>${t}</h3><p>${d}</p><div class="b">${kind === 'visit' ? '' : `<a class="main" href="/login/?next=${next}">로그인 · 회원가입</a>`}${store ? `<a ${kind === 'visit' ? 'class="main"' : ''} href="${store}" target="_blank" rel="noopener">📱 공감 추모원 앱 받기</a>` : `<a href="${PLAY}" target="_blank" rel="noopener">📱 안드로이드 앱 받기</a><a href="${IOS}" target="_blank" rel="noopener">📱 아이폰 앱 받기</a>`}<button class="later" type="button">나중에 할게요</button></div></div>`;
    const close = () => { mark(kind); bg.remove(); };
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('.later')) close(); });
    document.body.appendChild(bg); return true;
  }
  // 로그인 여부를 확인하고(GG가 있으면), 안 되어 있으면 안내를 띄운 뒤 false
  async function need(kind) {
    if (APP) return true;
    try { if (window.GG && window.GG.user) { const u = await window.GG.user(); if (u && !u.isAnonymous) return true; } } catch (e) {}
    show(kind, true); return false;
  }
  window.CMNudge = { show, need, APP };
  // 둘러보는 사람에게는 3분 뒤 한 번 앱을 알려 준다(하루 한 번)
  // 12/15 대표님: 이미 로그인한 분(가입·추모관을 만든 분)에게는 '앱 받기' 안내를 띄우지 않는다 — 이 브라우저에 남은 로그인 기록만 읽는다
  let member = false;
  try { const rq = indexedDB.open('firebaseLocalStorageDb'); rq.onupgradeneeded = (e) => { try { e.target.transaction.abort(); } catch (x) {} };
    rq.onsuccess = () => { try { const db = rq.result; if (!db.objectStoreNames.contains('firebaseLocalStorage')) { db.close(); return; } const q = db.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').getAll();
      q.onsuccess = () => { member = (q.result || []).some((r) => String(r.fbase_key || '').startsWith('firebase:authUser:') && r.value && !r.value.isAnonymous); db.close(); }; } catch (x) {} }; } catch (e) {}
  if (!APP) setTimeout(() => { if (!member && !document.querySelector('.cmn-bg') && !document.querySelector('.sheet:not([hidden])')) show('visit'); }, 180000);
})();
