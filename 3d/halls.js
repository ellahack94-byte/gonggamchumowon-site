// 기억의 동산 — 걸어 들어가는 법당·예배당·성당의 실내 (12/16 웅장한 실내로 새로 지음)
// 휴대폰에서도 돌도록: 같은 재질은 한 덩어리로 합치고(그리기 횟수↓), 빛은 건물마다 2개, 반짝임은 점 하나로 모은다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const cvTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
const SM = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const glassM = (map, k = 1.5) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), side: THREE.DoubleSide, fog: false });

// 같은 재질끼리 모아 한 번에 그린다
class Batch {
  constructor(parent) { this.p = parent; this.g = new Map(); }
  put(geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    g.clearGroups(); g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ')), V(...s)));
    if (!this.g.has(mat)) this.g.set(mat, []); this.g.get(mat).push(g); return this; }
  done(cast = false) { const out = []; for (const [m, list] of this.g) { const mg = mergeGeometries(list, false); list.forEach((x) => x.dispose()); const me = new THREE.Mesh(mg, m); me.castShadow = cast; me.receiveShadow = true; this.p.add(me); out.push(me); } this.g.clear(); return out; }
}
// 반짝임(촛불·등불 빛무리)을 점 하나로
function glowPoints(parent, list, size, glowTex) {
  const pos = [], col = []; for (const [x, y, z, c] of list) { pos.push(x, y, z); const cc = new THREE.Color(c); col.push(cc.r, cc.g, cc.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); parent.add(p); return p; }
// 떠다니는 먼지(빛줄기 속에서 반짝)
function dust(parent, W, D, Ht, glowTex, n = 160) {
  const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - 0.5) * W * 0.85; pos[i * 3 + 1] = 0.6 + rnd() * Ht; pos[i * 3 + 2] = (rnd() - 0.5) * D * 0.85; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: 0.09, color: '#ffe6b8', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); parent.add(p);
  const base = pos.slice(); return (t) => { for (let i = 0; i < n; i++) { pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.25 + i) * 0.35; pos[i * 3] = base[i * 3] + Math.sin(t * 0.17 + i * 1.7) * 0.25; } g.attributes.position.needsUpdate = true; }; }

// ── 모양 ──
// 뾰족 아치: 반폭 s, 날카로움 k(1=정삼각 아치), 시작 높이 y0 → [[x,y]...] 왼쪽 발에서 오른쪽 발까지
function archPts(s, k, y0, n = 12) { const r = 2 * s * k, th = Math.acos((s - r) / r), a = []; for (let i = 0; i <= n; i++) { const t = Math.PI - (Math.PI - th) * i / n; a.push([-s + r + r * Math.cos(t), y0 + r * Math.sin(t)]); } for (let i = n - 1; i >= 0; i--) a.push([-a[i][0], a[i][1]]); return a; }
const archTop = (s, k) => { const r = 2 * s * k; return Math.sqrt(r * r - (r - s) * (r - s)); };
// 단면을 z로 길게 뽑는다(볼트 천장·박공 지붕)
function sweep(pts, z0, z1, uS = 1, vS = 1) { const pos = [], uv = [], idx = []; let acc = 0;
  for (let i = 0; i < pts.length; i++) { if (i) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); for (const z of [z0, z1]) { pos.push(pts[i][0], pts[i][1], z); uv.push(acc / uS, (z - z0) / vS); } }
  for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// 창 모양 판(뾰족 아치 창) — uv를 0~1로 맞춰 그림 한 장이 꼭 맞게
function lancetGeo(s, h, k = 1) { const sh = new THREE.Shape(); sh.moveTo(-s, 0); for (const [x, y] of archPts(s, k, h)) sh.lineTo(x, y); sh.lineTo(s, 0); sh.closePath(); return fitUV(new THREE.ShapeGeometry(sh, 6)); }
function fitUV(g) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y)); uv.needsUpdate = true; return g; }
const lancetHole = (cx, s, y0, h, k = 1) => { const p = new THREE.Path(); p.moveTo(cx - s, y0); for (const [x, y] of archPts(s, k, y0 + h)) p.lineTo(cx + x, y); p.lineTo(cx + s, y0); p.closePath(); return p; };
const tubeAlong = (pts2, z, r, plane = 'xy') => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2.map(([a, b]) => plane === 'xy' ? V(a, b, z) : V(z, b, a))), pts2.length * 2, r, 6, false);

// ── 그림(캔버스) ──
const leadLines = (x, w, h) => { x.strokeStyle = '#141018'; x.lineWidth = Math.max(2, w / 90); };
function stainedTex(pal, kind = 0, w = 256, h = 640) {
  return cvTex(w, h, (x) => {
    x.fillStyle = '#16121c'; x.fillRect(0, 0, w, h);
    // 바탕: 작은 마름모 조각
    const cs = w / 8; for (let j = -1; j < h / cs + 1; j++) for (let i = -1; i < 9; i++) { const cx = i * cs + (j % 2 ? cs / 2 : 0), cy = j * cs * 0.9; x.fillStyle = pal[(i * 3 + j * 5 + 99) % pal.length]; x.beginPath(); x.moveTo(cx, cy - cs * 0.55); x.lineTo(cx + cs * 0.5, cy); x.lineTo(cx, cy + cs * 0.55); x.lineTo(cx - cs * 0.5, cy); x.closePath(); x.fill(); leadLines(x, w, h); x.stroke(); }
    // 테두리 띠
    x.fillStyle = pal[0]; x.fillRect(0, 0, w * 0.09, h); x.fillRect(w * 0.91, 0, w * 0.09, h); leadLines(x, w, h); x.strokeRect(w * 0.09, 0, w * 0.82, h);
    for (let y = 0; y < h; y += w * 0.12) { x.fillStyle = pal[2]; x.beginPath(); x.arc(w * 0.045, y, w * 0.025, 0, 7); x.arc(w * 0.955, y, w * 0.025, 0, 7); x.fill(); }
    // 둥근 메달(이야기 창)
    const n = kind === 1 ? 2 : 3; for (let m = 0; m < n; m++) { const cy = h * (0.22 + m * (0.6 / Math.max(1, n - 1))), r = w * 0.34;
      x.fillStyle = pal[1]; x.beginPath(); x.arc(w / 2, cy, r, 0, 7); x.fill(); leadLines(x, w, h); x.lineWidth *= 1.6; x.stroke();
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; x.fillStyle = pal[(k + m) % 2 ? 2 : 3]; x.beginPath(); x.moveTo(w / 2, cy); x.arc(w / 2, cy, r * 0.78, a, a + Math.PI / 8); x.closePath(); x.fill(); leadLines(x, w, h); x.stroke(); }
      x.fillStyle = pal[4] || '#f2ead2'; x.beginPath(); x.arc(w / 2, cy, r * 0.32, 0, 7); x.fill(); x.stroke();
      // 메달 안 십자·백합 무늬
      x.fillStyle = pal[2]; x.fillRect(w / 2 - r * 0.06, cy - r * 0.26, r * 0.12, r * 0.52); x.fillRect(w / 2 - r * 0.2, cy - r * 0.1, r * 0.4, r * 0.11); }
    // 유리 결(얼룩)
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * 0.08})`; x.beginPath(); x.arc(rnd() * w, rnd() * h, rnd() * w * 0.05, 0, 7); x.fill(); }
  }); }
function roseTex(pal, sz = 512) {
  return cvTex(sz, sz, (x) => { const c = sz / 2; x.fillStyle = '#16121c'; x.fillRect(0, 0, sz, sz); leadLines(x, sz, sz);
    const ring = (r0, r1, n, off, colF) => { for (let k = 0; k < n; k++) { const a0 = (k + off) / n * Math.PI * 2, a1 = (k + 1 + off) / n * Math.PI * 2; x.fillStyle = colF(k); x.beginPath(); x.arc(c, c, r1, a0, a1); x.arc(c, c, r0, a1, a0, true); x.closePath(); x.fill(); x.stroke(); } };
    ring(sz * 0.40, sz * 0.49, 24, 0, (k) => pal[k % 2 ? 0 : 1]);
    // 꽃잎(바깥 원 12개)
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, px = c + Math.cos(a) * sz * 0.31, py = c + Math.sin(a) * sz * 0.31; x.fillStyle = pal[k % 3 + 1]; x.beginPath(); x.arc(px, py, sz * 0.085, 0, 7); x.fill(); x.stroke(); x.fillStyle = pal[4] || '#efe2b8'; x.beginPath(); x.arc(px, py, sz * 0.03, 0, 7); x.fill(); x.stroke(); }
    ring(sz * 0.12, sz * 0.21, 12, 0.5, (k) => pal[k % 2 ? 2 : 0]);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; x.beginPath(); x.moveTo(c + Math.cos(a) * sz * 0.12, c + Math.sin(a) * sz * 0.12); x.lineTo(c + Math.cos(a) * sz * 0.49, c + Math.sin(a) * sz * 0.49); x.lineWidth = sz / 70; x.strokeStyle = '#1c1720'; x.stroke(); }
    x.fillStyle = pal[2]; x.beginPath(); x.arc(c, c, sz * 0.12, 0, 7); x.fill(); x.lineWidth = sz / 90; x.stroke();
    x.fillStyle = '#f4e7c0'; x.fillRect(c - sz * 0.012, c - sz * 0.08, sz * 0.024, sz * 0.16); x.fillRect(c - sz * 0.05, c - sz * 0.035, sz * 0.1, sz * 0.022);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * 0.07})`; x.beginPath(); x.arc(rnd() * sz, rnd() * sz, rnd() * 10, 0, 7); x.fill(); }
    // 원 밖은 비움
    x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.arc(c, c, sz * 0.495, 0, 7); x.fill(); }); }
// 빛줄기(위가 밝고 아래로 사라짐)
const shaftTex = cvTex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,240,210,0.9)'); g.addColorStop(0.5, 'rgba(255,230,190,0.35)'); g.addColorStop(1, 'rgba(255,220,180,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const s = x.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(0.25, 'rgba(0,0,0,0)'); s.addColorStop(0.75, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = s; x.fillRect(0, 0, w, h); });
const softTex = cvTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const addM = (map, col, op) => new THREE.MeshBasicMaterial({ map, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
// 창에서 바닥까지 빛줄기(엇갈린 판 두 장)
function lightShaft(parent, from, to, width, col, op = 0.14) { const d = to.clone().sub(from), len = d.length(), m = addM(shaftTex, col, op), g = new THREE.Group(); g.position.copy(from).add(to).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize());
  for (const ry of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(width, len), m); p.rotation.y = ry; g.add(p); } parent.add(g); return g; }
