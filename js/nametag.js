/* 12/14 이름표: 3D 공간(광장·기억의 동산·무지개 동산)에서 내 머리 위에 짧은 이름을 띄워 함께 있는 분들께 보인다.
   이 휴대폰에만 저장(pz_name). 한글·영문·숫자·띄어쓰기 10자까지, 욕설·전화번호·주소는 막는다. 그림(캔버스)으로만 그려서 글이 화면 코드로 들어가지 않는다. */
(function () {
  var BAD = ['시발', '씨발', '씨바', 'ㅅㅂ', '병신', 'ㅂㅅ', '개새', '좆', '지랄', '염병', '미친', '닥쳐', '꺼져', '죽어', '섹스', '야동', 'fuck', 'shit', 'sex', 'bitch'];
  function clean(v) { return String(v || '').replace(/[^가-힣a-zA-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10); }
  function why(v) {
    if (!v) return '';
    var low = v.toLowerCase().replace(/\s/g, '');
    for (var i = 0; i < BAD.length; i++) if (low.indexOf(BAD[i]) >= 0) return '쓸 수 없는 말이 들어 있어요';
    if (/\d{5,}/.test(v.replace(/\s/g, ''))) return '전화번호 같은 숫자는 쓸 수 없어요';
    return '';
  }
  function get() { try { var v = clean(localStorage.getItem('pz_name') || ''); return why(v) ? '' : v; } catch (e) { return ''; } }
  function set(v) { v = clean(v); var w = why(v); if (w) return w; try { if (v) localStorage.setItem('pz_name', v); else localStorage.removeItem('pz_name'); } catch (e) {} return ''; }
  // 사람(p.root) 머리 위 이름표. 같은 이름이면 다시 그리지 않는다
  function tag(THREE, p, text, y) {
    if (!p || !p.root) return; text = clean(text); if (why(text)) text = '';
    if (p.nameTxt === text) return; p.nameTxt = text;
    if (p.nameSp) { p.root.remove(p.nameSp); p.nameSp.material.map.dispose(); p.nameSp.material.dispose(); p.nameSp = null; }
    if (!text) return;
    var c = document.createElement('canvas'); c.width = 320; c.height = 72; var g = c.getContext('2d');
    g.font = '700 30px "IBM Plex Sans KR", sans-serif'; var w = Math.min(310, g.measureText(text).width + 40);
    g.fillStyle = 'rgba(30,28,36,.62)'; g.beginPath(); g.roundRect(160 - w / 2, 8, w, 54, 27); g.fill();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 160, 36);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(1.35, 0.3, 1); sp.position.y = y || 2.4; sp.renderOrder = 5;
    p.root.add(sp); p.nameSp = sp;
  }
  // 말 걸기 창 맨 위에 '내 이름표' 칸을 넣는다. onSave(이름)
  function ui(listId, onSave, hint) {
    var tl = document.getElementById(listId); if (!tl || document.getElementById('nm-box')) return;
    var box = document.createElement('div'); box.id = 'nm-box'; box.style.cssText = 'display:flex;gap:6px;margin:4px 0 8px;align-items:center';
    box.innerHTML = '<input id="nm-in" maxlength="10" placeholder="내 이름표 (예: ' + (hint || '콩이 엄마') + ')" style="flex:1;min-width:0;min-height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:inherit;padding:0 12px;font:inherit"><button id="nm-go" class="btn" style="min-height:44px;padding:0 14px">이름표 달기</button>';
    tl.parentNode.insertBefore(box, tl);
    var inp = document.getElementById('nm-in'); inp.value = get();
    document.getElementById('nm-go').onclick = function () { var w = set(inp.value); if (w) { onSave(null, w); return; } inp.value = get(); onSave(get(), ''); };
  }
  window.CMName = { get: get, set: set, clean: clean, why: why, tag: tag, ui: ui };
})();
