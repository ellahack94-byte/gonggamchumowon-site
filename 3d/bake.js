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
