/* 공감 추모원 홈페이지 공통 머리말·메뉴·바닥글. 페이지는 <div id="site-top"></div> 와 <div id="site-foot"></div> 만 둔다. */
(function () {
  const MENU = [
    ['/funeral/', '장례 안내'],
    ['/bugo/', '부고장 보내기'],
    ['/create/', '추모관 만들기'],
    ['/search/', '추모관 찾기'],
    ['/hall/', '온라인 분향소'],
    ['/plaza/', '추모 광장'],
    ['/pet/', '반려동물'],
    ['/support/', '고객센터'],
  ];
  /* 글씨 크게: 어르신을 위해 화면 전체를 키운다. 이 브라우저에만 기억한다. */
  let big = false;
  try { big = localStorage.getItem('gg_big') === '1'; } catch (e) {}
  document.documentElement.classList.toggle('big', big);
  const here = location.pathname.replace(/index\.html$/, '');
  const on = (href) => (here === href || (href !== '/' && here.startsWith(href)) ? ' aria-current="page"' : '');
  const links = MENU.map(([h, t]) => `<a href="${h}"${on(h)}>${t}</a>`).join('');
  const top = document.getElementById('site-top');
  if (top) {
    /* 12/26 대표님: 선착순 500명 6개월 VIP 무료(가입하고 로그인하면 바로)
       12/29 대표님: 경황없는 유가족이 처음 보는 첫 화면에는 판촉 띠를 띄우지 않고, 가입·요금·내 정보 화면에서만 보여 준다 */
    const promoHere = /^\/(login|charge|my)\//.test(here);
    top.outerHTML = `${promoHere ? '' : '<!--'}<a class="promo500" href="/login/?next=%2Fcreate%2F" style="display:block;text-align:center;padding:9px 16px;background:linear-gradient(90deg,#fff0f4,#fff7e6,#eef6ff);color:#3a2a1c;font-size:14.5px;font-weight:600;text-decoration:none;border-bottom:1px solid #f1e2cf;line-height:1.5">🎁 선착순 500명 · 가입만 하면 <b style="color:#c2456b">VIP 6개월 무료</b> — 모든 꾸미기·반려 꾸미기·저장 공간 2배까지 전부 <span style="text-decoration:underline;white-space:nowrap">지금 받기</span></a>${promoHere ? '' : '-->'}
    <div class="util"><div class="wrap">
      <span class="util-say">조문과 부고장은 언제나 무료입니다</span>
      <button class="bigtext" type="button" aria-pressed="${big}">글씨 크게</button>
      <a href="/partner/">제휴 문의</a>
      <a href="https://pf.kakao.com/_kWpvX/chat" target="_blank" rel="noopener">카카오톡 상담</a>
    </div></div>
    <header class="top"><div class="wrap">
      <a class="brand" href="/"><img src="/icon.png" alt="">공감 추모원</a>
      <nav class="mainnav" aria-label="주요 메뉴">${links}</nav>
      <a class="acct" id="acct" href="/login/">로그인</a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="drawer"><span></span><span></span><span></span><b>메뉴</b></button>
    </div>
    <div class="drawer" id="drawer" hidden><nav class="wrap" aria-label="전체 메뉴">${links}<a href="/guide/"${on('/guide/')}>이용안내 · 요금</a><a href="/about/"${on('/about/')}>회사소개</a><a class="dr-acct" id="acct2" href="/login/">로그인 · 회원가입</a></nav></div>
    </header>`;
    const btn = document.querySelector('.menu-btn'), dr = document.getElementById('drawer');
    const setDr = (open) => { dr.hidden = !open; btn.setAttribute('aria-expanded', String(open)); btn.querySelector('b').textContent = open ? '닫기' : '메뉴'; };
    btn.addEventListener('click', () => setDr(dr.hidden));
    const bt = document.querySelector('.bigtext');
    bt.addEventListener('click', () => {
      big = !big; document.documentElement.classList.toggle('big', big); bt.setAttribute('aria-pressed', String(big));
      try { localStorage.setItem('gg_big', big ? '1' : '0'); } catch (e) {}
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dr.hidden) { setDr(false); btn.focus(); } });
  }
  const foot = document.getElementById('site-foot');
  if (foot) {
    foot.outerHTML = `<footer class="foot"><div class="wrap">
      <div class="foot-cols">
        <div><a class="brand" href="/"><img src="/icon.png" alt="">공감 추모원</a><p class="foot-say">그리운 분을 언제든 찾아뵙는 곳</p></div>
        <nav aria-label="바닥 메뉴"><b>찾아뵙기</b><a href="/search/">추모관 찾기</a><a href="/hall/">온라인 분향소</a><a href="/pet/">무지개 정원</a><a href="/funeral/">장례 안내</a><a href="/jangsa/">장례식장·화장시설 찾기</a></nav>
        <nav aria-label="바닥 메뉴"><b>모시기</b><a href="/create/">추모관 만들기</a><a href="/bugo/">부고장 보내기</a><a href="/create/?target=pet">반려동물 추모관</a><a href="/my/">내 추모관</a></nav>
        <nav aria-label="바닥 메뉴"><b>도움</b><a href="/guide/">이용안내</a><a href="/charge/">요금·환불 안내</a><a href="/support/">고객센터</a><a href="/partner/">제휴 안내</a><a href="/about/">회사소개</a></nav>
      </div>
      <dl class="biz">
        <dt>상호</dt><dd>라 도그(Ra Dog)</dd><dt>대표자</dt><dd>최사무엘</dd>
        <dt>사업자등록번호</dt><dd>794-50-00416</dd><dt>통신판매업 신고</dt><dd>제2020-서울강서-3690호</dd>
        <dt>주소</dt><dd>서울특별시 강서구 화곡로53나길 25 (화곡동)</dd><dt>전화</dt><dd>010-6387-2283</dd>
        <dt>이메일</dt><dd>ellahack94@gmail.com</dd><dt>카카오톡</dt><dd><a href="https://pf.kakao.com/_kWpvX" target="_blank" rel="noopener">공감 추모원 채널</a></dd>
      </dl>
      <div class="links"><a href="/privacy.html"><b>개인정보처리방침</b></a><a href="/terms.html">이용약관</a><a href="/delete.html">계정 삭제 안내</a><a href="https://www.ftc.go.kr/bizCommPop.do?wrkr_no=7945000416" target="_blank" rel="noopener">사업자정보 확인</a></div>
      <p>© 2026 라 도그. 공감 추모원.</p>
    </div></footer>`;
  }
  /* 로그인 상태에 따라 오른쪽 위 버튼을 바꾼다 */
  if (window.GG) GG.user().then((u) => {
    const m = GG.isMember(u);
    const a = document.getElementById('acct'), b = document.getElementById('acct2');
    if (a) { a.textContent = m ? '내 추모관' : '로그인'; a.href = m ? '/my/' : '/login/'; }
    if (b) { b.textContent = m ? '내 추모관' : '로그인 · 회원가입'; b.href = m ? '/my/' : '/login/'; }
  });
})();
/* 페이지 공통 도우미 */
window.esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
window.ymd = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? `${+m[1]}. ${+m[2]}. ${+m[3]}.` : ''; };
window.toast = (msg) => {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3200);
};
/* 공개 추모관 목록: 분야별로 골라 보고, 처음에는 12분만 보여 준 뒤 더 보기로 이어 본다 */
window.FIG_GROUPS = [['all', '전체'], ['indep', '독립운동가'], ['art', '문화·예술'], ['sport', '체육'], ['faith', '종교'], ['scholar', '학술·기업'], ['other', '사회·기타']];
window.figGroup = (f) => {
  const r = (f.role || '') + ' ' + (f.honor || '');
  if (/독립|임시정부|광복|의병|민족대표|열사|지사|장군|계몽/.test(r) || /의사$/.test(f.honor || '')) return 'indep';
  if (/추기경|신부|주교|목사|스님|승려|선승|비구니/.test(r)) return 'faith';
  if (/배우/.test(r)) return 'art';
  if (/선수|체육|야구|축구|마라톤|배구|권투|레슬|하키|당구|바둑|태권|무술|유도|체육인|축구인|농구|합기도|레슬러|무술/.test(r)) return 'sport';
  if (/배우|가수|작가|시인|소설|화가|음악|피아니스트|작곡|방송|디자이너|건축|사진|만화|드로잉|국악|판소리|명창|무용|영화|희극|코미디|아동문학|수필|평론|성악|지휘|바이올린|서예|조각|미술|아티스트|예술|수집가|문학/.test(r)) return 'art';
  if (/학자|박사|교수|공학|과학|창업|회장|기업|천문|역사|언어|국어|고고|민속|미학|신학|의사|육종|농학|점자|교육/.test(r)) return 'scholar';
  return 'other';
};
window.figBrowser = (box, figs, card, opts) => {
  const o = Object.assign({ first: 12, step: 24 }, opts || {});
  let group = 'all', shown = o.first;
  const bar = document.createElement('div');
  bar.className = 'figbar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '분야 고르기');
  const counts = {}; figs.forEach((f) => { const g = figGroup(f); counts[g] = (counts[g] || 0) + 1; });
  bar.innerHTML = FIG_GROUPS.filter(([k]) => k === 'all' || counts[k]).map(([k, t]) => `<button type="button" data-g="${k}" aria-pressed="${k === 'all'}">${t}<small>${k === 'all' ? figs.length : counts[k]}</small></button>`).join('');
  const more = document.createElement('button');
  more.type = 'button'; more.className = 'btn line figmore';
  box.before(bar); box.after(more);
  const paint = () => {
    const list = figs.filter((f) => group === 'all' || figGroup(f) === group);
    box.innerHTML = list.slice(0, shown).map(card).join('');
    const left = list.length - shown;
    more.hidden = left <= 0;
    more.textContent = `${Math.min(left, o.step)}분 더 보기 · 남은 ${left}분`;
  };
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-g]'); if (!b) return;
    group = b.dataset.g; shown = o.first;
    bar.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    paint();
  });
  more.addEventListener('click', () => { shown += o.step; paint(); });
  paint();
};

