/* 12/16 대표님 '캐릭터가 사물이나 건물에 겹치거나 통과하지 못하게':
   손으로 적어 둔 부딪힘 목록에 빠진 물건(집·나무·덤불·기둥·소품 모형)이 많아 그대로 지나갔다.
   → 장면에 실제로 놓인 물건 가운데 '몸 높이에 걸리는 것'을 찾아 부딪힘을 저절로 만든다.
   - 높이 0.45m 넘고 바닥 0.9m 아래까지 내려오는 것, 바닥 크기 0.18~2.8m(큰 건물은 벽 부딪힘이 따로 있다)
   - 사람·아이·움직이는 것(userData.noSolid), 글씨판(평면), 거의 투명한 것, 문·입구 자리는 빼고
   - 둥근 것(기둥·나무줄기·덤불)은 원, 나머지는 상자. 4m 칸으로 나눠 가까운 것만 본다 */
export function makeSolids(THREE, opts = {}) {
  const CELL = 4, grid = new Map(), list = [];
  const key = (i, j) => i * 100003 + j;
  const box = new THREE.Box3(), m4 = new THREE.Matrix4();
  const ROUND = new Set(['CylinderGeometry', 'SphereGeometry', 'IcosahedronGeometry', 'ConeGeometry', 'DodecahedronGeometry', 'OctahedronGeometry', 'CapsuleGeometry', 'TorusGeometry']);
  const maxDim = opts.maxDim || 2.8;
  function clear(c) { for (const z of (opts.clearZones ? opts.clearZones() : [])) { const dx = Math.max(Math.abs(c.x - z.x) - (c.hw ?? c.r), 0), dz = Math.max(Math.abs(c.z - z.z) - (c.hd ?? c.r), 0); if (Math.hypot(dx, dz) < z.r) return false; } return true; }
  // 물건이 옆으로 돌아가 있으면(집이 45도로 놓인 것 등) 바깥 네모가 커져 앞마당·골목까지 막는다 → 물건과 같이 돈 상자로
  const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _c = new THREE.Vector3();
  function obb(geo, mw) { if (!geo.boundingBox) geo.computeBoundingBox(); const gb = geo.boundingBox; mw.extractBasis(_x, _y, _z);
    const sx = _x.length(), sy = _y.length(), sz = _z.length(); if (!sx || !sy || !sz) return null; if (Math.abs(_y.y / sy) < 0.97) return null; // 기울어진 것은 그냥 네모로
    const rot = Math.atan2(-_x.z, _x.x); if (Math.abs(Math.sin(rot * 2)) < 0.05) return null; // 거의 똑바로 놓인 것은 그냥 네모로
    gb.getCenter(_c).applyMatrix4(mw); const hw = (gb.max.x - gb.min.x) / 2 * sx, hd = (gb.max.z - gb.min.z) / 2 * sz;
    return { x: _c.x, z: _c.z, hw, hd, rot }; }
  function take(bb, geoType, ob) {
    const h = bb.max.y - bb.min.y, w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z;
    const thin = (Math.min(w, d) <= 0.45 && Math.max(w, d) <= 16) || (geoType === 'BoxGeometry' && Math.min(w, d) <= 1.6 && Math.max(w, d) <= 8); // 길고 얇은 난간·담, 긴 계산대·탁자(상자)는 길어도 막는다
    if (h < 0.45 || bb.min.y > 0.9 || bb.max.y < 0.3 || (Math.max(w, d) > maxDim && !thin && !bb.round) || Math.max(w, d) < 0.18) return;
    const x = (bb.min.x + bb.max.x) / 2, z = (bb.min.z + bb.max.z) / 2;
    const c = (bb.round || ROUND.has(geoType)) && Math.abs(w - d) < 0.35 * Math.max(w, d) ? { x, z, r: Math.max(w, d) / 2 * 0.85, auto: 1 } : ob ? { ...ob, auto: 1 } : { x, z, hw: w / 2, hd: d / 2, rot: 0, auto: 1 };
    if (!clear(c)) return;
    list.push(c);
  }
  const lbCache = new Map(), v3 = new THREE.Vector3();
  function lowBand(o) {
    const ck = o.uuid + ':' + o.matrixWorld.elements.map((e) => e.toFixed(2)).join(',');
    if (lbCache.has(ck)) return lbCache.get(ck);
    const P = o.geometry.attributes.position, pts = [];
    const step = Math.max(1, Math.floor(P.count / 12000));
    for (let i = 0; i < P.count; i += step) { v3.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v3.y > 0.12 && v3.y < 0.9) pts.push(v3.x, v3.z); }
    const r = core(pts); lbCache.set(ck, r); return r;
  }
  // 몸 높이 점들의 '가운데 덩어리'만: 뿌리·낮은 잎이 넓게 퍼져도 줄기만 막는다. 가운데가 빈 것(정자·아치 기둥 사이)은 막지 않는다
  function core(pts) {
    const n = pts.length / 2; if (n < 6) return null;
    const xs = [], zs = []; for (let i = 0; i < n; i++) { xs.push(pts[2 * i]); zs.push(pts[2 * i + 1]); }
    const med = (a) => a.slice().sort((p, q) => p - q)[a.length >> 1], cx = med(xs), cz = med(zs);
    const ds = xs.map((x, i) => Math.hypot(x - cx, zs[i] - cz)).sort((p, q) => p - q);
    const d10 = ds[Math.floor(n * 0.1)], d60 = ds[Math.floor(n * 0.6)];
    if (d60 < 0.05) return null;
    let r = Math.min(d60, 1.2);
    if (d10 > d60 * 0.5) { // 가운데가 비어 보이는 경우: 둘레를 고르게 두른 덩어리(낮은 잎·줄기 겉면)면 막고, 기둥 몇 개뿐(정자·아치)이면 막지 않는다
      const sec = new Set(); for (let i = 0; i < n; i++) sec.add(Math.floor((Math.atan2(zs[i] - cz, xs[i] - cx) + Math.PI) / (Math.PI * 2) * 16) % 16);
      if (sec.size < 12) return null;
      r = Math.min(ds[n >> 1] * 0.85, 1.6); }
    const bb = new THREE.Box3(new THREE.Vector3(cx - r, 0, cz - r), new THREE.Vector3(cx + r, 1.0, cz + r));
    bb.round = true; return bb;
  }
  function ringR(o) { const P = o.geometry.attributes.position, xs = [], zs = []; const c = new THREE.Box3().setFromObject(o, true).getCenter(new THREE.Vector3());
    for (let i = 0; i < P.count; i++) { v3.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v3.y > 0.12 && v3.y < 1.2) { xs.push(v3.x); zs.push(v3.z); } }
    let r = 0; for (let i = 0; i < xs.length; i++) r = Math.max(r, Math.hypot(xs[i] - c.x, zs[i] - c.z));
    if (!xs.length) { const bb = new THREE.Box3().setFromObject(o, true); r = Math.min(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 * 0.7; }
    if (r < 0.1) return null; r *= 0.9; const bb = new THREE.Box3(new THREE.Vector3(c.x - r, 0, c.z - r), new THREE.Vector3(c.x + r, 1.0, c.z + r)); bb.round = true; return bb; }
  const llCache = new Map();
  function lowLocal(g) {
    if (llCache.has(g.uuid)) return llCache.get(g.uuid);
    const P = g.attributes.position, gb = g.boundingBox, H = gb.max.y - gb.min.y, y0 = gb.min.y + H * 0.03, y1 = gb.min.y + H * 0.16, pts = [];
    const step = Math.max(1, Math.floor(P.count / 12000));
    for (let i = 0; i < P.count; i += step) { v3.fromBufferAttribute(P, i); if (v3.y > y0 && v3.y < y1) pts.push(v3.x, v3.z); }
    let r = core(pts); if (r) { r.min.y = y0; r.max.y = y1; } llCache.set(g.uuid, r); return r;
  }
  function rebuild(scene) {
    list.length = 0; grid.clear();
    const skip = new Set(); for (const r of (opts.skipRoots ? opts.skipRoots() : [])) if (r) r.traverse((o) => skip.add(o));
    const vis = (o) => { for (let c = o; c; c = c.parent) { if ((!c.visible && !(c.userData && c.userData.bakedHidden)) || (c.userData && c.userData.noSolid)) return false; } return true; }; // 12/16 합쳐 그리느라 숨긴 물건(bakedHidden)도 부딪힘은 그대로
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (!o.isMesh || skip.has(o) || !o.geometry || !vis(o)) return;
      const t = o.geometry.type; if (t === 'PlaneGeometry' || t === 'CircleGeometry' || t === 'RingGeometry' || t === 'ShapeGeometry') return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (mat && mat.transparent && mat.opacity < 0.5) return;
      if (o.isInstancedMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox;
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); box.copy(gb).applyMatrix4(m4);
          const w = box.max.x - box.min.x, d = box.max.z - box.min.z;
          // 같은 나무 모형을 여러 그루 찍은 것: 모형의 아래쪽(높이의 3~16%, 줄기)만 재서 그루마다 막는다
          if (Math.max(w, d) > maxDim && Math.max(w, d) < 16 && box.min.y < 0.9 && box.max.y > 1.0) { const lb = lowLocal(o.geometry); if (lb) { box.copy(lb).applyMatrix4(m4); box.min.y = 0; box.max.y = Math.max(box.max.y, 1.0); box.round = true; take(box, ''); box.round = false; } }
          else take(box, t, ROUND.has(t) ? null : obb(o.geometry, m4)); } }
      else { box.setFromObject(o, true); const w = box.max.x - box.min.x, d = box.max.z - box.min.z;
        // 큰 모형(나무 모형·정자 등)은 몸 높이 아래쪽(0.12~0.9m)에 있는 부분만 재서 그 크기가 작으면(나무줄기) 막는다. 기둥 사이가 빈 것은 크게 나와 건너뛴다
        if (Math.max(w, d) > maxDim && Math.max(w, d) < 16 && box.min.y < 0.9 && box.max.y > 1.0 && Math.min(w, d) > 0.45) {
          // 큰 바위·둥근 덩어리(꽉 찬 모양)는 몸 높이에서의 둘레 크기로 원을 만든다
          if (ROUND.has(t) && t !== 'TorusGeometry' && Math.abs(w - d) < 0.35 * Math.max(w, d)) { const rr = ringR(o); if (rr) take(rr, t); }
          else if (ROUND.has(t) && t !== 'TorusGeometry') { const bb2 = box.clone(); bb2.min.y = Math.min(bb2.min.y, 0); take(bb2, 'BoxGeometry'); } // 길쭉한 둥근 것(타원 물웅덩이)은 상자로
          else { const lb = lowBand(o); if (lb) take(lb, ''); } }
        else take(box, t, ROUND.has(t) || o.isSkinnedMesh ? null : obb(o.geometry, o.matrixWorld)); }
    });
    for (const c of list) { const rr = c.r !== undefined ? c.r : (c.rot ? Math.hypot(c.hw, c.hd) : 0), rx = c.r !== undefined || c.rot ? rr : c.hw, rz = c.r !== undefined || c.rot ? rr : c.hd;
      for (let i = Math.floor((c.x - rx - 1) / CELL); i <= Math.floor((c.x + rx + 1) / CELL); i++) for (let j = Math.floor((c.z - rz - 1) / CELL); j <= Math.floor((c.z + rz + 1) / CELL); j++) { const k = key(i, j); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c); } }
    return list.length;
  }
  function each(x, z, fn) { const a = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (a) for (const c of a) fn(c); }
  return { rebuild, each, list };
}

