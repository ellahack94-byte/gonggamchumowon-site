// 12/14 모이는 마당: 연못 둘레에 '마음 사진첩' 게시판, 큰 화면, 오늘의 소식판, 안내 지도판을 세운다.
// 무지개 동산(space='pet')과 기억의 동산(space='person')이 함께 쓴다. 사진첩은 서버(storyPost·storyReact·web?stories)에 있다.
export function makeHub(o) {
  const { THREE, scene, space, api, toast } = o;
  const T = o.theme || { bg: '#fffaf0', fg: '#3a2f3a', accent: '#e5a0b4', wood: '#8a6440' };
  const targets = [], onHit = new Map();
  let posts = [], imgs = new Map(), slide = 0, slideAt = 0;
  const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t }; };
  const M = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...x });
  function stand(x, z, rot, w, h, lift, cb) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, lift + h + 0.2, 0.14), M(T.wood)); p.position.set(sd * (w / 2 + 0.07), (lift + h + 0.2) / 2, 0); p.castShadow = true; g.add(p); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.1), M(T.wood)); back.position.set(0, lift + h / 2, -0.06); back.castShadow = true; g.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.12, 0.5), M(T.wood)); roof.position.set(0, lift + h + 0.25, 0.05); roof.rotation.x = -0.18; g.add(roof);
    const ct = canvasTex(Math.round(w * 220), Math.round(h * 220));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ct.t, toneMapped: false, color: '#f2f2f2' })); face.position.set(0, lift + h / 2, 0.005); g.add(face);
    targets.push(face, back); onHit.set(face, cb); onHit.set(back, cb);
    return { grp: g, face, ...ct };
  }
  const font = (px, wt = 700) => `${wt} ${px}px "IBM Plex Sans KR", "Apple SD Gothic Neo", sans-serif`;
  function wrapText(g, s, x, y, maxW, lh, maxLines) { const words = String(s).split(''); let line = '', n = 0; for (const ch of words) { const t = line + ch; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y + n * lh); line = ch; n++; if (n >= maxLines - 1) { while (g.measureText(line + '…').width > maxW && line) line = line.slice(0, -1); } if (n >= maxLines) return; } else line = t; } if (line && n < maxLines) g.fillText(line, x, y + n * lh); }
  const P = o.place; // { board:[x,z,rot], screen:[...], notice:[...], map:[...] }
  // ① 마음 사진첩 게시판
  const board = stand(P.board[0], P.board[1], P.board[2], 2.6, 1.8, 0.7, () => openStory());
  function drawBoard() { const { g, c, t } = board; g.fillStyle = '#f6efe2'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = T.fg; g.font = font(46); g.textAlign = 'center'; g.fillText('📷 마음 사진첩', c.width / 2, 58);
    const W = c.width, cols = 3, cw = (W - 60) / cols, chh = (c.height - 140) / 2;
    for (let i = 0; i < 6; i++) { const p = posts[i], x = 30 + (i % cols) * cw, y = 80 + Math.floor(i / cols) * chh; g.save(); g.translate(x + cw / 2, y + chh / 2); g.rotate(((i * 7) % 5 - 2) * 0.02); g.fillStyle = '#fff'; g.fillRect(-cw / 2 + 8, -chh / 2 + 6, cw - 16, chh - 12);
      if (p) { const im = imgs.get(p.id); if (im && im.complete && im.naturalWidth) { const s = Math.max((cw - 30) / im.naturalWidth, (chh - 54) / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s; g.save(); g.beginPath(); g.rect(-cw / 2 + 15, -chh / 2 + 13, cw - 30, chh - 54); g.clip(); g.drawImage(im, -iw / 2, -chh / 2 + 13 + (chh - 54 - ih) / 2, iw, ih); g.restore(); } else { g.fillStyle = '#efe6d6'; g.fillRect(-cw / 2 + 15, -chh / 2 + 13, cw - 30, chh - 54); g.fillStyle = '#8a7a6a'; g.font = font(20, 500); g.textAlign = 'left'; wrapText(g, p.text, -cw / 2 + 24, -chh / 2 + 44, cw - 48, 26, 4); }
        g.fillStyle = T.fg; g.font = font(20, 600); g.textAlign = 'center'; g.fillText(`${p.name} · ♥ ${p.likes}`.slice(0, 18), 0, chh / 2 - 18); }
      else { g.fillStyle = '#d9cfbd'; g.font = font(24, 500); g.textAlign = 'center'; g.fillText(i === 0 ? '첫 사진을' : i === 1 ? '올려 주세요' : '', 0, 6); }
      g.restore(); }
    g.fillStyle = T.accent; g.font = font(26, 600); g.textAlign = 'center'; g.fillText('눌러서 보기 · 사진 올리기', W / 2, c.height - 22); t.needsUpdate = true; }
  // ② 큰 화면(사진첩 사진이 5초마다 넘어간다)
  const screen = stand(P.screen[0], P.screen[1], P.screen[2], 4.0, 2.25, 2.4, () => openStory());
  screen.face.material.color.set('#ffffff');
  { const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.55), new THREE.MeshBasicMaterial({ color: T.accent, transparent: true, opacity: 0.35 })); glow.position.set(0, 2.4 + 1.125, -0.12); screen.grp.add(glow); }
  function drawScreen() { const { g, c, t } = screen, W = c.width, H = c.height; const withImg = posts.filter((p) => imgs.get(p.id) && imgs.get(p.id).naturalWidth); const p = (withImg.length ? withImg : posts)[slide % Math.max(1, (withImg.length ? withImg : posts).length)];
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#20263a'); gr.addColorStop(1, '#3b2f4a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (p) { const im = imgs.get(p.id); if (im && im.naturalWidth) { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s; g.drawImage(im, (W - iw) / 2, (H - ih) / 2, iw, ih); }
      const sh = g.createLinearGradient(0, H * 0.55, 0, H); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = sh; g.fillRect(0, H * 0.5, W, H * 0.5);
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = font(40, 600); wrapText(g, p.text, 40, H - 110, W - 80, 48, 2); g.font = font(30, 500); g.fillStyle = '#ffd9e4'; g.fillText(`${p.name}  ♥ ${p.likes}`, 40, H - 24); }
    else { g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = font(58); g.fillText(space === 'pet' ? '우리 아이 사진을 나눠 주세요' : '함께 기억하고 싶은 사진을 나눠 주세요', W / 2, H / 2 - 10); g.font = font(36, 500); g.fillStyle = '#ffd9e4'; g.fillText('눌러서 마음 사진첩에 올리기', W / 2, H / 2 + 56); }
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = font(26, 700); g.textAlign = 'right'; g.fillText('📺 마음 사진첩', W - 26, 42); t.needsUpdate = true; }
  // ③ 오늘의 소식판
  const notice = stand(P.notice[0], P.notice[1], P.notice[2], 2.2, 1.5, 0.7, () => o.onNotice && o.onNotice());
  function drawNotice() { const { g, c, t } = notice, L = (o.noticeLines && o.noticeLines()) || []; g.fillStyle = '#2e3a33'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#c9a466'; g.lineWidth = 8; g.strokeRect(6, 6, c.width - 12, c.height - 12);
    g.fillStyle = '#f6e7c8'; g.font = font(40); g.textAlign = 'center'; g.fillText('🗞️ 오늘의 소식', c.width / 2, 58); g.font = font(30, 500); g.textAlign = 'left'; L.slice(0, 5).forEach((s, i) => g.fillText(s, 34, 118 + i * 44)); t.needsUpdate = true; }
  // ④ 안내 지도판
  const map = stand(P.map[0], P.map[1], P.map[2], 2.2, 1.5, 0.7, () => o.onMap && o.onMap());
  function drawMap() { const { g, c, t } = map; g.fillStyle = '#e9f3dc'; g.fillRect(0, 0, c.width, c.height); const cx = c.width / 2, cy = c.height / 2 + 16, R = Math.min(c.width, c.height) * 0.34;
    g.strokeStyle = '#f5efe0'; g.lineWidth = 16; g.lineCap = 'round'; for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx * R * 1.3, cy + dz * R); g.stroke(); }
    g.fillStyle = '#8ec9e6'; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill(); g.font = font(24, 700); g.textAlign = 'center'; g.fillStyle = T.fg;
    for (const [lab, dx, dz] of o.mapLabels || []) g.fillText(lab, cx + dx * R * 1.18, cy + dz * R * 0.98 + (dz ? 0 : -14));
    g.fillStyle = T.fg; g.font = font(32); g.fillText('🧭 안내 지도 · 누르면 길 찾기', cx, 40); t.needsUpdate = true; }
  // 사진첩 창
  const css = document.createElement('style'); css.textContent = `.st-list{display:flex;flex-direction:column;gap:10px;margin-top:8px}.st-card{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:rgba(255,255,255,.05)}.st-card img{width:100%;display:block;max-height:280px;object-fit:cover}.st-b{padding:10px 12px}.st-b b{font-size:14px}.st-b p{margin:4px 0 8px;line-height:1.6;font-size:14.5px;white-space:pre-wrap;word-break:break-all}.st-acts{display:flex;gap:6px}.st-acts button{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;font-size:13px;cursor:pointer}.st-acts button[aria-pressed="true"]{background:rgba(229,160,180,.25)}.st-form{border:1px dashed var(--line);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px}.st-form input,.st-form textarea{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:inherit;padding:10px;font:inherit}.st-prev{max-height:160px;border-radius:10px;object-fit:cover}.st-who{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 2px}.st-who button,.st-au{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer}.st-who button[aria-pressed="true"]{background:rgba(229,160,180,.25)}.st-au{font-weight:700;font-size:14px;padding:0 10px;min-height:32px}`;
  document.head.appendChild(css);
  const sheet = document.createElement('div'); sheet.className = 'sheet'; sheet.id = 's-story'; sheet.hidden = true;
  const LOST = space === 'pet';
  sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-labelledby="sst-t"><button class="x" data-close aria-label="닫기">✕</button><h2 id="sst-t">마음 사진첩</h2>
  <div class="st-tabs" role="tablist"><button role="tab" data-tab="story" aria-selected="true">📷 사진 이야기</button><button role="tab" data-tab="doodle" aria-selected="false">🎨 마음 낙서</button>${LOST ? '<button role="tab" data-tab="lost" aria-selected="false">🔎 아이를 찾습니다</button>' : ''}</div>
  <p id="st-desc"></p>
  <details id="st-new"><summary class="btn main" id="st-sum" style="display:flex;align-items:center;justify-content:center;list-style:none;width:100%">📷 사진 올리기</summary><div class="st-form" style="margin-top:8px">
    <div id="st-lostf" hidden style="display:flex;flex-direction:column;gap:8px"><input id="st-pet" maxlength="12" placeholder="아이 이름 (예: 흰 고양이 별이)"><input id="st-seen" maxlength="40" placeholder="마지막으로 본 곳 (예: ○○공원 정문 앞)"><input id="st-date" type="date" aria-label="잃어버린 날"></div>
    <div id="st-draw" hidden><canvas id="st-cv" width="600" height="600" style="width:100%;aspect-ratio:1;border-radius:12px;background:#fffdf8;touch-action:none;display:block"></canvas>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center" id="st-pal"></div>
      <div style="display:flex;gap:6px;margin-top:6px;align-items:center"><label style="flex:1;font-size:13px">굵기 <input id="st-size" type="range" min="2" max="30" value="8" style="width:60%"></label><button class="btn" id="st-eraser" type="button" aria-pressed="false" style="flex:0 0 auto">지우개</button><button class="btn" id="st-undo" type="button" style="flex:0 0 auto">되돌리기</button></div></div>
    <input id="st-name" maxlength="12" placeholder="보일 이름 (예: 라칸 엄마)"><textarea id="st-text" maxlength="200" rows="3" placeholder="함께 나누고 싶은 이야기 (200자까지)"></textarea><input id="st-file" type="file" accept="image/*"><img id="st-prev" class="st-prev" hidden alt="올릴 사진 미리보기"><button class="btn main" id="st-go">올리기</button><small>하루 5개까지 올릴 수 있어요. 로그인이 필요해요.</small></div></details>
  <div class="st-list" id="st-list"></div></div>`;
  document.body.appendChild(sheet);
  { const c2 = document.createElement('style'); c2.textContent = '.st-tabs{display:flex;gap:6px;margin:4px 0 8px;overflow-x:auto}.st-tabs button{flex:0 0 auto;min-height:38px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;font:600 13.5px inherit;font-family:inherit;cursor:pointer}.st-tabs button[aria-selected="true"]{background:rgba(229,160,180,.22)}.st-cm{margin-top:8px;border-top:1px solid var(--line);padding-top:8px;display:flex;flex-direction:column;gap:6px}.st-cm p{margin:0;font-size:13.5px}.st-cm form{display:flex;gap:6px}.st-cm input{flex:1;min-width:0;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:inherit;padding:8px;font:inherit}.st-lost{background:#fff3cd;color:#3a2f1a;border-radius:10px;padding:8px 10px;font-size:13.5px;margin:6px 0;line-height:1.6}'; document.head.appendChild(c2); }
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('[data-close]')) sheet.hidden = true; });
  const $s = (q) => sheet.querySelector(q);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const liked = new Set((() => { try { return JSON.parse(localStorage.getItem('st_liked') || '[]'); } catch (e) { return []; } })());
  const mine = new Set((() => { try { return JSON.parse(localStorage.getItem('st_mine') || '[]'); } catch (e) { return []; } })()); // 이 휴대폰에서 올린 글(지우기 단추)
  let tab = 'story';
  const DESC = { story: (space === 'pet' ? '우리 아이 사진과 이야기를 나눠요.' : '함께 기억하고 싶은 사진과 이야기를 나눠요.') + ' 욕설·전화번호·링크는 올라가지 않고, 신고가 3번 쌓이면 가려져요.', doodle: '오늘의 마음을 그림으로 남겨요. 색과 굵기를 고르고, 지우개·되돌리기도 있어요.', lost: '잃어버린 아이를 함께 찾아요. 사진·이름·마지막으로 본 곳을 올리면, 본 분들이 댓글로 알려 줘요. 전화번호는 적을 수 없어요(댓글로 연락해요).' };
  const SUM = { story: '📷 사진 올리기', doodle: '🎨 그림 그리기', lost: '🔎 찾는 전단지 올리기' };
  function setTab(t) { tab = t; sheet.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === t))); $s('#st-desc').textContent = DESC[t]; $s('#st-sum').textContent = SUM[t];
    $s('#st-draw').hidden = t !== 'doodle'; $s('#st-lostf').hidden = t !== 'lost'; $s('#st-file').hidden = t === 'doodle'; $s('#st-text').placeholder = t === 'doodle' ? '그림 제목 (예: 햇살을 좋아하는 우리 아이)' : t === 'lost' ? '아이 특징 (털색·목걸이·성격 등)' : '함께 나누고 싶은 이야기 (200자까지)'; renderList(); }
  sheet.querySelector('.st-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
  const openCm = new Set(), cmCache = new Map();
  // 12/14 같은 분 글 모아 보기·친구: 서버가 주는 익명 표시(au)로 묶는다. 친구 목록은 이 휴대폰에만
  const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || '') ?? d; } catch (e) { return d; } }, SS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let myAu = LS('st_au', ''), friends = LS('st_friends', {}), who = '', onlyFriends = false;
  const isMine = (p) => mine.has(p.id) || (myAu && p.au === myAu);
  function renderList() { const L = posts.filter((p) => (p.kind || 'story') === tab && (!who || p.au === who) && (!onlyFriends || friends[p.au]));
    const nf = Object.keys(friends).length, whoName = who ? (friends[who] || (posts.find((p) => p.au === who) || {}).name || '') : '';
    const head = who ? `<div class="st-who"><b>${esc(whoName)} 님이 올린 글 ${posts.filter((p) => p.au === who).length}개</b>${who === myAu ? '<small> (나)</small>' : `<button data-fr="${who}">${friends[who] ? '친구 끊기' : '🤝 친구 맺기'}</button>`}<button data-all="1">전체 보기</button></div>`
      : nf ? `<div class="st-who"><button data-onlyfr="1" aria-pressed="${onlyFriends}">👥 친구 글만 보기 (${nf}명)</button>${onlyFriends ? '<button data-all="1">전체 보기</button>' : ''}</div>` : '';
    $s('#st-list').innerHTML = head + (L.length ? L.map((p) => `<div class="st-card">${p.img ? `<img src="${api}?simg=${p.id}" alt="${esc(p.name)}님이 올린 ${p.kind === 'doodle' ? '그림' : '사진'}" loading="lazy">` : ''}<div class="st-b">${p.lost ? `<div class="st-lost"><b>🔎 ${esc(p.lost.pet)}를 찾습니다</b><br>마지막으로 본 곳: ${esc(p.lost.seen)}${p.lost.date ? `<br>잃어버린 날: ${esc(p.lost.date)}` : ''}</div>` : ''}${p.au ? `<button class="st-au" data-au="${p.au}" title="이 분이 올린 글 보기">${esc(p.name)}${friends[p.au] ? ' 🤝' : ''}</button>` : `<b>${esc(p.name)}</b>`} <small>${new Date(p.at).toLocaleDateString('ko-KR')}</small><p>${esc(p.text)}</p>
      <div class="st-acts"><button data-like="${p.id}" aria-pressed="${liked.has(p.id)}">♥ 공감 ${p.likes}</button><button data-cm="${p.id}" aria-expanded="${openCm.has(p.id)}">💬 ${p.kind === 'lost' ? '봤어요·댓글' : '댓글'} ${p.comments || 0}</button>${isMine(p) ? `<button data-del="${p.id}">지우기</button>` : `<button data-report="${p.id}">신고</button>`}</div>
      ${openCm.has(p.id) ? `<div class="st-cm">${(cmCache.get(p.id) || []).map((c) => `<p><b>${esc(c.name)}</b> ${esc(c.text)}</p>`).join('') || '<p style="opacity:.7">아직 댓글이 없어요</p>'}<form data-cmf="${p.id}"><input maxlength="150" placeholder="${p.kind === 'lost' ? '본 곳과 때를 알려 주세요' : '따뜻한 한마디'}" aria-label="댓글"><button class="btn" style="flex:0 0 auto">남기기</button></form></div>` : ''}</div></div>`).join('')
      : `<p>${who || onlyFriends ? '여기에는 아직 글이 없어요.' : tab === 'lost' ? '지금 찾는 아이가 없어요. 모두 무사히 집에 있기를.' : tab === 'doodle' ? '첫 마음을 그려 주세요.' : '아직 올라온 사진이 없어요. 첫 사진을 올려 주세요.'}</p>`); }
  async function loadCm(id) { try { const r = await fetch(`${api}?scomments=${id}`, { cache: 'no-store' }); cmCache.set(id, (await r.json()).items || []); } catch (e) { cmCache.set(id, []); } renderList(); }
  async function load() { try { const r = await fetch(`${api}?stories=${space}`, { cache: 'no-store' }); if (!r.ok) return; posts = (await r.json()).items || [];
      for (const p of posts.slice(0, 12)) if (p.img && !imgs.has(p.id)) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { drawBoard(); drawScreen(); }; im.src = `${api}?simg=${p.id}`; imgs.set(p.id, im); }
      drawBoard(); drawScreen(); if (!sheet.hidden) renderList(); } catch (e) {} }
  function openStory(t) { try { if (window.CMName && !$s('#st-name').value) $s('#st-name').value = window.CMName.get(); } catch (e) {} setTab(t || tab); sheet.hidden = false; }
  async function call(fn, data) { if (o.call) return o.call(fn, data); throw new Error('로그인이 필요해요'); }
  $s('#st-list').addEventListener('submit', async (e) => { const f = e.target.closest('[data-cmf]'); if (!f) return; e.preventDefault(); const inp = f.querySelector('input'), text = inp.value.trim(); if (!text) return; const btn = f.querySelector('button'); btn.disabled = true;
    try { await call('storyComment', { id: f.dataset.cmf, text, name: ($s('#st-name').value.trim() || '') }); inp.value = ''; const p = posts.find((x) => x.id === f.dataset.cmf); if (p) p.comments = (p.comments || 0) + 1; toast('댓글을 남겼어요'); await loadCm(f.dataset.cmf); } catch (er) { toast((er && er.message) || '남기지 못했어요'); } btn.disabled = false; });
  $s('#st-list').addEventListener('click', async (e) => { const l = e.target.closest('[data-like]'), rp = e.target.closest('[data-report]'), cm = e.target.closest('[data-cm]'), dl = e.target.closest('[data-del]');
    const au = e.target.closest('[data-au]'), fr = e.target.closest('[data-fr]'), all = e.target.closest('[data-all]'), of = e.target.closest('[data-onlyfr]');
    if (au) { who = au.dataset.au; onlyFriends = false; renderList(); $s('#st-list').scrollIntoView({ block: 'start' }); return; }
    if (all) { who = ''; onlyFriends = false; renderList(); return; }
    if (of) { onlyFriends = !onlyFriends; renderList(); return; }
    if (fr) { const k = fr.dataset.fr; if (friends[k]) { delete friends[k]; toast('친구를 끊었어요'); } else { friends[k] = ((posts.find((p) => p.au === k) || {}).name || '친구').slice(0, 12); toast(`${friends[k]} 님과 친구를 맺었어요. "친구 글만 보기"로 모아 볼 수 있어요`); } SS('st_friends', friends); renderList(); return; }
    if (dl) { if (!dl.dataset.sure) { dl.dataset.sure = '1'; dl.textContent = '정말 지울까요? 한 번 더 누르기'; setTimeout(() => { if (dl.isConnected) { delete dl.dataset.sure; dl.textContent = '지우기'; } }, 4000); return; }
      dl.disabled = true; try { await call('storyReact', { id: dl.dataset.del, kind: 'delete' }); posts = posts.filter((x) => x.id !== dl.dataset.del); mine.delete(dl.dataset.del); try { localStorage.setItem('st_mine', JSON.stringify([...mine])); } catch (er) {} renderList(); drawBoard(); drawScreen(); toast('내 글을 지웠어요'); } catch (er) { toast((er && er.message) || '지우지 못했어요'); dl.disabled = false; } return; }
    if (cm) { const id = cm.dataset.cm; if (openCm.has(id)) { openCm.delete(id); renderList(); } else { openCm.add(id); renderList(); loadCm(id); } return; }
    if (l) { l.disabled = true; try { const r = await call('storyReact', { id: l.dataset.like, kind: 'like' }); const p = posts.find((x) => x.id === l.dataset.like); if (p) p.likes = r.likes; if (r.liked) liked.add(l.dataset.like); else liked.delete(l.dataset.like); try { localStorage.setItem('st_liked', JSON.stringify([...liked])); } catch (er) {} renderList(); drawBoard(); } catch (er) { toast((er && er.message) || '공감하지 못했어요'); l.disabled = false; } }
    if (rp) { rp.disabled = true; try { const r = await call('storyReact', { id: rp.dataset.report, kind: 'report' }); toast(r.already ? '이미 신고했어요' : '신고했어요. 살펴볼게요'); if (r.hidden) { posts = posts.filter((x) => x.id !== rp.dataset.report); renderList(); drawBoard(); drawScreen(); } } catch (er) { toast((er && er.message) || '신고하지 못했어요'); rp.disabled = false; } } });
  // 그림판
  const cv = $s('#st-cv'), g2 = cv.getContext('2d'); g2.fillStyle = '#fffdf8'; g2.fillRect(0, 0, cv.width, cv.height); g2.lineCap = g2.lineJoin = 'round';
  const COLORS = ['#3a2f3a', '#e2557a', '#f39a3d', '#f2c94c', '#6fbf5a', '#4f9ad8', '#9b7ad8', '#8a5a36', '#ffffff'];
  let pen = COLORS[1], eraser = false; const hist = [];
  $s('#st-pal').innerHTML = COLORS.map((c, i) => `<button type="button" data-col="${c}" aria-label="색 ${i + 1}" aria-pressed="${c === pen}" style="width:30px;height:30px;border-radius:50%;border:2px solid ${c === pen ? '#e5a0b4' : 'rgba(0,0,0,.15)'};background:${c};cursor:pointer"></button>`).join('');
  $s('#st-pal').addEventListener('click', (e) => { const b = e.target.closest('[data-col]'); if (!b) return; pen = b.dataset.col; eraser = false; $s('#st-eraser').setAttribute('aria-pressed', 'false'); sheet.querySelectorAll('[data-col]').forEach((x) => { x.style.borderColor = x.dataset.col === pen ? '#e5a0b4' : 'rgba(0,0,0,.15)'; x.setAttribute('aria-pressed', String(x.dataset.col === pen)); }); });
  $s('#st-eraser').onclick = () => { eraser = !eraser; $s('#st-eraser').setAttribute('aria-pressed', String(eraser)); };
  $s('#st-undo').onclick = () => { const h = hist.pop(); if (h) g2.putImageData(h, 0, 0); };
  let drawing = false, last = null; const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', (e) => { drawing = true; cv.setPointerCapture(e.pointerId); hist.push(g2.getImageData(0, 0, cv.width, cv.height)); if (hist.length > 20) hist.shift(); last = pos(e); g2.beginPath(); g2.arc(last[0], last[1], +$s('#st-size').value / 2, 0, 7); g2.fillStyle = eraser ? '#fffdf8' : pen; g2.fill(); });
  cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p2 = pos(e); g2.strokeStyle = eraser ? '#fffdf8' : pen; g2.lineWidth = +$s('#st-size').value * (eraser ? 2 : 1); g2.beginPath(); g2.moveTo(last[0], last[1]); g2.lineTo(p2[0], p2[1]); g2.stroke(); last = p2; });
  addEventListener('pointerup', () => { drawing = false; });
  let jpeg = '';
  $s('#st-file').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { const s = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const u = c.toDataURL('image/jpeg', 0.85); jpeg = u.split(',')[1]; $s('#st-prev').src = u; $s('#st-prev').hidden = false; URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(f); });
  $s('#st-go').addEventListener('click', async () => { const text = $s('#st-text').value.trim(), name = $s('#st-name').value.trim(); if (text.length < 2) { toast(tab === 'doodle' ? '그림 제목을 두 글자 이상 적어 주세요' : '두 글자 이상 적어 주세요'); return; }
    const data = { space, text, name, kind: tab };
    if (tab === 'doodle') { if (!hist.length) { toast('먼저 그림을 그려 주세요'); return; } data.jpeg = cv.toDataURL('image/jpeg', 0.88).split(',')[1]; }
    else data.jpeg = jpeg;
    if (tab === 'lost') { data.pet = $s('#st-pet').value.trim(); data.seen = $s('#st-seen').value.trim(); data.date = $s('#st-date').value; if (!data.pet || !data.seen || !jpeg) { toast('아이 사진·이름·마지막으로 본 곳을 적어 주세요'); return; } }
    const b = $s('#st-go'); b.disabled = true; b.textContent = '올리는 중…';
    try { const pr = await call('storyPost', data); if (pr && pr.au) { myAu = pr.au; SS('st_au', myAu); } if (pr && pr.id) { mine.add(pr.id); try { localStorage.setItem('st_mine', JSON.stringify([...mine].slice(-200))); } catch (er) {} } toast(tab === 'lost' ? '전단지를 올렸어요. 함께 찾을게요' : tab === 'doodle' ? '그림을 남겼어요' : '마음 사진첩에 올렸어요. 큰 화면에도 나와요'); $s('#st-text').value = ''; $s('#st-file').value = ''; $s('#st-prev').hidden = true; jpeg = ''; if (tab === 'doodle') { g2.fillStyle = '#fffdf8'; g2.fillRect(0, 0, cv.width, cv.height); hist.length = 0; } $s('#st-new').open = false; setTimeout(load, 600); }
    catch (er) { toast((er && er.message) || '올리지 못했어요'); } b.disabled = false; b.textContent = '올리기'; });
  setTab('story');
  // 12/14 사진 찍기: 지금 화면을 그대로 담는다 → 저장 / 마음 사진첩에 올리기
  const shot = document.createElement('div'); shot.className = 'sheet'; shot.hidden = true; shot.id = 's-shot';
  shot.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-labelledby="ssh-t"><button class="x" data-close aria-label="닫기">✕</button><h2 id="ssh-t">기념 사진</h2><img id="shot-img" alt="방금 찍은 사진" style="width:100%;border-radius:12px;display:block"><div style="display:flex;gap:8px;margin-top:10px"><a class="btn" id="shot-save" download="공감추모원.jpg" style="flex:1;display:flex;align-items:center;justify-content:center;text-decoration:none">저장하기</a><button class="btn main" id="shot-post" style="flex:1">사진첩에 올리기</button></div><small>저장이 안 되면 사진을 길게 눌러 저장해 주세요.</small></div>`;
  document.body.appendChild(shot); shot.addEventListener('click', (e) => { if (e.target === shot || e.target.closest('[data-close]')) shot.hidden = true; });
  function takePhoto() { if (!o.snap) return; const url = o.snap(); if (!url) { toast('사진을 찍지 못했어요'); return; } shot.querySelector('#shot-img').src = url; shot.querySelector('#shot-save').href = url; shot.hidden = false; }
  shot.querySelector('#shot-post').onclick = () => { const url = shot.querySelector('#shot-img').src; jpeg = url.split(',')[1]; shot.hidden = true; openStory('story'); $s('#st-new').open = true; $s('#st-prev').src = url; $s('#st-prev').hidden = false; $s('#st-text').focus(); };
  drawBoard(); drawScreen(); drawNotice(); drawMap(); load(); setInterval(load, 60e3);
  return {
    targets, open: openStory, reload: load, redrawNotice: drawNotice, photo: takePhoto,
    hit(obj) { const cb = onHit.get(obj); if (cb) { cb(); return true; } return false; },
    frame(t) { if (t - slideAt > 5) { slideAt = t; slide++; drawScreen(); } },
  };
}