// 바닥에 떨어진 색 빛
function floorPatch(parent, map, x, z, w, d, op = 0.3, ry = 0) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), addM(map, '#ffffff', op)); p.rotation.set(-Math.PI / 2, 0, ry); p.position.set(x, 0.07, z); parent.add(p); return p; }
function blurOf(tex, w = 64, h = 160) { return cvTex(w, h, (x) => { try { x.filter = 'blur(5px) saturate(1.4)'; } catch (e) {} x.drawImage(tex.image, 0, 0, w, h); }); }

// 돌 벽(마름돌 쌓기)
const ashlarTex = (base = '#d9ccb4') => cvTex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); const bh = 64; for (let r = 0; r < h / bh; r++) { const off = r % 2 ? 0 : 80; for (let c = -1; c < 4; c++) { const bx = c * 160 + off, by = r * bh, l = 0.9 + rnd() * 0.18; x.fillStyle = `rgba(${Math.round(217 * l)},${Math.round(204 * l)},${Math.round(180 * l)},1)`; x.fillRect(bx + 2, by + 2, 156, bh - 4);
      for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(90,70,50,${rnd() * 0.05})`; x.beginPath(); x.arc(bx + rnd() * 156, by + rnd() * bh, rnd() * 14, 0, 7); x.fill(); } } x.fillStyle = 'rgba(110,92,70,.55)'; x.fillRect(0, r * bh, w, 2); } }, [1, 1]);
const starTex = () => cvTex(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1d2e6e'); g.addColorStop(1, '#233a86'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const star = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
  x.fillStyle = '#e8c260'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) star(i * 64 + (j % 2 ? 32 : 0) + 16, j * 64 + 32, 9); }, [1, 1]);
const checkerTex = () => cvTex(512, 512, (x, w, h) => { const n = 4, s = w / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dark = (i + j) % 2; x.fillStyle = dark ? '#3b2f2a' : '#e9e0cf'; x.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 14; k++) { x.strokeStyle = dark ? `rgba(200,170,140,${rnd() * 0.18})` : `rgba(140,120,100,${rnd() * 0.16})`; x.lineWidth = 1 + rnd() * 2; x.beginPath(); const sx = i * s + rnd() * s, sy = j * s + rnd() * s; x.moveTo(sx, sy); x.bezierCurveTo(sx + rnd() * 60 - 30, sy + rnd() * 60 - 30, sx + rnd() * 80 - 40, sy + rnd() * 80 - 40, sx + rnd() * 100 - 50, sy + rnd() * 100 - 50); x.stroke(); } }
  x.strokeStyle = '#b89a5e'; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, h); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); } }, [1, 1]);

// ═════════ 실내 스타일(벽 높이·재질) — walkInHall이 쓴다 ═════════
export function hallStyle(kind, tex) {
  if (kind === 'cathedral') { const t = ashlarTex(); t.repeat.set(0.28, 0.28); const f = checkerTex(); f.repeat.set(0.33, 0.33);
    return { WH: 6.8, camTop: 7.5, wallM: SM('#ffffff', { map: t, roughness: 0.9 }), floorM: SM('#ffffff', { map: f, roughness: 0.28, metalness: 0.05 }), wallMap: t }; }
  if (kind === 'chapel') return { WH: 6.2, camTop: 7.0, wallM: SM('#f6f1e7', { map: tex('assets/tex/white_plaster_02_diff.jpg', 2), roughness: 0.95 }), floorM: SM('#c79a6a', { map: tex('assets/tex/oak_wood_planks_diff.jpg', 4), roughness: 0.45 }) };
  return { WH: 7.2, camTop: 6.4, wallM: SM('#f1e3c6', { map: tex('assets/tex/clay_plaster_diff.jpg', 2), roughness: 0.95 }), floorM: SM('#a8794e', { map: tex('assets/tex/japanese_cedar_planks_diff.jpg', 4), roughness: 0.5 }) };
}

// ═════════ 성당: 고딕 회중석 + 별 그린 청색 볼트 + 장미창 + 스테인드글라스 ═════════
export function buildCathedral(H, W, D, ctx) {
  const { pew, MCOLL, L, glowTex, tex } = ctx, I = H.inner, B = new Batch(I), WH = H.style.WH, ticks = [];
  const xc = Math.min(5.6, W / 2 - 2.5), ys = 10.2, vk = 0.62, apex = ys + archTop(xc, vk);
  const stoneM = SM('#ffffff', { map: H.style.wallMap, roughness: 0.9 }), trimM = SM('#e7dcc6', { roughness: 0.75 }), goldM = SM('#e2b65c', { metalness: 0.85, roughness: 0.3, emissive: '#5a3c0c', emissiveIntensity: 0.25 });
  const vaultM = SM('#ffffff', { map: starTex(), roughness: 0.85, side: THREE.DoubleSide }), marbleM = SM('#f3ede2', { map: tex('assets/marble_01_diff.jpg', 1), roughness: 0.25 }), redM = SM('#8e1f2b', { roughness: 0.9 }), darkM = SM('#2c2230', { roughness: 0.6 });
  const PAL = [['#1f3f9a', '#b0182a', '#e8b83a', '#2f8a4a', '#efe2b8'], ['#b0182a', '#1f3f9a', '#e8b83a', '#6a3a8a', '#efe2b8'], ['#1f3f9a', '#6a3a8a', '#e8b83a', '#b0182a', '#e9f0ff']];
  const glassT = PAL.map((p, i) => stainedTex(p, i)), glassMs = glassT.map((t) => glassM(t, 1.45)), glassBlur = glassT.map((t) => blurOf(t));
  // 기둥 간격
  const nb = 5, z0 = -D / 2 + 1.6, bay = (D - 3.2) / nb, cz = [...Array(nb + 1)].map((_, i) => z0 + i * bay), colR = 0.42;
  // ── 볼트 천장(별) + 늑재(금) ──
  const vp = archPts(xc, vk, ys, 18); { const g = sweep(vp, -D / 2, D / 2, 4, 4); const m = new THREE.Mesh(g, vaultM); m.receiveShadow = true; m.castShadow = true; I.add(m); }
  for (const z of cz) B.put(tubeAlong(vp, z, 0.11), goldM); B.put(new THREE.BoxGeometry(0.16, 0.16, D), goldM, [0, apex - 0.06, 0]);
  // 대각 늑재: 각 칸 모서리에서 꼭대기로
  for (let i = 0; i < nb; i++) { const za = cz[i], zb = cz[i + 1], zm = (za + zb) / 2; for (const sx of [-1, 1]) for (const [zs] of [[za], [zb]]) { const pts = []; for (let t = 0; t <= 10; t++) { const u = t / 10, px = sx * xc * (1 - u), py = ys + (apex - ys) * Math.sin(u * Math.PI / 2) * (0.92 + 0.08 * u), pz = zs + (zm - zs) * u; pts.push(V(px, py, pz)); } B.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.07, 5), goldM); } }
  // ── 아케이드 벽(양쪽): 아래는 뾰족 아치로 뚫리고, 위는 고창(스테인드글라스) ──
  const ak = 0.85, aSpring = 4.4;
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(-D / 2, ys); sh.lineTo(-D / 2, 0); sh.lineTo(cz[0] + colR, 0);
    for (let i = 0; i < nb; i++) { const a = cz[i] + colR + 0.12, b = cz[i + 1] - colR - 0.12, s = (b - a) / 2, m = (a + b) / 2; sh.lineTo(a, aSpring); for (const [x, y] of archPts(s, ak, aSpring)) sh.lineTo(m + x, y); sh.lineTo(b, 0); sh.lineTo(cz[i + 1] + (i < nb - 1 ? colR : 0), 0); if (i < nb - 1) sh.lineTo(cz[i + 1] + colR, 0); }
    sh.lineTo(D / 2, 0); sh.lineTo(D / 2, ys); sh.closePath();
    const cs = Math.min(0.75, bay * 0.22), cy0 = 7.3, ch = ys - 0.55 - cy0 - archTop(cs, 1);
    for (let i = 0; i < nb; i++) { const m = (cz[i] + cz[i + 1]) / 2; sh.holes.push(lancetHole(m - cs * 1.15, cs, cy0, ch), lancetHole(m + cs * 1.15, cs, cy0, ch)); }
    const g = new THREE.ShapeGeometry(sh, 8); g.rotateY(-Math.PI / 2); g.scale(1, 1, 1); g.translate(sx * xc, 0, 0); { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.28, uv.getY(i) * 0.28); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffffff', map: H.style.wallMap, roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; m.castShadow = true; I.add(m);
    // 아치 몰딩(양면)·고창 유리
    for (let i = 0; i < nb; i++) { const a = cz[i] + colR + 0.12, b = cz[i + 1] - colR - 0.12, s = (b - a) / 2, mz = (a + b) / 2, ap = archPts(s, ak, aSpring, 10).map(([x, y]) => [mz + x, y]);
      for (const off of [-0.09, 0.09]) B.put(tubeAlong(ap, sx * xc + off, 0.1, 'zy'), trimM);
      for (const [j, dz] of [[0, -cs * 1.15], [1, cs * 1.15]]) { const gm = lancetGeo(cs, ch); gm.rotateY(-sx * Math.PI / 2); gm.translate(sx * (xc + 0.04), cy0, mz + dz); const gl = new THREE.Mesh(gm, glassMs[(i + j) % 3]); I.add(gl);
        if (sx < 0 && (i + j) % 2 === 0) { const from = V(sx * xc, cy0 + ch * 0.6, mz + dz), to = V(xc - 1.0, 0.05, mz + dz + 1.4); lightShaft(I, from, to, cs * 1.5, ['#ffd9a8', '#ffc0c8', '#c8d4ff'][(i + j) % 3], 0.06); floorPatch(I, glassBlur[(i + j) % 3], to.x, to.z, 1.2, 2.2, 0.16, 0.25); } }
      // 고창 아래 작은 아케이드(트리포리움) 띠
      B.put(new THREE.BoxGeometry(0.3, 0.16, b - a + 0.6), trimM, [sx * (xc - 0.1), cy0 - 0.35, mz]); }
    B.put(new THREE.BoxGeometry(0.34, 0.2, D), trimM, [sx * (xc - 0.08), ys - 0.05, 0]);
  }
  // 기둥(다발 기둥) + 금빛 기둥머리
  for (const sx of [-1, 1]) for (let i = 0; i <= nb; i++) { const x = sx * xc, z = cz[i];
    B.put(new THREE.CylinderGeometry(0.62, 0.7, 0.55, 8), trimM, [x, 0.27, z]); B.put(new THREE.CylinderGeometry(colR, colR, ys - 0.8, 16), stoneM, [x, (ys - 0.8) / 2 + 0.4, z]);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; B.put(new THREE.CylinderGeometry(0.12, 0.12, ys - 0.6, 8), trimM, [x + Math.cos(a) * colR, (ys - 0.6) / 2 + 0.4, z + Math.sin(a) * colR]); }
    B.put(new THREE.CylinderGeometry(0.62, colR, 0.5, 12), goldM, [x, aSpring - 0.05, z]); B.put(new THREE.BoxGeometry(1.2, 0.14, 1.2), goldM, [x, aSpring + 0.25, z]);
    B.put(new THREE.CylinderGeometry(0.5, 0.36, 0.4, 12), goldM, [x, ys - 0.25, z]);
    const p = L(x, z); MCOLL.push({ x: p.x, z: p.z, r: 0.72 }); }
  // ── 옆 통로 천장·창 ──
  for (const sx of [-1, 1]) { const aw = W / 2 - xc, ax = sx * (xc + aw / 2);
    B.put(new THREE.BoxGeometry(aw + 0.2, 0.25, D), SM('#efe6d4', { roughness: 0.9 }), [ax, WH + 0.12, 0]);
    for (let i = 0; i < nb; i++) { const mz = (cz[i] + cz[i + 1]) / 2; B.put(new THREE.BoxGeometry(aw, 0.2, 0.22), goldM, [ax, WH - 0.05, cz[i]]);
      const s = Math.min(0.62, bay * 0.18), gm = lancetGeo(s, 2.6); gm.rotateY(-sx * Math.PI / 2); gm.translate(sx * (W / 2 - 0.12), 1.9, mz); I.add(new THREE.Mesh(gm, glassMs[(i + 1) % 3]));
      B.put(tubeAlong(archPts(s + 0.08, 1, 1.9 + 2.6, 8).map(([x, y]) => [mz + x, y]), sx * (W / 2 - 0.16), 0.07, 'zy'), trimM);
      if (sx < 0) floorPatch(I, glassBlur[(i + 1) % 3], sx * (W / 2 - 1.3), mz + 0.4, 1.0, 2.2, 0.28, 0.4); } }
  // ── 양 끝 박공 벽(볼트 아래 채움): 제단 쪽은 장미창 ──
  const rose = roseTex(['#1f3f9a', '#b0182a', '#e8b83a', '#2f8a4a', '#efe2b8']), rR = Math.min(2.5, (apex - WH) * 0.36), rY = (ys + apex) / 2 - 0.2;
  for (const end of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-xc, WH); for (const [x, y] of vp) sh.lineTo(x, y); sh.lineTo(xc, WH); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, rY, rR, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ShapeGeometry(sh, 24); { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.28, uv.getY(i) * 0.28); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffffff', map: H.style.wallMap, roughness: 0.9, side: THREE.DoubleSide })); m.position.z = end * (D / 2 - 0.1); m.receiveShadow = true; m.castShadow = true; I.add(m);
    const rg = new THREE.Mesh(new THREE.CircleGeometry(rR, 48), glassM(rose, 1.55)); rg.position.set(0, rY, end * (D / 2 - 0.06)); if (end > 0) rg.rotation.y = Math.PI; I.add(rg);
    B.put(new THREE.TorusGeometry(rR + 0.08, 0.14, 8, 48), trimM, [0, rY, end * (D / 2 - 0.16)]); B.put(new THREE.TorusGeometry(rR * 0.43, 0.06, 6, 32), goldM, [0, rY, end * (D / 2 - 0.14)]); }
  lightShaft(I, V(0, rY, -D / 2 + 0.2), V(0, 0.1, -D / 2 + 9), rR * 1.2, '#ffd0b0', 0.03);
  // ── 제단부(3단 계단 위) ──
  const sD = 4.6, sz0 = -D / 2, sW = xc * 2 - 1.2;
  for (let k = 0; k < 3; k++) B.put(new THREE.BoxGeometry(sW - k * 0.3, 0.16, sD - k * 0.45), marbleM, [0, 0.08 + k * 0.16, sz0 + (sD - k * 0.45) / 2]);
  B.put(new THREE.BoxGeometry(2.2, 0.08, sD + 1.2), redM, [0, 0.07, sz0 + sD / 2 + 0.8]);
  const top = 0.48, az = sz0 + 2.0;
  B.put(new THREE.BoxGeometry(2.8, 1.0, 1.0), marbleM, [0, top + 0.5, az]); B.put(new THREE.BoxGeometry(3.0, 0.08, 1.15), marbleM, [0, top + 1.04, az]); B.put(new THREE.BoxGeometry(2.4, 0.7, 0.02), goldM, [0, top + 0.5, az + 0.51]);
  B.put(new THREE.BoxGeometry(3.05, 0.02, 1.2), SM('#fbfaf6', { roughness: 0.95 }), [0, top + 1.09, az]);
  // 제단화(레레도스): 금빛 틀 + 남색 감실 셋 + 뾰족탑
  const rz = sz0 + 0.45, rw = Math.min(6.4, sW - 1);
  B.put(new THREE.BoxGeometry(rw, 3.6, 0.35), goldM, [0, top + 1.8, rz]);
  for (const [nx, nw, nh] of [[-rw / 3, rw / 4.2, 2.6], [0, rw / 3.6, 3.0], [rw / 3, rw / 4.2, 2.6]]) { const g = lancetGeo(nw / 2, nh - archTop(nw / 2, 1)); g.translate(nx, top + 0.4, rz + 0.18); B.put(g, darkM);
    B.put(tubeAlong(archPts(nw / 2 + 0.06, 1, top + 0.4 + nh - archTop(nw / 2, 1), 8).map(([x, y]) => [nx + x, y]), rz + 0.22, 0.05), goldM);
    B.put(new THREE.ConeGeometry(0.22, 1.5, 6), goldM, [nx, top + 4.35, rz]); B.put(new THREE.ConeGeometry(0.12, 0.9, 6), goldM, [nx - nw / 2 - 0.1, top + 3.95, rz]); B.put(new THREE.ConeGeometry(0.12, 0.9, 6), goldM, [nx + nw / 2 + 0.1, top + 3.95, rz]); }
  // 큰 십자가(가운데 위)
  B.put(new THREE.BoxGeometry(0.22, 2.6, 0.2), goldM, [0, top + 5.4, rz + 0.1]); B.put(new THREE.BoxGeometry(1.4, 0.22, 0.2), goldM, [0, top + 5.9, rz + 0.1]);
  // 촛대 6개(제단 위) + 큰 촛대 2개(바닥)
  const flames = []; const candleW = SM('#fbf6ea', { roughness: 0.6 }), flameM = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
  for (let k = 0; k < 6; k++) { const x = -1.25 + k * 0.5; B.put(new THREE.CylinderGeometry(0.05, 0.09, 0.42, 8), goldM, [x, top + 1.3, az - 0.35]); B.put(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8), candleW, [x, top + 1.68, az - 0.35]); B.put(new THREE.SphereGeometry(0.03, 6, 5), flameM, [x, top + 1.9, az - 0.35], [0, 0, 0], [1, 1.8, 1]); flames.push([x, top + 1.92, az - 0.35, '#ffc070']); }
  for (const sx of [-1, 1]) { const x = sx * 2.4, z = sz0 + sD - 0.7; B.put(new THREE.CylinderGeometry(0.25, 0.35, 0.18, 10), goldM, [x, top + 0.09, z]); B.put(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 8), goldM, [x, top + 0.9, z]); B.put(new THREE.CylinderGeometry(0.15, 0.05, 0.12, 10), goldM, [x, top + 1.72, z]); B.put(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), candleW, [x, top + 2.0, z]); B.put(new THREE.SphereGeometry(0.045, 6, 5), flameM, [x, top + 2.3, z], [0, 0, 0], [1, 1.8, 1]); flames.push([x, top + 2.32, z, '#ffc070']);
    // 흰 백합 꽃
    for (let k = 0; k < 16; k++) { const a = rnd() * 6.28, r = rnd() * 0.42; B.put(new THREE.SphereGeometry(0.09, 7, 5), SM(['#ffffff', '#fff6e2', '#f3efe6'][k % 3]), [x * 0.62 + Math.cos(a) * r, top + 1.15 + rnd() * 0.45, z - 0.9 + Math.sin(a) * r * 0.6]); }
    B.put(new THREE.CylinderGeometry(0.28, 0.2, 0.9, 10), marbleM, [x * 0.62, top + 0.45, z - 0.9]); }
  MCOLL.push((() => { const p = L(0, sz0 + sD / 2); return { x: p.x, z: p.z, hw: sW / 2, hd: sD / 2 + 0.1, rot: H.rot }; })());
  // ── 샹들리에 3개 ──
  for (const zz of [cz[1] + bay * 0.5, cz[2] + bay * 0.5, cz[3] + bay * 0.5]) { const y = 6.6, r = 1.1;
    B.put(new THREE.CylinderGeometry(0.02, 0.02, apex - y - 1, 4), darkM, [0, (apex + y) / 2 - 0.2, zz]);
    B.put(new THREE.TorusGeometry(r, 0.05, 6, 32), goldM, [0, y, zz], [Math.PI / 2, 0, 0]); B.put(new THREE.TorusGeometry(r * 0.55, 0.04, 6, 24), goldM, [0, y + 0.55, zz], [Math.PI / 2, 0, 0]); B.put(new THREE.SphereGeometry(0.16, 10, 8), goldM, [0, y - 0.15, zz]);
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; for (const [rr, yy] of [[r, y], [r * 0.55, y + 0.55]]) { if (rr < r && k % 2) continue; const cx = Math.cos(a) * rr, cz2 = zz + Math.sin(a) * rr; B.put(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6), candleW, [cx, yy + 0.12, cz2]); B.put(new THREE.SphereGeometry(0.022, 5, 4), flameM, [cx, yy + 0.25, cz2], [0, 0, 0], [1, 1.8, 1]); flames.push([cx, yy + 0.26, cz2, '#ffcf80']); } }
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.4; B.put(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 4), goldM, [Math.cos(a) * r * 0.5, y + 0.55, zz + Math.sin(a) * r * 0.5], [0, -a, 0.75]); } }
  // ── 문 쪽 위: 파이프 오르간 발코니 ──
  { const gz = D / 2 - 0.9, gy = 4.3, gw = xc * 2 - 0.6, woodM = SM('#6b4630', { map: tex('assets/tex/oak_wood_planks_diff.jpg', 1), roughness: 0.6 }), pipeM = SM('#d9dde2', { metalness: 0.9, roughness: 0.25 });
    B.put(new THREE.BoxGeometry(gw, 0.35, 1.8), woodM, [0, gy, gz]); B.put(new THREE.BoxGeometry(gw, 0.9, 0.12), woodM, [0, gy + 0.6, gz - 0.9]);
    for (let k = 0; k < 22; k++) B.put(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), goldM, [-gw / 2 + 0.3 + k * (gw - 0.6) / 21, gy + 0.55, gz - 0.95]);
    B.put(new THREE.BoxGeometry(gw - 1, 0.6, 0.9), woodM, [0, gy + 0.5, gz + 0.3]);
    for (const [tx, tw, th] of [[-gw / 2 + 1.0, 1.3, 4.4], [0, 2.2, 5.4], [gw / 2 - 1.0, 1.3, 4.4]]) { const n = Math.round(tw / 0.22); B.put(new THREE.BoxGeometry(tw + 0.3, 0.3, 0.5), woodM, [tx, gy + 0.95, gz + 0.35]);
      for (let k = 0; k < n; k++) { const u = k / (n - 1), h = th * (0.6 + 0.4 * Math.sin(u * Math.PI)); B.put(new THREE.CylinderGeometry(0.085, 0.085, h, 10), pipeM, [tx - tw / 2 + u * tw, gy + 1.1 + h / 2, gz + 0.35]); B.put(new THREE.ConeGeometry(0.085, 0.18, 10), pipeM, [tx - tw / 2 + u * tw, gy + 1.0, gz + 0.35], [Math.PI, 0, 0]); }
      B.put(new THREE.BoxGeometry(tw + 0.3, 0.25, 0.5), woodM, [tx, gy + 1.15 + th + 0.1, gz + 0.35]); } }
  // 문 위 상인방(벽 높이까지)
  B.put(new THREE.BoxGeometry(2.4, WH - 3.2, 0.2), stoneM, [0, 3.2 + (WH - 3.2) / 2, D / 2]);
  // ── 봉헌 초 받침(왼쪽 통로) ──
  { const vx = -(xc + (W / 2 - xc) / 2) , vz = cz[1] - 0.2, rackM = SM('#3a2a20', { metalness: 0.4, roughness: 0.5 });
    for (let r = 0; r < 3; r++) { B.put(new THREE.BoxGeometry(0.6 + r * 0.0, 0.08, 1.8), rackM, [vx, 0.75 + r * 0.22, vz - r * 0.0], [0, 0, 0]); for (let k = 0; k < 9; k++) { const cx = vx - 0.18 + (k % 3) * 0.18, czz = vz - 0.75 + Math.floor(k / 3) * 0.75 + (r * 0.12); B.put(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 6), SM('#c8342e'), [cx, 0.85 + r * 0.22, czz]); B.put(new THREE.SphereGeometry(0.018, 5, 4), flameM, [cx, 0.95 + r * 0.22, czz], [0, 0, 0], [1, 1.8, 1]); flames.push([cx, 0.96 + r * 0.22, czz, '#ff9a50']); } }
    B.put(new THREE.BoxGeometry(0.7, 0.75, 1.9), rackM, [vx, 0.37, vz]); const p = L(vx, vz); MCOLL.push({ x: p.x, z: p.z, hw: 0.4, hd: 1.0, rot: H.rot }); }
  B.done(false);
  glowPoints(I, flames, 0.5, glowTex);
  // 긴 의자(제단을 바라본다)
  const len = Math.min(3.4, xc - 1.4), pz0 = sz0 + sD + 1.2, rows = Math.max(3, Math.floor((D / 2 - 2.6 - pz0) / 1.3) + 1);
  for (let r = 0; r < rows; r++) for (const sd of [-1, 1]) { const lz = pz0 + r * 1.3, lx = sd * (0.95 + len / 2), p = L(lx, lz); pew(p.x, p.z, H.rot + Math.PI, len, H.zone); }
  // 빛: 제단(금빛) + 회중석(따뜻)
  const l1 = new THREE.PointLight('#ffd49a', 40, 20, 1.5); l1.position.set(0, 4.2, sz0 + 4.2); I.add(l1);
  const l2 = new THREE.PointLight('#ffe2b8', 26, 26, 1.4); l2.position.set(0, 6.0, cz[3]); I.add(l2);
  ticks.push(dust(I, xc * 2, D, 9, glowTex));
  ticks.push((t) => { l1.intensity = 40 + Math.sin(t * 7.3) * 1.5 + Math.sin(t * 13.1) * 1; });
  return { tick: (t) => ticks.forEach((f) => f(t)) };
}

// ═════════ 예배당: 나무 트러스 박공 천장 + 빛의 십자가 ═════════
export function buildChapel(H, W, D, ctx) {
  const { pew, MCOLL, L, glowTex, tex } = ctx, I = H.inner, B = new Batch(I), WH = H.style.WH, ticks = [];
  const ridge = WH + W / 2 * 0.62, beamM = SM('#4a3222', { map: tex('assets/tex/oak_wood_planks_diff.jpg', 1), roughness: 0.6 }), ceilM = SM('#e2bf94', { map: tex('assets/tex/oak_wood_planks_diff.jpg', 3), roughness: 0.7, side: THREE.DoubleSide });
  const plasterM = H.style.wallM, darkWoodM = SM('#3a281c', { map: tex('assets/tex/oak_wood_planks_diff.jpg', 2), roughness: 0.55 }), goldM = SM('#d8b26a', { metalness: 0.8, roughness: 0.3 });
  // 지붕(박공) 속 나무판
  { const g = sweep([[-W / 2 - 0.1, WH], [0, ridge], [W / 2 + 0.1, WH]], -D / 2, D / 2, 3, 3); const m = new THREE.Mesh(g, ceilM); m.castShadow = true; m.receiveShadow = true; I.add(m); }
  // 양 끝 박공 벽
  for (const end of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-W / 2, WH - 0.01); sh.lineTo(0, ridge); sh.lineTo(W / 2, WH - 0.01); sh.closePath(); const g = new THREE.ShapeGeometry(sh); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: end < 0 ? '#3a281c' : '#f3eee4', roughness: 0.9, side: THREE.DoubleSide })); m.position.z = end * (D / 2 - 0.1); m.castShadow = true; I.add(m); }
  // 트러스(서까래 + 깃보 + 아치 버팀)
  const nt = Math.max(4, Math.round(D / 2.4)), tz = [...Array(nt)].map((_, i) => -D / 2 + 0.9 + i * (D - 1.8) / (nt - 1)), slope = Math.atan2(ridge - WH, W / 2), rl = Math.hypot(W / 2, ridge - WH), collarY = WH + (ridge - WH) * 0.55;
  for (const z of tz) { for (const sx of [-1, 1]) { B.put(new THREE.BoxGeometry(rl, 0.34, 0.24), beamM, [sx * W / 4, (WH + ridge) / 2 - 0.22, z], [0, 0, -sx * slope]);
      B.put(new THREE.BoxGeometry(0.28, WH, 0.3), beamM, [sx * (W / 2 - 0.16), WH / 2, z]);
      // 곡선 버팀: 벽 기둥에서 깃보 끝까지
      const cxp = sx * (W / 2 - 0.2), cx2 = sx * (W / 2) * 0.45, pts = []; for (let t = 0; t <= 10; t++) { const u = t / 10; pts.push(V(cxp + (cx2 - cxp) * Math.sin(u * Math.PI / 2), WH - 1.8 + (collarY - WH + 1.8) * (1 - Math.cos(u * Math.PI / 2)), z)); } B.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.12, 6), beamM); }
    B.put(new THREE.BoxGeometry(W * 0.9 * (1 - (collarY - WH) / (ridge - WH)) + 0.2, 0.26, 0.22), beamM, [0, collarY, z]); B.put(new THREE.BoxGeometry(0.2, ridge - collarY - 0.2, 0.2), beamM, [0, (ridge + collarY) / 2 - 0.1, z]); }
  B.put(new THREE.BoxGeometry(0.3, 0.3, D), beamM, [0, ridge - 0.25, 0]); for (const sx of [-1, 1]) B.put(new THREE.BoxGeometry(0.3, 0.3, D), beamM, [sx * (W / 2 - 0.2), WH - 0.1, 0]);
  // 징두리(나무 판벽)
  for (const sx of [-1, 1]) B.put(new THREE.BoxGeometry(0.06, 1.1, D - 0.3), darkWoodM, [sx * (W / 2 - 0.13), 0.55, 0]);
  // 제단 벽: 짙은 나무 + 빛의 십자가
  const az = -D / 2;
  B.put(new THREE.BoxGeometry(W - 0.3, WH, 0.1), darkWoodM, [0, WH / 2, az + 0.16]);
  for (let k = -8; k <= 8; k++) B.put(new THREE.BoxGeometry(0.05, WH, 0.06), beamM, [k * (W - 0.6) / 17, WH / 2, az + 0.22]);
  const crossM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.12, 1.0, 0.8), fog: false }), cy = Math.min(4.2, WH * 0.62), ch = Math.min(5.4, WH * 0.86);
  B.put(new THREE.BoxGeometry(0.42, ch, 0.04), crossM, [0, cy, az + 0.27]); B.put(new THREE.BoxGeometry(2.6, 0.42, 0.04), crossM, [0, cy + ch * 0.16, az + 0.27]);
  { const halo = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 6.2), addM(softTex, '#ffd9a0', 0.2)); halo.position.set(0, cy + 0.3, az + 0.3); I.add(halo); }
  lightShaft(I, V(0, cy + 0.4, az + 0.3), V(0, 0.1, az + 6.5), 1.6, '#fff0d0', 0.045);
  // 옆 창(좁고 긴 호박색 유리) + 빛줄기
  const amber = cvTex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff3d6'); g.addColorStop(0.5, '#ffd99a'); g.addColorStop(1, '#f6bf78'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#5a3c26'; for (let y = 0; y < h; y += 42) x.fillRect(0, y, w, 3); x.fillRect(0, 0, 4, h); x.fillRect(w - 4, 0, 4, h); });
  const amberM = glassM(amber, 1.5), nw = Math.max(3, Math.round(D / 3.2));
  for (const sx of [-1, 1]) for (let k = 0; k < nw; k++) { const z = -D / 2 + 2.6 + k * (D - 4.4) / (nw - 1); const g = new THREE.PlaneGeometry(0.55, 3.8); g.rotateY(-sx * Math.PI / 2); g.translate(sx * (W / 2 - 0.14), 3.3, z); B.put(g, amberM); B.put(new THREE.BoxGeometry(0.1, 4.0, 0.75), beamM, [sx * (W / 2 - 0.18), 3.3, z]);
    if (sx < 0) { const to = V(-W / 2 + 4.2, 0.05, z + 1.6); lightShaft(I, V(sx * (W / 2 - 0.2), 4.0, z), to, 0.9, '#ffe0b0', 0.1); floorPatch(I, softTex, to.x - 0.3, to.z, 0.9, 2.8, 0.22, 0.5); } }
  // 펜던트 등(두 줄)
  const glows = [], globeM = new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffd59a', emissiveIntensity: 1.6, roughness: 0.3 }), cordM = SM('#222222');
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const z = -D / 2 + 3.6 + k * (D - 5.4) / 3, x = sx * 3.4, yTop = WH + (ridge - WH) * (1 - Math.abs(x) / (W / 2)) - 0.3, y = 4.5;
    B.put(new THREE.CylinderGeometry(0.01, 0.01, yTop - y, 4), cordM, [x, (yTop + y) / 2, z]); B.put(new THREE.CylinderGeometry(0.07, 0.12, 0.1, 10), goldM, [x, y + 0.22, z]); B.put(new THREE.SphereGeometry(0.2, 14, 10), globeM, [x, y, z]); glows.push([x, y, z, '#ffd8a0']); }
  // 강단(한 단 높게) + 성찬상 + 성경 + 강대상 + 피아노 + 꽃
  const pD = 3.2, pW = Math.min(10, W - 3);
  B.put(new THREE.BoxGeometry(pW, 0.28, pD), SM('#9b7350', { map: tex('assets/tex/oak_wood_planks_diff.jpg', 2), roughness: 0.45 }), [0, 0.14, az + pD / 2]); B.put(new THREE.BoxGeometry(pW * 0.6, 0.14, 0.4), SM('#9b7350', { roughness: 0.5 }), [0, 0.07, az + pD + 0.2]);
  const tz2 = az + 1.6; B.put(new THREE.BoxGeometry(2.2, 0.85, 0.9), darkWoodM, [0, 0.28 + 0.42, tz2]); B.put(new THREE.BoxGeometry(2.3, 0.06, 1.0), darkWoodM, [0, 0.28 + 0.87, tz2]); B.put(new THREE.BoxGeometry(0.5, 0.02, 1.05), SM('#fbfaf5'), [0, 0.28 + 0.91, tz2]); B.put(new THREE.BoxGeometry(0.5, 0.9, 0.02), SM('#fbfaf5'), [0, 0.28 + 0.46, tz2 + 0.51]);
  B.put(new THREE.BoxGeometry(0.26, 0.04, 0.36), SM('#5a1e1e'), [0.55, 0.28 + 0.93, tz2], [0, 0.2, 0]); B.put(new THREE.BoxGeometry(0.24, 0.03, 0.34), SM('#f5efe0'), [0.55, 0.28 + 0.96, tz2], [0, 0.2, 0]);
  for (const sx of [-1, 1]) { B.put(new THREE.CylinderGeometry(0.04, 0.07, 0.3, 8), goldM, [sx * 0.8, 0.28 + 1.05, tz2 - 0.2]); B.put(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8), SM('#fbf6ea'), [sx * 0.8, 0.28 + 1.34, tz2 - 0.2]); B.put(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffd27a' }), [sx * 0.8, 0.28 + 1.52, tz2 - 0.2], [0, 0, 0], [1, 1.8, 1]); glows.push([sx * 0.8, 0.28 + 1.53, tz2 - 0.2, '#ffc070']); }
  // 강대상
  { const x = -3.0, z = az + 2.3; B.put(new THREE.CylinderGeometry(0.42, 0.55, 1.1, 8), darkWoodM, [x, 0.28 + 0.55, z]); B.put(new THREE.BoxGeometry(0.9, 0.06, 0.6), darkWoodM, [x, 0.28 + 1.18, z], [-0.35, 0.3, 0]); B.put(new THREE.BoxGeometry(0.2, 0.5, 0.02), goldM, [x + 0.1, 0.28 + 0.7, z + 0.48], [0, 0.3, 0]); }
  // 그랜드 피아노
  { const x = Math.min(4.6, pW / 2 - 1.2), z = az + 1.7, pianoM = SM('#0d0c0f', { roughness: 0.15, metalness: 0.2 }), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.5, 0); sh.lineTo(1.5, 0.5); sh.bezierCurveTo(1.5, 1.0, 1.0, 1.1, 0.8, 1.6); sh.bezierCurveTo(0.6, 2.0, 0.2, 2.0, 0, 1.9); sh.closePath();
    const body = new THREE.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: false }); body.rotateX(-Math.PI / 2); body.translate(-0.75, 0.62, 0.95); body.rotateY(0.5); body.translate(x, 0.28, z); B.put(body, pianoM);
    const lid = new THREE.ShapeGeometry(sh); lid.rotateX(-Math.PI / 2); lid.translate(-0.75, 0, 0.95); lid.rotateZ(0.5); lid.rotateY(0.5); lid.translate(x, 1.24, z); B.put(lid, pianoM);
    for (const [lx, lz] of [[-0.6, 0.8], [0.6, 0.8], [-0.4, -0.7]]) B.put(new THREE.CylinderGeometry(0.05, 0.04, 0.62, 6), pianoM, [x + lx * Math.cos(0.5) + lz * Math.sin(0.5), 0.28 + 0.31, z - lx * Math.sin(0.5) + lz * Math.cos(0.5)]);
    B.put(new THREE.BoxGeometry(1.4, 0.06, 0.18), SM('#f4f1ea'), [x + 0.95 * Math.sin(0.5), 0.28 + 0.92, z + 0.95 * Math.cos(0.5)], [0, 0.5, 0]); }
  // 흰 꽃 장식(양옆)
  for (const sx of [-1, 1]) { const x = sx * 1.9, z = az + 0.9; B.put(new THREE.CylinderGeometry(0.16, 0.22, 1.0, 10), goldM, [x, 0.28 + 0.5, z]);
    for (let k = 0; k < 26; k++) { const a = rnd() * 6.28, r = rnd() * 0.45, y = 1.35 + rnd() * 0.75 - r * 0.6; B.put(new THREE.SphereGeometry(0.1, 7, 5), SM(['#ffffff', '#fff4e4', '#f6eef2', '#eef3e4'][k % 4]), [x + Math.cos(a) * r, 0.28 + y, z + Math.sin(a) * r * 0.6]); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; B.put(new THREE.SphereGeometry(0.12, 5, 4), SM('#5f7f4a'), [x + Math.cos(a) * 0.48, 0.28 + 1.3, z + Math.sin(a) * 0.3], [0, a, 0.6], [1.6, 0.3, 0.7]); } }
  MCOLL.push((() => { const p = L(0, az + pD / 2); return { x: p.x, z: p.z, hw: pW / 2, hd: pD / 2 + 0.1, rot: H.rot }; })());
  // 문 쪽 벽: 상인방 + 판벽 + 둥근 창(호박색)
  B.put(new THREE.BoxGeometry(2.4, WH - 3.0, 0.2), plasterM, [0, 3.0 + (WH - 3.0) / 2, D / 2]);
  B.put(new THREE.BoxGeometry(W - 0.4, 1.1, 0.06), darkWoodM, [0, 0.55, D / 2 - 0.13]); B.put(new THREE.BoxGeometry(2.8, 0.3, 0.14), beamM, [0, 3.15, D / 2 - 0.15]); for (const sx of [-1, 1]) B.put(new THREE.BoxGeometry(0.22, 3.2, 0.14), beamM, [sx * 1.3, 1.6, D / 2 - 0.15]);
  { const rw = cvTex(256, 256, (x, w) => { const c = w / 2; const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, '#fff3d6'); g.addColorStop(1, '#f0b870'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.strokeStyle = '#4a3222'; x.lineWidth = 8; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); x.stroke(); } x.beginPath(); x.arc(c, c, c * 0.35, 0, 7); x.stroke(); x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.arc(c, c, c - 2, 0, 7); x.fill(); });
    const ry = Math.min(WH + 1.6, (WH + ridge) / 2), r = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), glassM(rw, 1.4)); r.position.set(0, ry, D / 2 - 0.14); r.rotation.y = Math.PI; I.add(r); B.put(new THREE.TorusGeometry(1.25, 0.1, 8, 40), beamM, [0, ry, D / 2 - 0.18]); }
  B.done(false); glowPoints(I, glows, 0.7, glowTex);
  // 붉은 길 + 긴 의자
  { const r = new THREE.Mesh(new THREE.PlaneGeometry(1.3, D - pD - 1.0), SM('#8a2a30', { roughness: 1 })); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.065, az + pD + (D - pD - 1.0) / 2); r.receiveShadow = true; I.add(r); }
  const len = Math.min(3.4, W / 2 - 1.6), pz0 = az + pD + 1.2, rows = Math.max(3, Math.floor((D / 2 - 1.8 - pz0) / 1.3) + 1);
  for (let r = 0; r < rows; r++) for (const sd of [-1, 1]) { const lz = pz0 + r * 1.3, lx = sd * (0.9 + len / 2), p = L(lx, lz); pew(p.x, p.z, H.rot + Math.PI, len, H.zone); }
  const l1 = new THREE.PointLight('#fff0d6', 30, 16, 1.5); l1.position.set(0, cy, az + 2.6); I.add(l1);
  const l2 = new THREE.PointLight('#ffdcb0', 30, 22, 1.3); l2.position.set(0, 5.2, az + D * 0.6); I.add(l2);
  ticks.push(dust(I, W, D, 6, glowTex, 120));
  return { tick: (t) => ticks.forEach((f) => f(t)) };
}

// ═════════ 법당: 단청 우물천장 + 금빛 삼존불 + 연등 ═════════
const DC = { green: '#2f7a5c', teal: '#3f8f8a', red: '#b2382c', blue: '#2a4f8f', gold: '#e2b047', white: '#f7f0e0', pink: '#e79aa8', dark: '#1f2a24' };
const cofferTex = () => cvTex(256, 256, (x, w) => { x.fillStyle = DC.green; x.fillRect(0, 0, w, w); x.fillStyle = DC.dark; x.fillRect(0, 0, w, 6); x.fillRect(0, 0, 6, w);
  x.fillStyle = DC.red; x.fillRect(22, 22, w - 44, w - 44); x.fillStyle = DC.blue; x.fillRect(34, 34, w - 68, w - 68); x.strokeStyle = DC.white; x.lineWidth = 3; x.strokeRect(30, 30, w - 60, w - 60);
  const c = w / 2; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; x.fillStyle = k % 2 ? DC.pink : DC.white; x.beginPath(); x.ellipse(c + Math.cos(a) * 34, c + Math.sin(a) * 34, 30, 14, a, 0, 7); x.fill(); x.strokeStyle = DC.red; x.lineWidth = 2; x.stroke(); }
  x.fillStyle = DC.gold; x.beginPath(); x.arc(c, c, 20, 0, 7); x.fill(); x.fillStyle = DC.red; x.beginPath(); x.arc(c, c, 8, 0, 7); x.fill();
  for (const [px, py] of [[22, 22], [w - 22, 22], [22, w - 22], [w - 22, w - 22]]) { x.fillStyle = DC.gold; x.beginPath(); x.arc(px, py, 10, 0, 7); x.fill(); } }, [1, 1]);
const bandTex = () => cvTex(512, 128, (x, w, h) => { x.fillStyle = DC.green; x.fillRect(0, 0, w, h); x.fillStyle = DC.teal; x.fillRect(0, 10, w, 18); x.fillRect(0, h - 28, w, 18);
  for (let i = 0; i < 4; i++) { const cx = 64 + i * 128; x.fillStyle = DC.red; x.beginPath(); x.ellipse(cx, h / 2, 46, 34, 0, 0, 7); x.fill(); x.fillStyle = DC.white; x.beginPath(); x.ellipse(cx, h / 2, 34, 24, 0, 0, 7); x.fill(); x.fillStyle = DC.blue; x.beginPath(); x.ellipse(cx, h / 2, 22, 15, 0, 0, 7); x.fill(); x.fillStyle = DC.gold; x.beginPath(); x.arc(cx, h / 2, 7, 0, 7); x.fill(); }
  x.fillStyle = DC.white; for (let i = 0; i < w; i += 16) { x.fillRect(i, 4, 8, 4); x.fillRect(i, h - 8, 8, 4); } }, [1, 1]);
const latticeTex = () => cvTex(128, 256, (x, w, h) => { x.fillStyle = '#ffe9bd'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7a4a2c'; x.lineWidth = 5;
  for (let i = -h; i < w + h; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); }
  x.fillStyle = '#d86a5a'; for (let j = 11; j < h; j += 22) for (let i = 0; i < w; i += 22) { x.beginPath(); x.arc(i + (j / 22 % 2 ? 11 : 0), j, 4, 0, 7); x.fill(); }
  x.lineWidth = 10; x.strokeRect(0, 0, w, h); x.fillStyle = '#7a4a2c'; x.fillRect(0, h * 0.62, w, 8); });
const muralTex = () => cvTex(1024, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#cfe0d6'); g.addColorStop(1, '#f2e6cc'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const cx = rnd() * w, cy = 40 + rnd() * (h - 90); x.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(cx + k * 22 - 44, cy + Math.sin(k) * 8, 18 + rnd() * 10, 0, 7); x.fill(); } x.strokeStyle = 'rgba(90,140,150,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(cx - 40, cy + 4, 12, 0.5, 4); x.stroke(); }
  for (let i = 0; i < 7; i++) { const cx = 70 + i * 140, cy = h - 40; for (let k = 0; k < 7; k++) { const a = -Math.PI + k / 6 * Math.PI; x.fillStyle = k % 2 ? '#f0a7b4' : '#f7cdd4'; x.beginPath(); x.ellipse(cx + Math.cos(a) * 18, cy + Math.sin(a) * 14, 14, 7, a, 0, 7); x.fill(); } }
  x.fillStyle = DC.green; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10); });
const backdropTex = () => cvTex(1024, 768, (x, w, h) => { x.fillStyle = '#7c1e1a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(226,176,71,${0.25 + rnd() * 0.3})`; x.lineWidth = 3; const cx = rnd() * w, cy = rnd() * h; x.beginPath(); for (let k = 0; k < 3; k++) x.arc(cx + k * 18, cy, 14 - k * 3, Math.PI, 0); x.stroke(); }
  // 줄지어 앉은 작은 성중(둥근 광배만)
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { if (i > 2 && i < 6 && r < 3) continue; const cx = 60 + i * 113, cy = 120 + r * 200; x.fillStyle = 'rgba(226,176,71,.55)'; x.beginPath(); x.arc(cx, cy, 34, 0, 7); x.fill(); x.fillStyle = ['#2f7a5c', '#2a4f8f', '#b2382c'][(i + r) % 3]; x.beginPath(); x.arc(cx, cy, 26, 0, 7); x.fill(); x.fillStyle = '#e8c27a'; x.beginPath(); x.arc(cx, cy - 2, 11, 0, 7); x.fill(); x.beginPath(); x.ellipse(cx, cy + 40, 22, 26, 0, Math.PI, 0); x.fill(); }
  x.strokeStyle = DC.gold; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); x.strokeStyle = DC.green; x.lineWidth = 6; x.strokeRect(22, 22, w - 44, h - 44); });
