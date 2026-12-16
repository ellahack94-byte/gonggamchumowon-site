// 12/16 렉 줄이기: 움직이지 않는 물건을 같은 재질(같은 모양 재질)끼리 22m 칸마다 한 덩어리로 합친다.
// 쓰는 쪽은 움직이는 것(나·아이·사람·공·선물 등)을 ex(제외 Set)에 넣는다. 1.5초 동안 그대로인 것만 합친다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const col = (x) => (x && x.getHexString ? x.getHexString() : '');
export const matKey = (m) => (m.userData && m.userData.live) ? m.uuid : [m.type, col(m.color), col(m.emissive), m.emissiveIntensity, m.roughness, m.metalness, m.map ? m.map.uuid : '', m.normalMap ? m.normalMap.uuid : '', m.emissiveMap ? m.emissiveMap.uuid : '', m.alphaMap ? m.alphaMap.uuid : '', m.transparent, m.opacity, m.side, m.flatShading, m.vertexColors, m.toneMapped, m.fog, m.depthWrite, m.alphaTest, m.envMapIntensity].join('|');

export function bakeStatic(scene, key, c, rad, ex, onDone, cell = 22) {
  const okChain = (o) => { for (let q = o; q && q !== scene; q = q.parent) { if (!q.visible || ex.has(q) || q.isBone || q.isSkinnedMesh || (q.userData && (q.userData.live || q.userData.noSolid))) return false; } return true; };
  scene.updateMatrixWorld(true); const v = new THREE.Vector3(), cand = [];
  scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.children.length || Array.isArray(o.material) || o.morphTargetInfluences || !o.geometry || !o.geometry.attributes.normal || !o.geometry.attributes.position) return;
    const m = o.material; if (m.transparent && m.opacity < 1) return; if (m.isShaderMaterial || m.isSpriteMaterial) return;
    o.getWorldPosition(v); if (v.distanceTo(c) > rad || !okChain(o)) return; cand.push([o, o.matrixWorld.clone()]); });
  setTimeout(() => { scene.updateMatrixWorld(true); const groups = new Map();
    for (const [o, m] of cand) { if (!o.parent || !okChain(o) || !o.matrixWorld.equals(m) || o.matrixWorld.determinant() <= 0) continue; o.getWorldPosition(v);
      const k = matKey(o.material) + (o.castShadow ? 'S' : '') + (o.receiveShadow ? 'R' : '') + (o.renderOrder || 0) + '@' + Math.floor(v.x / cell) + ',' + Math.floor(v.z / cell);
      if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); }
    let n = 0, made = 0;
    for (const list of groups.values()) { if (list.length < 2) continue; try {
        const geos = list.map((o) => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a); for (const a of Object.keys(g.morphAttributes)) delete g.morphAttributes[a];
          if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.clearGroups(); g.applyMatrix4(o.matrixWorld); return g; });
        const mg = mergeGeometries(geos, false); geos.forEach((g) => g.dispose()); if (!mg) continue;
        const mesh = new THREE.Mesh(mg, list[0].material); mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow; mesh.renderOrder = list[0].renderOrder; mesh.matrixAutoUpdate = false; mesh.name = 'baked:' + key; mesh.userData.noSolid = true; mesh.userData.baked = true; scene.add(mesh);
        for (const o of list) { o.visible = false; o.userData.bakedHidden = true; } /* 부딪힘(autosolid)은 숨긴 원래 물건으로 계속 계산한다 */ n += list.length; made++; } catch (e) { console.warn('bake', e); } }
    console.log(`[bake] ${key}: ${n}개 → ${made}덩어리`); if (onDone) onDone(); }, 1500);
}

// 12/16 대표님 '돌아다니다 중간에 프레임이 뚝 떨어진다': 새 구역이 처음 화면에 들어올 때 물건(수백 개)·그림·셰이더를 그제야 그래픽 카드에 올려서 끊겼다.
// warmUp: 아직 안 올린 물건만 골라(31번 층), 아주 작은 화면에 한 번 그려 미리 올린다. 숨겨 둔 실내(userData.warmShow)도 같이. 빛도 같이 켜야 같은 셰이더가 만들어진다
const W = { rt: null, cam: null, done: new WeakSet() };
export function warmUp(renderer, scene, camera) {
  const t0 = performance.now();
  if (!W.rt) { W.rt = new THREE.WebGLRenderTarget(16, 16); W.cam = new THREE.PerspectiveCamera(); }
  const marked = [], culled = [], shown = [], lights = [];
  scene.traverse((o) => { if (o.userData && o.userData.warmShow && !o.visible) { o.visible = true; shown.push(o); } });
  scene.traverseVisible((o) => { // 숨은 묶음 안 물건은 나중에 보일 때 올린다(지금 표시하면 실제로 안 그려져서)
    if (o.isLight) { o.layers.enable(31); lights.push(o); return; }
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || W.done.has(o)) return;
    if (o.userData && o.userData.bakedHidden) return;
    W.done.add(o); o.layers.enable(31); marked.push(o); if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); }
  });
  if (marked.length) {
    const cam = W.cam; cam.copy(camera); cam.layers.set(31);
    const prevRT = renderer.getRenderTarget(), pa = renderer.shadowMap.autoUpdate, pn = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    try { renderer.setRenderTarget(W.rt); renderer.render(scene, cam); } catch (e) { console.warn('warm', e); }
    renderer.setRenderTarget(prevRT); renderer.shadowMap.autoUpdate = pa; renderer.shadowMap.needsUpdate = pn;
  }
  for (const o of marked) o.layers.disable(31); for (const o of lights) o.layers.disable(31);
  for (const o of culled) o.frustumCulled = true; for (const o of shown) o.visible = false;
  return [marked.length, Math.round(performance.now() - t0)];
}
// 0.7초마다 아직 안 올린 물건이 있는지 보고, 있으면 그것만 올린다(모형이 늦게 도착·합치기 뒤 등)
export function warmWatch(renderer, scene, camera, busy) {
  setInterval(() => { if (document.hidden || (busy && busy())) return; const [n, ms] = warmUp(renderer, scene, camera); if (n) console.log('[warm]', n + '개', ms + 'ms'); }, 700);
}