// 부고장·추모관 아래 '무료로 만들기'로 들어온 방문을 한 번만 센다(숫자만, 개인 정보 없음)
(() => {
  try {
    const qs = new URLSearchParams(location.search);
    let f = qs.get('from');
    // 네이버 검색광고는 소재 주소를 고치지 않아도 n_media·n_query(자동 추적 URL 파라미터)나 광고 이동 주소(adcr)로 알아본다
    if (!f && (qs.get('n_media') || qs.get('n_query') || qs.get('n_ad') || /adcr\.naver\.com|ad\.search\.naver\.com/.test(document.referrer || ''))) f = 'nad';
    // 12/23 구글 광고(gad)·메타 광고(meta)·뉴스와이어·인스타도 센다. 구글 광고는 주소에 gclid가 붙어 오면 알아본다.
    if (!f && qs.get('gclid')) f = 'gad';
    if (!f && qs.get('fbclid')) f = /instagram/i.test(document.referrer || '') ? 'ig' : 'meta';
    if (!['bugo', 'memo', 'qr', 'blog', 'nad', 'gad', 'gad2', 'meta', 'newswire', 'ig', 'youtube'].includes(f)) return;
    // 1/1 처음 들어온 경로를 30일 동안 기억해 두고, 웹에서 부고장을 새로 만들 때 함께 보낸다(경로 이름만, 개인 정보 없음)
    try { const o = JSON.parse(localStorage.getItem('gg-src') || 'null'); if (!o || !(Date.now() - o.t < 30 * 86400e3)) localStorage.setItem('gg-src', JSON.stringify({ f, t: Date.now() })); } catch (e) {}
    if (sessionStorage.getItem('ref-' + f)) return;
    sessionStorage.setItem('ref-' + f, '1');
    fetch('https://asia-northeast3-gonggam-chumowon.cloudfunctions.net/web?ref=' + f, { mode: 'no-cors', keepalive: true }).catch(() => {});
  } catch (e) {}
})();

