// 12/14 모이는 마당: 연못 둘레에 '마음 사진첩' 게시판, 큰 화면, 오늘의 소식판, 안내 지도판을 세운다.
// 별빛 동산(space='pet')과 기억의 동산(space='person')이 함께 쓴다. 사진첩은 서버(storyPost·storyReact·web?stories)에 있다.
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
  const css = document.createElement('style'); css.textContent = `.st-list{display:flex;flex-direction:column;gap:10px;margin-top:8px}.st-card{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:rgba(255,255,255,.05)}.st-card img{width:100%;display:block;max-height:280px;object-fit:cover}.st-b{padding:10px 12px}.st-b b{font-size:14px}.st-b p{margin:4px 0 8px;line-height:1.6;font-size:14.5px;white-space:pre-wrap;word-break:break-all}.st-acts{display:flex;gap:6px}.st-acts button{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;font-size:13px;cursor:pointer}.st-acts button[aria-pressed="true"]{background:rgba(229,160,180,.25)}.st-form{border:1px dashed var(--line);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px}.st-form input,.st-form textarea{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:inherit;padding:10px;font:inherit}.st-prev{max-height:160px;border-radius:10px;object-fit:cover}`;
  document.head.appendChild(css);
  const sheet = document.createElement('div'); sheet.className = 'sheet'; sheet.id = 's-story'; sheet.hidden = true;
  sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-labelledby="sst-t"><button class="x" data-close aria-label="닫기">✕</button><h2 id="sst-t">마음 사진첩</h2><p>${space === 'pet' ? '우리 아이 사진과 이야기를 나눠요.' : '함께 기억하고 싶은 사진과 이야기를 나눠요.'} 서로를 아끼는 공간이라 욕설·전화번호·링크는 올라가지 않고, 신고가 3번 쌓이면 가려져요.</p>
  <details id="st-new"><summary class="btn main" style="display:flex;align-items:center;justify-content:center;list-style:none;width:100%">📷 사진 올리기</summary><div class="st-form" style="margin-top:8px"><input id="st-name" maxlength="12" placeholder="보일 이름 (예: 라칸 엄마)"><textarea id="st-text" maxlength="200" rows="3" placeholder="함께 나누고 싶은 이야기 (200자까지)"></textarea><input id="st-file" type="file" accept="image/*"><img id="st-prev" class="st-prev" hidden alt="올릴 사진 미리보기"><button class="btn main" id="st-go">올리기</button><small>하루 5장까지 올릴 수 있어요. 로그인이 필요해요.</small></div></details>
  <div class="st-list" id="st-list"></div></div>`;
  document.body.appendChild(sheet);
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('[data-close]')) sheet.hidden = true; });
  const $s = (q) => sheet.querySelector(q);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const liked = new Set((() => { try { return JSON.parse(localStorage.getItem('st_liked') || '[]'); } catch (e) { return []; } })());
  function renderList() { $s('#st-list').innerHTML = posts.length ? posts.map((p) => `<div class="st-card">${p.img ? `<img src="${api}?simg=${p.id}" alt="${esc(p.name)}님이 올린 사진" loading="lazy">` : ''}<div class="st-b"><b>${esc(p.name)}</b> <small>${new Date(p.at).toLocaleDateString('ko-KR')}</small><p>${esc(p.text)}</p><div class="st-acts"><button data-like="${p.id}" aria-pressed="${liked.has(p.id)}">♥ 공감 ${p.likes}</button><button data-report="${p.id}">신고</button></div></div></div>`).join('') : '<p>아직 올라온 사진이 없어요. 첫 사진을 올려 주세요.</p>'; }
  async function load() { try { const r = await fetch(`${api}?stories=${space}`, { cache: 'no-store' }); if (!r.ok) return; posts = (await r.json()).items || [];
      for (const p of posts.slice(0, 12)) if (p.img && !imgs.has(p.id)) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { drawBoard(); drawScreen(); }; im.src = `${api}?simg=${p.id}`; imgs.set(p.id, im); }
      drawBoard(); drawScreen(); if (!sheet.hidden) renderList(); } catch (e) {} }
  function openStory() { renderList(); sheet.hidden = false; }
  async function call(fn, data) { if (o.call) return o.call(fn, data); throw new Error('로그인이 필요해요'); }
  $s('#st-list').addEventListener('click', async (e) => { const l = e.target.closest('[data-like]'), rp = e.target.closest('[data-report]');
    if (l) { l.disabled = true; try { const r = await call('storyReact', { id: l.dataset.like, kind: 'like' }); const p = posts.find((x) => x.id === l.dataset.like); if (p) p.likes = r.likes; if (r.liked) liked.add(l.dataset.like); else liked.delete(l.dataset.like); try { localStorage.setItem('st_liked', JSON.stringify([...liked])); } catch (er) {} renderList(); drawBoard(); } catch (er) { toast((er && er.message) || '공감하지 못했어요'); l.disabled = false; } }
    if (rp) { rp.disabled = true; try { const r = await call('storyReact', { id: rp.dataset.report, kind: 'report' }); toast(r.already ? '이미 신고했어요' : '신고했어요. 살펴볼게요'); if (r.hidden) { posts = posts.filter((x) => x.id !== rp.dataset.report); renderList(); drawBoard(); drawScreen(); } } catch (er) { toast((er && er.message) || '신고하지 못했어요'); rp.disabled = false; } } });
  let jpeg = '';
  $s('#st-file').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { const s = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const u = c.toDataURL('image/jpeg', 0.85); jpeg = u.split(',')[1]; $s('#st-prev').src = u; $s('#st-prev').hidden = false; URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(f); });
  $s('#st-go').addEventListener('click', async () => { const text = $s('#st-text').value.trim(), name = $s('#st-name').value.trim(); if (text.length < 2) { toast('이야기를 두 글자 이상 적어 주세요'); return; }
    const b = $s('#st-go'); b.disabled = true; b.textContent = '올리는 중…';
    try { await call('storyPost', { space, text, name, jpeg }); toast('마음 사진첩에 올렸어요. 큰 화면에도 나와요'); $s('#st-text').value = ''; $s('#st-file').value = ''; $s('#st-prev').hidden = true; jpeg = ''; $s('#st-new').open = false; setTimeout(load, 600); }
    catch (er) { toast((er && er.message) || '올리지 못했어요'); } b.disabled = false; b.textContent = '올리기'; });
  drawBoard(); drawScreen(); drawNotice(); drawMap(); load(); setInterval(load, 60e3);
  return {
    targets, open: openStory, reload: load, redrawNotice: drawNotice,
    hit(obj) { const cb = onHit.get(obj); if (cb) { cb(); return true; } return false; },
    frame(t) { if (t - slideAt > 5) { slideAt = t; slide++; drawScreen(); } },
  };
}
