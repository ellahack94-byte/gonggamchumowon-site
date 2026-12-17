// 12/17 대표님 '메뉴랑 뭐가 너무 많아 조잡하다. 나이 있는 분이 편하게 쓰게. 가까이 가면 그 자리 버튼만, 나머지는 다 가려'
// 화면에 늘 떠 있던 단추(길 찾기·말 걸기·사진·음악·하늘·접속자·돌려 보기·확대·내 자리로·함께하는 분)를 숨기고,
// 오른쪽 위 큰 '메뉴' 하나에 모은다. 원래 단추를 지우지 않고 숨겨 둔 채 메뉴에서 대신 눌러 주므로 기능은 그대로다.
const HIDE = ['#guide', '#talk', '#photo', '.cam', '#famtag', '#sky', '.top .right', '#count', '#music'];
const st = document.createElement('style');
st.textContent = `${HIDE.join(',')}{display:none!important}
#tidy-menu{position:fixed;right:max(12px,env(safe-area-inset-right));top:calc(max(12px,env(safe-area-inset-top)) + 2px);z-index:40;display:flex;align-items:center;gap:8px;
  padding:12px 18px;border-radius:999px;border:1px solid rgba(120,90,50,.18);background:rgba(255,251,243,.94);color:#3b2f22;font:700 17px/1 'Pretendard',system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.18)}
#tidy-menu svg{width:20px;height:20px}
#tidy-sheet{position:fixed;inset:0;z-index:60;background:rgba(20,16,10,.45);display:flex;align-items:flex-end;justify-content:center}
#tidy-sheet[hidden]{display:none}
#tidy-sheet .p{width:min(560px,100%);max-height:86vh;overflow:auto;background:#fffbf3;color:#2e261c;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px rgba(0,0,0,.25)}
#tidy-sheet h2{margin:2px 6px 12px;font:800 20px/1.3 'Pretendard',system-ui,sans-serif;display:flex;justify-content:space-between;align-items:center}
#tidy-sheet h2 small{font-size:14px;font-weight:600;color:#8a6d45}
#tidy-sheet .x{border:0;background:#efe6d6;color:#3b2f22;border-radius:999px;width:44px;height:44px;font-size:20px}
#tidy-sheet .row{display:flex;align-items:center;gap:14px;width:100%;min-height:58px;margin:0 0 8px;padding:0 16px;border:1px solid #eadfcb;border-radius:16px;background:#fff;color:#2e261c;font:700 18px/1.2 'Pretendard',system-ui,sans-serif;text-align:left}
#tidy-sheet .row .i{font-size:24px;width:30px;text-align:center}
#tidy-sheet .cams{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:6px 0 0}
#tidy-sheet .cams button{min-height:56px;border:1px solid #eadfcb;border-radius:14px;background:#fff;color:#2e261c;font:700 14px/1.2 'Pretendard',system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
#tidy-sheet .cams b{font-size:20px}
#tidy-sheet .lab{margin:14px 6px 6px;font:700 14px/1 'Pretendard',system-ui,sans-serif;color:#8a6d45}`;
document.head.appendChild(st);

const $ = (s) => document.querySelector(s);
const btn = document.createElement('button'); btn.id = 'tidy-menu'; btn.setAttribute('aria-label', '메뉴 열기');
btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>메뉴';
document.body.appendChild(btn);
const sh = document.createElement('div'); sh.id = 'tidy-sheet'; sh.hidden = true; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', '메뉴');
document.body.appendChild(sh);
const close = () => { sh.hidden = true; };
sh.addEventListener('click', (e) => { if (e.target === sh) close(); });

const text = (el) => (el ? (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim() : '');
function open() {
  const rows = [];
  const add = (sel, icon, label) => { const el = $(sel); if (el && !el.hidden) rows.push({ el, icon, label: label || text(el).replace(/^[^\p{L}\p{N}]+/u, '') }); };
  add('#famtag', '🕯️');
  add('#guide', '🧭', '길 찾기');
  add('#talk', '💬', '말 걸기');
  add('#photo', '📸', '사진 찍기');
  const mu = $('#music'); if (mu) rows.push({ el: mu, icon: '🎵', label: mu.getAttribute('aria-pressed') === 'true' ? '음악 끄기' : '음악 켜기' });
  add('#sky', '🌅', '하늘 시간 바꾸기');
  const cnt = $('#count'); const who = cnt ? text(cnt) : '';
  sh.innerHTML = `<div class="p"><h2><span>메뉴${who ? ` <small>· ${who}</small>` : ''}</span><button class="x" aria-label="닫기">✕</button></h2><div class="list"></div></div>`;
  const list = sh.querySelector('.list');
  rows.forEach((r) => { const b = document.createElement('button'); b.className = 'row'; b.innerHTML = `<span class="i" aria-hidden="true">${r.icon}</span><span></span>`; b.lastChild.textContent = r.label;
    b.onclick = () => { close(); setTimeout(() => r.el.click(), 30); }; list.appendChild(b); });
  const cams = [...document.querySelectorAll('.cam button')];
  if (cams.length) {
    const lab = document.createElement('div'); lab.className = 'lab'; lab.textContent = '화면 보기'; list.appendChild(lab);
    const g = document.createElement('div'); g.className = 'cams'; list.appendChild(g);
    const ICON = { 'cam-l': '⟲', 'cam-r': '⟳', 'cam-in': '＋', 'cam-out': '－', 'cam-me': '📍' };
    const NAME = { 'cam-l': '왼쪽', 'cam-r': '오른쪽', 'cam-in': '가까이', 'cam-out': '멀리', 'cam-me': '내 자리' };
    cams.forEach((c) => { const b = document.createElement('button'); b.innerHTML = `<b aria-hidden="true">${ICON[c.id] || '•'}</b><span></span>`; b.lastChild.textContent = NAME[c.id] || text(c);
      b.setAttribute('aria-label', text(c)); b.onclick = () => { close(); setTimeout(() => c.click(), 30); }; g.appendChild(b); });
  }
  sh.querySelector('.x').onclick = close;
  sh.hidden = false;
}
btn.addEventListener('click', open);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sh.hidden) close(); });

// 12/17 렉 실측용: 주소 끝에 ?fps=1 을 붙이면 왼쪽 아래에 '초당 장면 수'와 '가장 길게 멈춘 시간'을 띄운다(대표님 휴대폰에서 직접 재기)
if (/[?&]fps=1/.test(location.search)) {
  const b = document.createElement('div');
  b.style.cssText = 'position:fixed;left:10px;bottom:calc(90px + env(safe-area-inset-bottom));z-index:80;padding:8px 12px;border-radius:12px;background:rgba(0,0,0,.72);color:#fff;font:700 16px/1.35 system-ui,sans-serif;pointer-events:none;white-space:pre';
  document.body.appendChild(b);
  let n = 0, worst = 0, last = performance.now(), t0 = last;
  const tick = (now) => { const d = now - last; last = now; n++; if (d > worst) worst = d;
    if (now - t0 >= 1000) { const fps = Math.round(n * 1000 / (now - t0)); b.textContent = `초당 ${fps}장\n가장 긴 멈춤 ${Math.round(worst)}ms\n화질 ${devicePixelRatio.toFixed(1)}`; b.style.background = fps >= 40 ? 'rgba(20,110,50,.8)' : fps >= 25 ? 'rgba(160,110,0,.85)' : 'rgba(170,30,30,.85)'; n = 0; worst = 0; t0 = now; }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