// 12/13 별꾹 참고 안내 창 두 가지(웹으로 들어온 분께만)
// 1) 공지: /notice.json 에 {id,title,body,link,label,until} 를 두면 id마다 한 번만 보인다. 파일이 없으면 아무것도 안 뜬다.
// 2) 앱 안내: 휴대폰으로 20초 넘게 둘러본 분께 3일에 한 번. 만들기·로그인·결제 중에는 띄우지 않는다.
(() => {
  const P = location.pathname;
  if (/^\/(login|create|charge|admin|p\/)/.test(P)) return; // 제휴 업체 전용관(/p/)에서는 공지·앱 안내 창을 띄우지 않는다
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = document.createElement('style');
  css.textContent = '.gg-pop{position:fixed;left:0;right:0;bottom:0;z-index:9999;display:flex;justify-content:center;padding:0 max(12px,env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));pointer-events:none}'
    + '.gg-pop>div{pointer-events:auto;width:100%;max-width:440px;background:#fff;color:#1d2125;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.25);padding:18px 18px 14px;font-size:16px;line-height:1.5}'
    + '.gg-pop h3{margin:0 0 6px;font-size:18px}.gg-pop p{margin:0 0 12px;color:#565c63}.gg-pop .r{display:flex;gap:8px;flex-wrap:wrap}'
    + '.gg-pop a,.gg-pop button{flex:1;min-height:46px;border-radius:10px;border:1px solid #d5d2cb;background:#fff;color:#1d2125;font:inherit;font-weight:700;display:flex;align-items:center;justify-content:center;text-decoration:none;cursor:pointer}'
    + '.gg-pop a.k{background:#1d2125;color:#fff;border-color:#1d2125}.gg-pop .x{flex:0 0 100%;min-height:40px;border:0;color:#6b7178;font-weight:400}';
  document.head.appendChild(css);
  let open = false;
  const show = (html, onClose) => {
    if (open) return false; open = true;
    const d = document.createElement('div'); d.className = 'gg-pop'; d.innerHTML = '<div role="dialog" aria-live="polite">' + html + '<div class="r"><button class="x" type="button">닫기</button></div></div>';
    document.body.appendChild(d);
    d.querySelector('.x').addEventListener('click', () => { d.remove(); open = false; onClose && onClose(); });
    return true;
  };
  // 12/18 대표님: 반려동물 공지는 반려동물 페이지에서만. 다른 페이지에서는 그 창이 앱 받기 안내를 막고 있었다.
  if (/^\/(pet|rainbow)(\/|$)/.test(P)) fetch('/notice.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((n) => {
    if (!n || !n.id || get('gg_notice') === String(n.id)) return;
    if (n.until && new Date(n.until) < new Date()) return;
    show('<h3>' + esc(n.title) + '</h3><p>' + esc(n.body) + '</p>' + (n.link ? '<div class="r"><a class="k" href="' + esc(n.link) + '">' + esc(n.label || '보러 가기') + '</a></div>' : ''), () => set('gg_notice', String(n.id)));
  }).catch(() => {});
  const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  if (!mobile || /; wv\)|chumowon/i.test(navigator.userAgent)) return;
  if (Date.now() - Number(get('gg_appask') || 0) < 3 * 864e5) return;
  // 12/15 대표님: 이미 로그인한 분에게는 '앱 받기' 안내를 띄우지 않는다(이 브라우저의 로그인 기록만 읽는다)
  let member = false;
  try { const rq = indexedDB.open('firebaseLocalStorageDb'); rq.onupgradeneeded = (e) => { try { e.target.transaction.abort(); } catch (x) {} };
    rq.onsuccess = () => { try { const db = rq.result; if (!db.objectStoreNames.contains('firebaseLocalStorage')) { db.close(); return; } const q = db.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').getAll();
      q.onsuccess = () => { member = (q.result || []).some((r) => String(r.fbase_key || '').startsWith('firebase:authUser:') && r.value && !r.value.isAnonymous); db.close(); }; } catch (x) {} }; } catch (e) {}
  setTimeout(() => {
    if (member) return;
    const ios = /iPhone|iPad/i.test(navigator.userAgent);
    const url = ios ? 'https://apps.apple.com/kr/app/id6843130282' : 'https://play.google.com/store/apps/details?id=com.chumowon.app';
    if (show('<h3>공감 추모원 앱으로 더 편하게</h3><p>기일·명절 알림, 3D 추모관, 가족 소식을 휴대폰에서 바로 받아 보세요. 앱도 무료예요.</p><div class="r"><a class="k" href="' + url + '" target="_blank" rel="noopener">앱 받기</a></div>')) set('gg_appask', String(Date.now()));
  }, 20000);
})();