const haloTex = () => cvTex(512, 768, (x, w, h) => { const cx = w / 2, cy = h * 0.6; x.clearRect(0, 0, w, h);
  // 불꽃 테두리
  x.fillStyle = '#c9472c'; x.beginPath(); x.moveTo(cx, 4); x.bezierCurveTo(w + 40, h * 0.35, w * 0.96, h, cx, h); x.bezierCurveTo(w * 0.04, h, -40, h * 0.35, cx, 4); x.fill();
  x.fillStyle = '#e2b047'; x.beginPath(); x.moveTo(cx, 30); x.bezierCurveTo(w + 10, h * 0.36, w * 0.92, h - 16, cx, h - 16); x.bezierCurveTo(w * 0.08, h - 16, -10, h * 0.36, cx, 30); x.fill();
  for (let i = 0; i < 40; i++) { const t = i / 40, a = t * Math.PI * 2; x.fillStyle = i % 2 ? '#d35a2e' : '#f0c75a'; x.beginPath(); x.ellipse(cx + Math.sin(a) * w * 0.36, cy - Math.cos(a) * h * 0.42 + 20, 14, 26, a, 0, 7); x.fill(); }
  x.fillStyle = DC.green; x.beginPath(); x.ellipse(cx, cy, w * 0.34, h * 0.36, 0, 0, 7); x.fill();
  for (const [r, c] of [[0.3, DC.red], [0.26, DC.gold], [0.22, DC.blue], [0.17, '#f3d28a']]) { x.fillStyle = c; x.beginPath(); x.arc(cx, cy - h * 0.08, w * r, 0, 7); x.fill(); }
  x.fillStyle = DC.gold; x.beginPath(); x.arc(cx, h * 0.2, w * 0.14, 0, 7); x.fill(); x.fillStyle = DC.red; x.beginPath(); x.arc(cx, h * 0.2, w * 0.1, 0, 7); x.fill();
  for (let k = 0; k < 7; k++) { const a = -Math.PI * 0.95 + k / 6 * Math.PI * 0.9; x.fillStyle = 'rgba(255,240,200,.85)'; x.beginPath(); x.arc(cx + Math.cos(a) * w * 0.3, cy - h * 0.08 + Math.sin(a) * w * 0.3, 10, 0, 7); x.fill(); } });