/* 12/16 집·사당이 단단해지니 집 뒤의 집을 누르면 앞집에 막혀 멈췄다 → 바닥을 0.5m 칸으로 나눠 지나갈 수 있는 칸을 미리 재 두고,
   곧장 가는 길이 막히면 칸을 따라 돌아가는 길을 찾는다(사람이 실제로 걷는 부딪힘 계산 그대로 사용) */
export function makeNav(THREE, opts) {
  const NAV = { S: 0.5, X0: -96, N: 384, free: null, ready: false, job: 0 };
  const resolve = opts.resolve, skip = opts.skip || (() => false);
  /* 12/17 렉 원인: 한 번에 24줄(9천 칸)씩 재느라 한 묶음에 0.1~0.23초(휴대폰은 그 몇 배) 멈췄고, 그게 16번씩, 처음 1분 반 동안 5번 되풀이됐다.
     → 한 번에 3ms만 재고 쉬었다가 잇는다. 물건 목록이 그대로면(sig 같으면) 다시 재지 않는다 */
  function build(sig) {
    if (sig !== undefined && sig === NAV.sig && (NAV.ready || NAV.busy)) return; NAV.sig = sig;
    const job = ++NAV.job, N = NAV.N, S = NAV.S, X0 = NAV.X0, free = new Uint8Array(N * N), P = new THREE.Vector3(); let k = 0; NAV.busy = true;
    const chunk = () => { if (job !== NAV.job) return; const t0 = performance.now();
      while (k < N * N) { for (let e = Math.min(N * N, k + 16); k < e; k++) { const i = (k / N) | 0, j = k - i * N, x = X0 + i * S, z = X0 + j * S; if (skip(x, z)) continue; P.set(x, 0, z); resolve(P, 0.36); if (Math.abs(P.x - x) < 0.02 && Math.abs(P.z - z) < 0.02) free[k] = 1; }
        if (performance.now() - t0 > 3) break; }
      if (k < N * N) setTimeout(chunk, 12); else { NAV.free = free; NAV.ready = true; NAV.busy = false; } };
    setTimeout(chunk, 0);
  }
  const idx = (v) => [Math.round((v.x - NAV.X0) / NAV.S), Math.round((v.z - NAV.X0) / NAV.S)];
  const ok = (i, j) => i >= 0 && j >= 0 && i < NAV.N && j < NAV.N && NAV.free[i * NAV.N + j] === 1;
  function clear(a, b) { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.25); for (let k = 1; k < n; k++) { const t = k / n, [i, j] = idx({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }); if (!ok(i, j)) return false; } return true; }
  function path(a, b) {
    const N = NAV.N; let [si, sj] = idx(a), [ti, tj] = idx(b);
    const near = (i, j) => { if (ok(i, j)) return [i, j]; for (let r = 1; r <= 5; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) if (ok(i + di, j + dj)) return [i + di, j + dj]; return null; };
    const s0 = near(si, sj), t0 = near(ti, tj); if (!s0 || !t0) return null; [si, sj] = s0; [ti, tj] = t0;
    const g = new Float32Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1), open = [[0, si, sj]]; g[si * N + sj] = 0; let it = 0;
    const h = (i, j) => Math.hypot(i - ti, j - tj);
    while (open.length && it++ < 60000) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k; const [, i, j] = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (i === ti && j === tj) break;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a2 = i + di, c2 = j + dj; if (!ok(a2, c2) || (di && dj && (!ok(i + di, j) || !ok(i, j + dj)))) continue;
        const k = a2 * N + c2, ng = g[i * N + j] + (di && dj ? 1.414 : 1); if (ng < g[k]) { g[k] = ng; from[k] = i * N + j; open.push([ng + h(a2, c2), a2, c2]); } } }
    if (from[ti * N + tj] < 0 && !(ti === si && tj === sj)) return null;
    const cells = []; for (let k = ti * N + tj; k >= 0 && k !== si * N + sj; k = from[k]) cells.push(k); cells.reverse();
    const pts = cells.map((k) => new THREE.Vector3(NAV.X0 + Math.floor(k / N) * NAV.S, 0, NAV.X0 + (k % N) * NAV.S));
    const out = []; let cur = a.clone(); for (let k = 0; k < pts.length; k++) { if (k === pts.length - 1 || !clear(cur, pts[k + 1])) { out.push(pts[k]); cur = pts[k]; } }
    return out;
  }
  // 새 목적지가 생기면(바닥에서만) 곧장 갈 수 있는지 보고, 막혔으면 돌아가는 길목들을 앞에 끼워 넣는다
  function route(me, inSpace) {
    if (!me.target || me.navFor === me.target || inSpace || !NAV.ready) return; me.navFor = me.target;
    const a = me.root.position, b = me.target; if (Math.abs(a.x) > 95 || Math.abs(a.z) > 95 || Math.abs(b.x) > 95 || Math.abs(b.z) > 95 || clear(a, b)) return;
    const pts = path(a, b); if (!pts || !pts.length) return;
    const fin = me.target; me.path = [...pts.slice(1), fin, ...(me.path || [])]; me.target = pts[0]; me.navFor = me.target;
  }
  return { NAV, build, route, path, clear };
}

/* 12/17 손으로 적은 부딪힘 목록(수백 개)을 한 걸음마다 전부 훑던 것을 4m 칸으로 나눠 가까운 것만 본다.
   목록 길이가 바뀌면(건물 실내가 늦게 생기는 등) 칸을 다시 나눈다. off 표시는 그때그때 본다 */
export function gridOf(list, CELL = 4) {
  let n = -1; const grid = new Map(), key = (i, j) => i * 100003 + j;
  function fill() { grid.clear(); n = list.length;
    for (const c of list) { const rr = c.r !== undefined ? c.r : (c.rot ? Math.hypot(c.hw, c.hd) : 0), rx = c.r !== undefined || c.rot ? rr : c.hw, rz = c.r !== undefined || c.rot ? rr : c.hd;
      for (let i = Math.floor((c.x - rx - 1) / CELL); i <= Math.floor((c.x + rx + 1) / CELL); i++) for (let j = Math.floor((c.z - rz - 1) / CELL); j <= Math.floor((c.z + rz + 1) / CELL); j++) { const k = key(i, j); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c); } } }
  return { each(x, z, fn) { if (n !== list.length) fill(); const a = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (a) for (const c of a) fn(c); } };
}
