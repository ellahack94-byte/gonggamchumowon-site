/* 12/17 새 길 찾기 안내도 (시험: 주소에 ?map=new 일 때만)
   - 실제 동산을 하늘에서 내려다본 사진을 그 자리에서 찍어 지도로 쓴다(모양이 실제와 똑같다)
   - 장소는 큰 표지(아이콘+이름), 나는 방향이 보이는 화살표, 장소 목록에는 거리·걸리는 시간
   - 장소를 누르면 '걸어가기'와 '바로 가기' 두 가지. 글씨·단추를 크게(어르신도 쉽게) */
export function makeGuideMap(o) {
  const { THREE, renderer, scene, title, extent = 95, center = [0, 0], places, me, walk, jump, accent = '#c98a5a', dark = false, exposure = 1.25, note } = o;
  let shot = null, shotAt = 0, sel = null, timer = 0;
  const css = `
  #gm{position:fixed;inset:0;z-index:60;background:${dark ? '#1d1f1c' : '#f7f3ec'};color:${dark ? '#f4ecdc' : '#2f2a26'};display:flex;flex-direction:column;font-family:"IBM Plex Sans KR",system-ui,sans-serif;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}
  #gm[hidden]{display:none}
  #gm .gm-top{display:flex;align-items:center;gap:10px;padding:12px 14px 8px}
  #gm .gm-top h2{flex:1;margin:0;font-size:20px;font-weight:700;letter-spacing:-.01em}
  #gm .gm-x{min-width:52px;min-height:52px;border:0;border-radius:16px;background:${dark ? '#33362f' : '#e9e1d4'};color:inherit;font-size:24px;font-weight:700}
  #gm .gm-body{flex:1;overflow:auto;padding:0 14px 18px;-webkit-overflow-scrolling:touch}
  #gm .gm-map{position:relative;width:100%;max-width:560px;margin:0 auto;aspect-ratio:1;border-radius:20px;overflow:hidden;background:${dark ? '#2a2d27' : '#dfe8d2'};box-shadow:0 2px 0 rgba(0,0,0,.06)}
  #gm .gm-in{position:absolute;inset:0;transform-origin:0 0;transition:transform .35s ease}
  #gm .gm-zoom{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;gap:8px;z-index:3}
  #gm .gm-zoom button{width:52px;height:52px;border:0;border-radius:14px;background:rgba(255,255,255,.95);color:#2f2a26;font-size:26px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,.3)}
  #gm .gm-pin.nolab b{display:none}
  #gm .gm-pin.r b{left:auto;right:4px;transform:none}
  #gm .gm-pin.l b{left:4px;transform:none}
  #gm .gm-map img{position:absolute;inset:0;width:100%;height:100%;display:block}
  #gm .gm-pin{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;border:0;background:none;padding:0;width:56px;height:56px;color:#2f2a26;cursor:pointer;overflow:visible}
  #gm .gm-pin i{font-style:normal;width:40px;height:40px;border-radius:50%;background:#fff;border:3px solid ${accent};display:grid;place-items:center;font-size:21px;box-shadow:0 2px 6px rgba(0,0,0,.3)}
  #gm .gm-pin b{position:absolute;top:50px;left:50%;transform:translateX(-50%);font-size:13px;line-height:1.2;background:rgba(255,255,255,.94);padding:3px 8px;border-radius:10px;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.25)}
  #gm .gm-pin.on i{background:${accent};color:#fff;transform:scale(1.15)}
  #gm .gm-me{position:absolute;width:0;height:0;pointer-events:none}
  #gm .gm-me span{position:absolute;left:-13px;top:-13px;width:26px;height:26px;border-radius:50%;background:#e2557a;border:3px solid #fff;box-shadow:0 0 0 6px rgba(226,85,122,.28)}
  #gm .gm-me em{position:absolute;left:-9px;top:-34px;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:16px solid #e2557a;transform-origin:9px 34px}
  #gm .gm-me strong{position:absolute;left:18px;top:-30px;font-size:13px;background:#e2557a;color:#fff;padding:2px 8px;border-radius:9px;white-space:nowrap}
  #gm .gm-note{max-width:560px;margin:10px auto 0;font-size:15px;line-height:1.5;opacity:.85;text-align:center}
  #gm .gm-list{max-width:560px;margin:14px auto 0;display:flex;flex-direction:column;gap:10px}
  #gm .gm-row{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:${dark ? '#2a2d27' : '#fff'};border:2px solid transparent}
  #gm .gm-row.on{border-color:${accent}}
  #gm .gm-row .ic{font-size:28px;width:40px;text-align:center}
  #gm .gm-row .tx{flex:1;min-width:0}
  #gm .gm-row .tx b{display:block;font-size:17px}
  #gm .gm-row .tx small{display:block;font-size:14px;opacity:.75;margin-top:2px}
  #gm .gm-row .bt{display:flex;flex-direction:column;gap:6px}
  #gm .gm-row button{min-height:44px;min-width:92px;border:0;border-radius:14px;font-size:15px;font-weight:700;font-family:inherit}
  #gm .gm-go{background:${accent};color:#fff}
  #gm .gm-jump{background:${dark ? '#3a3d35' : '#efe8dc'};color:inherit}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'gm'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', title);
  root.innerHTML = `<div class="gm-top"><h2>🧭 ${title}</h2><button class="gm-x" aria-label="닫기">✕</button></div><div class="gm-body"><div class="gm-map"><div class="gm-in"><img alt="${title} 안내도"><div class="gm-me" hidden><em></em><span></span><strong>지금 여기</strong></div></div><div class="gm-zoom"><button data-z="in" aria-label="크게 보기">＋</button><button data-z="out" aria-label="전체 보기">－</button></div></div><p class="gm-note"></p><div class="gm-list"></div></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s), img = $('img'), mapEl = $('.gm-in'), meEl = $('.gm-me'); let Z = 1, ZC = [50, 50];
  const E = extent, [CX, CZ] = center, toP = (x, z) => [((x - CX) / (2 * E) + 0.5) * 100, ((z - CZ) / (2 * E) + 0.5) * 100];

  // 하늘에서 내려다본 사진: 화면 왼쪽 아래 정사각형에 한 번 그리고 바로 옮겨 담는다(다음 장면에 원래대로 돌아감)
  function snap() {
    const cv = renderer.domElement, pr = renderer.getPixelRatio(), cw = cv.width / pr, ch = cv.height / pr, s = Math.floor(Math.min(cw, ch)), sp = Math.floor(s * pr);
    const cam = new THREE.OrthographicCamera(-E, E, E, -E, 1, 800); cam.position.set(CX, 400, CZ); cam.up.set(0, 0, -1); cam.lookAt(CX, 0, CZ); cam.updateMatrixWorld();
    const hid = []; scene.traverse((x) => { if ((x.isSprite || x.isPoints) && x.visible) { x.visible = false; hid.push(x); } });
    const fog = scene.fog, ex = renderer.toneMappingExposure, vp = new THREE.Vector4(); renderer.getViewport(vp);
    scene.fog = null; renderer.toneMappingExposure = ex * exposure; renderer.setViewport(0, 0, s, s); renderer.render(scene, cam);
    const N = Math.min(900, sp), c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').drawImage(cv, 0, cv.height - sp, sp, sp, 0, 0, N, N);
    renderer.setViewport(vp); scene.fog = fog; renderer.toneMappingExposure = ex; for (const x of hid) x.visible = true;
    return c.toDataURL('image/jpeg', 0.85);
  }
  const walkTime = (d) => { const s = Math.round(d / 2.6); return s < 60 ? `걸어서 ${Math.max(5, Math.round(s / 5) * 5)}초` : `걸어서 약 ${Math.round(s / 60)}분`; };
  function placeMeOnMap() { const m = me(); if (!m) { meEl.hidden = true; return; } const [l, t] = toP(m.x, m.z); meEl.hidden = !(l > -2 && l < 102 && t > -2 && t < 102); meEl.style.left = l + '%'; meEl.style.top = t + '%'; meEl.querySelector('em').style.transform = `rotate(${-m.rot * 180 / Math.PI + 180}deg)`; meEl.style.transform = `scale(${1 / Z})`; }
  function render() {
    const m = me();
    $('.gm-note').textContent = note ? note() : (m ? '빨간 점이 지금 계신 곳이에요. 가고 싶은 곳을 누르세요.' : '가고 싶은 곳을 누르세요.');
    mapEl.querySelectorAll('.gm-pin').forEach((x) => x.remove());
    const kept = [];
    for (const p of places()) { const [l, t] = toP(p.x, p.z); const b = document.createElement('button'); const vl = (l - ZC[0]) * Z + 50, vt = (t - ZC[1]) * Z + 50;
      const crowd = sel !== p.id && kept.some(([a, c]) => Math.abs(a - vl) < 26 && Math.abs(c - vt) < 15); if (!crowd) kept.push([vl, vt]);
      b.className = 'gm-pin' + (sel === p.id ? ' on' : '') + (crowd ? ' nolab' : '') + (vl > 78 ? ' r' : vl < 22 ? ' l' : ''); b.dataset.id = p.id; b.style.left = l + '%'; b.style.top = t + '%'; b.style.transform = `translate(-50%,-50%) scale(${1 / Z})`; b.style.zIndex = sel === p.id ? 2 : 1; b.innerHTML = `<i>${p.icon}</i><b>${p.name}</b>`; b.setAttribute('aria-label', p.name); mapEl.appendChild(b); }
    mapEl.style.transform = `translate(${(50 - ZC[0] * Z)}%, ${(50 - ZC[1] * Z)}%) scale(${Z})`;
    const list = places().map((p) => ({ ...p, d: m ? Math.hypot(p.x - m.x, p.z - m.z) : null })).sort((a, b) => (a.d ?? 0) - (b.d ?? 0));
    $('.gm-list').innerHTML = list.map((p) => `<div class="gm-row${sel === p.id ? ' on' : ''}" data-row="${p.id}"><div class="ic">${p.icon}</div><div class="tx"><b>${p.name}</b><small>${p.d != null ? (p.d < 6 ? '바로 여기예요' : `${Math.round(p.d)}m · ${walkTime(p.d)}`) : (p.sub || '')}</small></div><div class="bt"><button class="gm-go" data-go="${p.id}">걸어가기</button>${jump ? `<button class="gm-jump" data-jump="${p.id}">바로 가기</button>` : ''}</div></div>`).join('');
    placeMeOnMap();
  }
  function open() {
    if (!shot || performance.now() - shotAt > 120000) { try { shot = snap(); shotAt = performance.now(); } catch (e) { shot = null; } }
    if (shot) img.src = shot; sel = null; Z = o.zoom || 1; { const m = me(), c = m ? toP(m.x, m.z) : [50, 50]; ZC = Z > 1 ? [Math.max(50 / Z, Math.min(100 - 50 / Z, c[0])), Math.max(50 / Z, Math.min(100 - 50 / Z, c[1]))] : [50, 50]; } render(); root.hidden = false; clearInterval(timer); timer = setInterval(placeMeOnMap, 300);
  }
  function close() { root.hidden = true; clearInterval(timer); }
  $('.gm-x').onclick = close;
  root.addEventListener('click', (e) => {
    const zb = e.target.closest('[data-z]'); if (zb) { if (zb.dataset.z === 'in') { const m = me(), p = places().find((x) => x.id === sel); const c = p ? toP(p.x, p.z) : m ? toP(m.x, m.z) : [50, 50]; Z = Math.min(4, Z * 2); ZC = [Math.max(50 / Z, Math.min(100 - 50 / Z, c[0])), Math.max(50 / Z, Math.min(100 - 50 / Z, c[1]))]; } else { Z = 1; ZC = [50, 50]; } render(); return; }
    const pin = e.target.closest('.gm-pin'); if (pin) { sel = pin.dataset.id; render(); const row = root.querySelector(`[data-row="${sel}"]`); if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const g = e.target.closest('[data-go]'); if (g) { close(); walk(g.dataset.go); return; }
    const j = e.target.closest('[data-jump]'); if (j) { close(); jump(j.dataset.jump); }
  });
  return { open, close, refresh: () => { shot = null; } };
}