// 앉은 부처님(금빛) — s배 크기, 땅(연꽃대좌 바닥)에서 위로
function buddha(B, gold, x0, y0, z0, s, crown, pink) {
  const P = (x, y, z) => [x0 + x * s, y0 + y * s, z0 + z * s], S = (a, b, c) => [a * s, b * s, c * s];
  // 연꽃 대좌
  B.put(new THREE.CylinderGeometry(0.95, 1.05, 0.25, 24), gold, P(0, 0.12, 0), [0, 0, 0], S(1, 1, 0.8));
  for (let r = 0; r < 2; r++) for (let k = 0; k < 16; k++) { const a = (k + r * 0.5) / 16 * Math.PI * 2; B.put(new THREE.SphereGeometry(0.22, 10, 8), r ? gold : pink, P(Math.cos(a) * (1.0 - r * 0.12), 0.3 + r * 0.14, Math.sin(a) * (0.82 - r * 0.1)), [r ? -0.5 : 0.6, -a + Math.PI / 2, 0], S(0.55, 0.3, 1.1)); }
  B.put(new THREE.CylinderGeometry(0.88, 0.95, 0.12, 24), gold, P(0, 0.48, 0), [0, 0, 0], S(1, 1, 0.78));
  // 결가부좌 다리·무릎·발
  B.put(new THREE.SphereGeometry(1, 20, 12), gold, P(0, 0.78, 0.08), [0, 0, 0], S(0.95, 0.3, 0.6)); for (const sx of [-1, 1]) { B.put(new THREE.SphereGeometry(0.28, 14, 10), gold, P(sx * 0.66, 0.74, 0.26), [0, 0, 0], S(1.1, 0.85, 1)); B.put(new THREE.SphereGeometry(0.13, 10, 8), gold, P(sx * 0.28, 0.98, 0.32), [0, sx * 0.6, 0], S(1.6, 0.5, 0.8)); }
  // 몸(옷자락 실루엣)
  const lp = [[0, 0], [0.56, 0], [0.6, 0.18], [0.58, 0.48], [0.62, 0.82], [0.66, 1.02], [0.52, 1.14], [0.22, 1.2], [0.14, 1.26], [0, 1.27]].map(([a, b]) => new THREE.Vector2(a, b));
  B.put(new THREE.LatheGeometry(lp, 28), gold, P(0, 0.88, 0), [0, 0, 0], S(1.12, 1, 0.68));
  // 오른쪽 어깨 드러난 가사 주름
  for (let k = 0; k < 4; k++) B.put(new THREE.TorusGeometry(0.55 - k * 0.02, 0.022, 6, 24, Math.PI * 0.9), gold, P(-0.06, 1.6 - k * 0.2, 0.02), [0.25, 0, -0.55], S(1.1, 1, 0.75));
  // 팔(위팔·아래팔)·손: 왼손은 배 앞, 오른손은 무릎 아래로(항마촉지인)
  for (const sx of [-1, 1]) B.put(new THREE.CapsuleGeometry(0.14, 0.62, 4, 10), gold, P(sx * 0.74, 1.55, 0.04), [0.1, 0, sx * 0.18]);
  B.put(new THREE.CapsuleGeometry(0.12, 0.5, 4, 10), gold, P(-0.45, 1.13, 0.3), [1.25, 0, 0.9]); B.put(new THREE.SphereGeometry(0.13, 10, 8), gold, P(-0.12, 1.06, 0.42), [0, 0, 0], S(1.3, 0.5, 1));
  B.put(new THREE.CapsuleGeometry(0.12, 0.5, 4, 10), gold, P(0.78, 1.1, 0.34), [0.7, 0, -0.15]); B.put(new THREE.SphereGeometry(0.12, 10, 8), gold, P(0.82, 0.86, 0.55), [0, 0, 0], S(0.8, 1.3, 0.6));
  // 목(삼도)·머리·귀·육계·나발·백호
  B.put(new THREE.CylinderGeometry(0.15, 0.18, 0.24, 14), gold, P(0, 2.22, 0)); for (let k = 0; k < 3; k++) B.put(new THREE.TorusGeometry(0.16 + k * 0.004, 0.012, 5, 18), gold, P(0, 2.15 + k * 0.06, 0), [Math.PI / 2, 0, 0]);
  B.put(new THREE.SphereGeometry(0.34, 24, 18), gold, P(0, 2.6, 0.02), [0, 0, 0], S(0.95, 1.12, 1)); B.put(new THREE.SphereGeometry(0.2, 16, 12), gold, P(0, 2.97, 0), [0, 0, 0], S(1, 0.9, 1));
  for (const sx of [-1, 1]) B.put(new THREE.CapsuleGeometry(0.06, 0.32, 4, 8), gold, P(sx * 0.33, 2.47, 0), [0, 0, sx * 0.08], S(0.7, 1, 1));
  B.put(new THREE.SphereGeometry(0.03, 6, 5), gold, P(0, 2.7, 0.34));
  if (crown) { B.put(new THREE.CylinderGeometry(0.3, 0.36, 0.26, 12, 1, true), gold, P(0, 2.95, 0)); for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; B.put(new THREE.ConeGeometry(0.09, 0.28, 6), gold, P(Math.sin(a) * 0.34, 3.18, Math.cos(a) * 0.3)); } }
  else for (let i = 0; i < 70; i++) { const u = rnd(), v = rnd() * 0.55, th = u * Math.PI * 2, ph = Math.acos(1 - v * 1.3); const onTop = i % 4 === 0, r = onTop ? 0.2 : 0.345, cy = onTop ? 2.97 : 2.62; B.put(new THREE.SphereGeometry(0.035, 5, 4), gold, P(Math.sin(ph) * Math.cos(th) * r, cy + Math.cos(ph) * r * (onTop ? 0.9 : 1.1), Math.sin(ph) * Math.sin(th) * r * (th > 0.3 && th < 2.8 && ph > 0.9 ? 0.2 : 1))); }
}
export function buildTemple(H, W, D, ctx) {
  const { MCOLL, L, glowTex, tex } = ctx, I = H.inner, B = new Batch(I), WH = H.style.WH, ticks = [];
  const goldM = SM('#e7b955', { metalness: 0.9, roughness: 0.28, emissive: '#4a3008', emissiveIntensity: 0.3 }), redM = SM('#7e2a1f', { roughness: 0.55 }), greenM = SM(DC.green, { roughness: 0.7 }), pinkM = SM('#f1b9c3', { roughness: 0.6 });
  const xc = Math.min(5.6, W / 2 - 2.6), ch = WH + 1.3; // 가운데 천장이 한 단 높다
  // ── 우물천장(단청) ──
  const cof = cofferTex(), cofSide = cofferTex(); cof.repeat.set(xc * 2 / 1.3, D / 1.3); cofSide.repeat.set((W / 2 - xc) / 1.3, D / 1.3);
  { const c = new THREE.Mesh(new THREE.PlaneGeometry(xc * 2, D), SM('#ffffff', { map: cof, roughness: 0.85 })); c.rotation.x = Math.PI / 2; c.position.y = ch; c.castShadow = true; I.add(c); }
  for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(W / 2 - xc, D), SM('#ffffff', { map: cofSide, roughness: 0.85 })); c.rotation.x = Math.PI / 2; c.position.set(sx * (xc + (W / 2 - xc) / 2), WH, 0); c.castShadow = true; I.add(c);
    const bt = bandTex(); bt.repeat.set(D / 3, 1); const f = new THREE.Mesh(new THREE.PlaneGeometry(D, ch - WH), SM('#ffffff', { map: bt, side: THREE.DoubleSide })); f.rotation.y = Math.PI / 2; f.position.set(sx * xc, (WH + ch) / 2, 0); I.add(f); }
  { const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.2, D + 0.4), SM('#3a2a20')); roof.position.y = ch + 0.15; roof.castShadow = true; I.add(roof); } // 바깥 빛 막기
  // ── 기둥(두 줄) + 공포 + 대들보(단청) ──
  const nz = 5, cz = [...Array(nz)].map((_, i) => -D / 2 + 3.4 + i * (D - 5.4) / (nz - 1)), band = new THREE.MeshStandardMaterial({ map: (() => { const t = bandTex(); t.repeat.set(1, 1); return t; })(), roughness: 0.7 });
  for (const sx of [-1, 1]) for (const z of cz) { const x = sx * xc;
    B.put(new THREE.CylinderGeometry(0.5, 0.56, 0.32, 10), SM('#9a8b78', { map: tex('assets/tex/granite_grey.webp', 1) }), [x, 0.16, z]); B.put(new THREE.CylinderGeometry(0.31, 0.34, WH - 0.9, 18), redM, [x, (WH - 0.9) / 2 + 0.3, z]);
    B.put(new THREE.CylinderGeometry(0.315, 0.315, 0.7, 18), band, [x, WH - 0.4, z]);
    for (let k = 0; k < 3; k++) { B.put(new THREE.BoxGeometry(0.7 + k * 0.35, 0.2, 0.5), greenM, [x, WH - 0.02 + k * 0.22, z]); for (const e of [-1, 1]) B.put(new THREE.BoxGeometry(0.16, 0.16, 0.52), SM(DC.red), [x + e * (0.35 + k * 0.175), WH + k * 0.22, z]); }
    const p = L(x, z); MCOLL.push({ x: p.x, z: p.z, r: 0.5 }); }
  for (const z of cz) { const bt = bandTex(); bt.repeat.set(3, 1); B.put(new THREE.BoxGeometry(xc * 2, 0.55, 0.42), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.7 }), [0, ch - 0.3, z]); }
  for (const sx of [-1, 1]) B.put(new THREE.BoxGeometry(0.42, 0.5, D), new THREE.MeshStandardMaterial({ map: (() => { const t = bandTex(); t.repeat.set(D / 3, 1); return t; })(), roughness: 0.7 }), [sx * xc, WH + 0.62, 0]);
  // ── 옆벽: 꽃살문(뒤에서 빛) + 위 벽화 ──
  const lat = latticeTex(), latM = glassM(lat, 1.2), mur = muralTex(); mur.wrapS = THREE.RepeatWrapping; mur.repeat.set(D / 10, 1); const murM = SM('#ffffff', { map: mur, roughness: 0.9, side: THREE.DoubleSide });
  for (const sx of [-1, 1]) { const nd = Math.max(4, Math.floor((D - 3) / 1.35));
    for (let k = 0; k < nd; k++) { const z = -D / 2 + 2.2 + k * (D - 3.6) / (nd - 1); const g = new THREE.PlaneGeometry(1.15, 2.6); g.rotateY(-sx * Math.PI / 2); g.translate(sx * (W / 2 - 0.12), 1.55, z); B.put(g, latM); B.put(new THREE.BoxGeometry(0.12, 2.8, 0.12), redM, [sx * (W / 2 - 0.16), 1.55, z - 0.64]); }
    B.put(new THREE.BoxGeometry(0.14, 0.18, D - 0.4), redM, [sx * (W / 2 - 0.16), 2.95, 0]); B.put(new THREE.BoxGeometry(0.14, 0.25, D - 0.4), redM, [sx * (W / 2 - 0.16), 0.12, 0]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.4, WH - 3.2), murM); m.rotation.y = -sx * Math.PI / 2; m.position.set(sx * (W / 2 - 0.12), 3.1 + (WH - 3.2) / 2, 0); I.add(m);
    if (sx > 0) for (let k = 0; k < 3; k++) { const z = -D / 2 + 4 + k * 4.2, to = V(1.2, 0.05, z + 1.4); lightShaft(I, V(W / 2 - 0.2, 2.4, z), to, 1.1, '#ffe2b0', 0.07); floorPatch(I, lat, to.x + 2.4, to.z, 1.2, 2.6, 0.16, 1.2); } }
  // ── 수미단(3단) + 후불탱화 + 광배 + 삼존불 ──
  const az = -D / 2, pD = 3.4, pW = W - 1.6, sTop = 1.25;
  B.put(new THREE.BoxGeometry(pW, 0.45, pD), redM, [0, 0.225, az + pD / 2]); B.put(new THREE.BoxGeometry(pW - 0.4, 0.5, pD - 0.4), greenM, [0, 0.7, az + pD / 2 - 0.1]); B.put(new THREE.BoxGeometry(pW - 0.2, 0.1, pD - 0.3), goldM, [0, sTop - 0.03, az + pD / 2 - 0.1]);
  { const pt = cvTex(512, 64, (x, w, h) => { x.fillStyle = DC.green; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const cx = 32 + i * 64; x.fillStyle = DC.gold; x.fillRect(cx - 26, 8, 52, h - 16); x.fillStyle = DC.red; x.beginPath(); x.arc(cx, h / 2, 16, 0, 7); x.fill(); x.fillStyle = DC.white; x.beginPath(); x.arc(cx, h / 2, 7, 0, 7); x.fill(); } }); pt.wrapS = THREE.RepeatWrapping; pt.repeat.set(pW / 4, 1);
    B.put(new THREE.PlaneGeometry(pW - 0.5, 0.42), SM('#ffffff', { map: pt }), [0, 0.7, az + pD - 0.29]); }
  B.put(new THREE.PlaneGeometry(pW - 0.4, WH - sTop - 0.3), SM('#ffffff', { map: backdropTex(), roughness: 0.9 }), [0, sTop + (WH - sTop - 0.3) / 2, az + 0.14]);
  const haloM = new THREE.MeshStandardMaterial({ map: haloTex(), transparent: true, alphaTest: 0.05, roughness: 0.5, metalness: 0.3, emissive: '#3a2608', emissiveIntensity: 0.4, side: THREE.DoubleSide });
  const bs = Math.min(1.55, (WH - sTop - 1.2) / 3.25), bz = az + 1.5;
  { const hw = 3.0 * bs, hh = 4.4 * bs, g = new THREE.PlaneGeometry(hw, hh); g.translate(0, sTop + 0.5 * bs + hh / 2, az + 0.32); I.add(new THREE.Mesh(g, haloM)); }
  buddha(B, goldM, 0, sTop, bz, bs, false, pinkM);
  for (const sx of [-1, 1]) { const s2 = bs * 0.7, x = sx * Math.min(3.9, pW / 2 - 1.6); const g = new THREE.PlaneGeometry(3.0 * s2, 4.4 * s2); g.translate(x, sTop + 0.5 * s2 + 2.2 * s2, az + 0.3); I.add(new THREE.Mesh(g, haloM)); buddha(B, goldM, x, sTop, bz + 0.2, s2, true, pinkM); }
  // 닫집(부처님 위 금빛 집)
  { const y = ch - 0.25, dz = bz; for (let k = 0; k < 3; k++) { B.put(new THREE.BoxGeometry(3.6 - k * 0.5, 0.28, 2.2 - k * 0.3), k % 2 ? greenM : goldM, [0, y - k * 0.3, dz]); for (let j = 0; j < 9; j++) B.put(new THREE.BoxGeometry(0.12, 0.16, 0.12), SM(DC.red), [-1.7 + k * 0.25 + j * (3.4 - k * 0.5) / 8, y - k * 0.3 - 0.2, dz + 1.1 - k * 0.15]); }
    for (let j = 0; j < 7; j++) { B.put(new THREE.ConeGeometry(0.06, 0.4, 6), goldM, [-1.2 + j * 0.4, y - 1.05, dz + 0.9], [Math.PI, 0, 0]); B.put(new THREE.SphereGeometry(0.06, 6, 5), SM(DC.red), [-1.2 + j * 0.4, y - 1.3, dz + 0.9]); } }
  // 공양: 촛대·꽃·과일(복숭아 빛 구슬)
  const glows = [], flameM = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
  for (const sx of [-1, 1]) { const x = sx * 1.4, z = az + pD - 0.5; B.put(new THREE.CylinderGeometry(0.12, 0.18, 0.5, 10), goldM, [x, sTop + 0.25, z]); B.put(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 10), SM('#fff4dc'), [x, sTop + 0.75, z]); B.put(new THREE.SphereGeometry(0.04, 6, 5), flameM, [x, sTop + 1.05, z], [0, 0, 0], [1, 1.8, 1]); glows.push([x, sTop + 1.07, z, '#ffc070']);
    B.put(new THREE.CylinderGeometry(0.22, 0.14, 0.5, 10), SM('#3d6b5a'), [sx * 2.4, sTop + 0.25, z]); for (let k = 0; k < 14; k++) { const a = rnd() * 6.28, r = rnd() * 0.35; B.put(new THREE.SphereGeometry(0.1, 7, 5), SM(['#f7d36b', '#ffffff', '#f2a3b3'][k % 3]), [sx * 2.4 + Math.cos(a) * r, sTop + 0.65 + rnd() * 0.35, z + Math.sin(a) * r * 0.6]); }
    B.put(new THREE.CylinderGeometry(0.28, 0.2, 0.1, 12), goldM, [sx * 0.6, sTop + 0.05, z]); for (let k = 0; k < 5; k++) B.put(new THREE.SphereGeometry(0.1, 8, 6), SM('#f1a36a', { roughness: 0.5 }), [sx * 0.6 + (k % 3 - 1) * 0.12, sTop + 0.18 + (k > 2 ? 0.12 : 0), z + (k > 2 ? 0 : 0.05)]); }
  MCOLL.push((() => { const p = L(0, az + pD / 2); return { x: p.x, z: p.z, hw: pW / 2, hd: pD / 2 + 0.1, rot: H.rot }; })());
  // 향탁(향로·촛대) — 향 올리기
  { const z = az + pD + 1.1; B.put(new THREE.BoxGeometry(1.8, 0.82, 0.7), SM('#5b2b22', { roughness: 0.5 }), [0, 0.41, z]); B.put(new THREE.BoxGeometry(1.9, 0.06, 0.8), goldM, [0, 0.84, z]);
    B.put(new THREE.CylinderGeometry(0.2, 0.15, 0.2, 14), SM('#6b5a44', { metalness: 0.6, roughness: 0.4 }), [0, 0.97, z]); for (let k = 0; k < 3; k++) B.put(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4), SM('#6b4a2e'), [-0.05 + k * 0.05, 1.2, z]);
    for (const sx of [-0.65, 0.65]) { B.put(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), SM('#fff6e0'), [sx, 0.98, z]); B.put(new THREE.SphereGeometry(0.03, 6, 5), flameM, [sx, 1.12, z], [0, 0, 0], [1, 1.8, 1]); glows.push([sx, 1.13, z, '#ffcf7a']); }
    const p = L(0, z); MCOLL.push({ x: p.x, z: p.z, hw: 0.95, hd: 0.4, rot: H.rot });
    const smoke = []; for (let k = 0; k < 6; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: '#f3ece2', transparent: true, opacity: 0.14, depthWrite: false })); sp.position.set(0, 1.3 + k * 0.35, z); sp.scale.setScalar(0.3 + k * 0.12); I.add(sp); smoke.push(sp); }
    ticks.push((t) => smoke.forEach((sp, k) => { const u = (t * 0.12 + k / 6) % 1; sp.position.y = 1.3 + u * 2.2; sp.position.x = Math.sin(t * 0.6 + k) * 0.12 * u; sp.material.opacity = 0.16 * (1 - u); sp.scale.setScalar(0.25 + u * 0.8); })); }
  // 방석(줄 맞춰)
  const cushM = [SM('#b23a33', { roughness: 1 }), SM('#c9962f', { roughness: 1 })];
  for (let r = 0; r < 4; r++) for (let c = -2; c <= 2; c++) B.put(new THREE.BoxGeometry(0.7, 0.09, 0.7), cushM[(r + c + 4) % 2], [c * 1.15, 0.1, az + pD + 2.8 + r * 1.3]);
  // 연등(천장 가득) — 색마다 한 덩어리
  const LC = ['#f39aa8', '#ffd166', '#9ad0f5', '#b8e08a', '#ffffff'], lanM = LC.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.32, roughness: 0.55 })), strM = SM('#6b5a44');
  for (let gx = 0; gx < 6; gx++) for (let gz = 0; gz < 6; gz++) { const x = -xc + 0.9 + gx * (xc * 2 - 1.8) / 5, z = az + pD + 2.2 + gz * (D - pD - 4) / 5, y = 4.9 + ((gx + gz) % 2) * 0.35, m = lanM[(gx * 2 + gz) % LC.length];
    B.put(new THREE.CylinderGeometry(0.006, 0.006, ch - y - 0.3, 3), strM, [x, (ch + y) / 2 + 0.1, z]); B.put(new THREE.SphereGeometry(0.26, 12, 8), m, [x, y, z], [0, 0, 0], [1, 0.82, 1]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; B.put(new THREE.SphereGeometry(0.1, 8, 5), m, [x + Math.cos(a) * 0.2, y + 0.05, z + Math.sin(a) * 0.2], [0, -a, 0.35], [1.3, 0.45, 0.75]); } B.put(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 12), goldM, [x, y + 0.2, z]); B.put(new THREE.CylinderGeometry(0.17, 0.2, 0.05, 12), goldM, [x, y - 0.2, z]);
    B.put(new THREE.ConeGeometry(0.05, 0.3, 5), m, [x, y - 0.38, z], [Math.PI, 0, 0]); glows.push([x, y, z, LC[(gx * 2 + gz) % LC.length]]); }
  // 문 쪽 벽: 문 양옆 꽃살문 + 위 벽화
  B.put(new THREE.BoxGeometry(2.4, WH - 3.0, 0.2), H.style.wallM, [0, 3.0 + (WH - 3.0) / 2, D / 2]);
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const x = sx * (2.2 + k * 1.3); if (Math.abs(x) > W / 2 - 0.8) continue; B.put(new THREE.PlaneGeometry(1.15, 2.6).rotateY(Math.PI), latM, [x, 1.55, D / 2 - 0.12]); B.put(new THREE.BoxGeometry(0.12, 2.8, 0.12), redM, [x + 0.64, 1.55, D / 2 - 0.16]); }
  B.put(new THREE.BoxGeometry(W - 0.4, 0.2, 0.14), redM, [0, 2.95, D / 2 - 0.16]); B.put(new THREE.BoxGeometry(2.6, 0.3, 0.2), redM, [0, 3.0, D / 2 - 0.15]);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, WH - 3.2), murM); m.rotation.y = Math.PI; m.position.set(0, 3.1 + (WH - 3.2) / 2, D / 2 - 0.12); I.add(m); }
  B.done(false); glowPoints(I, glows, 0.55, glowTex);
  const l1 = new THREE.PointLight('#ffd08a', 34, 14, 1.5); l1.position.set(0, sTop + 3.2, az + 4.6); I.add(l1);
  const l2 = new THREE.PointLight('#ffd9a8', 20, 20, 1.4); l2.position.set(0, 5.2, az + D * 0.6); I.add(l2);
  ticks.push(dust(I, xc * 2, D, 5, glowTex, 110));
  ticks.push((t) => { l1.intensity = 34 + Math.sin(t * 6.1) * 1.2; });
  return { tick: (t) => ticks.forEach((f) => f(t)) };
}
