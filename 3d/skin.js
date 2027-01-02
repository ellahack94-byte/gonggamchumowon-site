// 2027-01-02 대표님 휴대폰(삼성 Xclipse 940) 진단: 뼈 위치는 정상(발목 0.08·무릎 0.29·가장 낮은 뼈 0.03)인데
// 화면에는 다리가 접혀 바닥에 박혀 보였다 = 그래픽 칩이 '뼈대로 몸 모양 만들기(스키닝)'를 잘못 그린다.
// 휴대폰에서는 몸 모양을 프로그램이 직접 계산해 완성된 모양(보통 물체)으로 넘긴다. 칩은 그리기만 한다.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _acc = new Float32Array(16);
let _frame = 0;

function setup(sm) {
  const g0 = sm.geometry, pos = g0.attributes.position, nor = g0.attributes.normal;
  const si = g0.attributes.skinIndex, sw = g0.attributes.skinWeight;
  if (!pos || !si || !sw) return null;
  const n = pos.count, bound = new Float32Array(n * 3), boundN = nor ? new Float32Array(n * 3) : null;
  const v = new THREE.Vector3(), bm = sm.bindMatrix, nm = new THREE.Matrix3().setFromMatrix4(bm);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(bm); bound[i * 3] = v.x; bound[i * 3 + 1] = v.y; bound[i * 3 + 2] = v.z;
    if (boundN) { v.fromBufferAttribute(nor, i).applyMatrix3(nm); boundN[i * 3] = v.x; boundN[i * 3 + 1] = v.y; boundN[i * 3 + 2] = v.z; }
  }
  const g = new THREE.BufferGeometry();
  for (const k of Object.keys(g0.attributes)) if (k !== 'skinIndex' && k !== 'skinWeight' && k !== 'position' && k !== 'normal') g.setAttribute(k, g0.attributes[k]);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  if (nor) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  if (g0.index) g.setIndex(g0.index);
  for (const gr of g0.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  const proxy = new THREE.Mesh(g, sm.material);
  proxy.name = (sm.name || 'body') + '·직접';
  proxy.frustumCulled = false; proxy.castShadow = sm.castShadow; proxy.receiveShadow = sm.receiveShadow; proxy.renderOrder = sm.renderOrder;
  proxy.userData.noSolid = true; proxy.userData.cpuSkinProxy = true;
  sm.parent.add(proxy);
  // 모형 자료가 한 줄에 섞여 있는(interleaved) 경우가 있어 .array를 바로 쓰지 않고 하나씩 꺼낸다
  const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { SI[i * 4] = si.getX(i); SI[i * 4 + 1] = si.getY(i); SI[i * 4 + 2] = si.getZ(i); SI[i * 4 + 3] = si.getW(i);
    SW[i * 4] = sw.getX(i); SW[i * 4 + 1] = sw.getY(i); SW[i * 4 + 2] = sw.getZ(i); SW[i * 4 + 3] = sw.getW(i); }
  return { proxy, bound, boundN, si: SI, sw: SW, n, inv: sm.bindMatrixInverse, invN: new THREE.Matrix3().setFromMatrix4(sm.bindMatrixInverse) };
}

function skinOne(sm, S) {
  sm.skeleton.update();
  const bms = sm.skeleton.boneMatrices, { bound, boundN, si, sw, n } = S;
  const P = S.proxy.geometry.attributes.position.array, N = boundN ? S.proxy.geometry.attributes.normal.array : null;
  const iv = S.inv.elements, inN = S.invN.elements, a = _acc;
  for (let i = 0; i < n; i++) {
    const i4 = i * 4; a.fill(0);
    for (let k = 0; k < 4; k++) {
      const w = sw[i4 + k]; if (!w) continue;
      const o = si[i4 + k] * 16; for (let j = 0; j < 16; j++) a[j] += bms[o + j] * w;
    }
    const x = bound[i * 3], y = bound[i * 3 + 1], z = bound[i * 3 + 2];
    const px = a[0] * x + a[4] * y + a[8] * z + a[12], py = a[1] * x + a[5] * y + a[9] * z + a[13], pz = a[2] * x + a[6] * y + a[10] * z + a[14];
    P[i * 3] = iv[0] * px + iv[4] * py + iv[8] * pz + iv[12];
    P[i * 3 + 1] = iv[1] * px + iv[5] * py + iv[9] * pz + iv[13];
    P[i * 3 + 2] = iv[2] * px + iv[6] * py + iv[10] * pz + iv[14];
    if (N) {
      const nx = boundN[i * 3], ny = boundN[i * 3 + 1], nz = boundN[i * 3 + 2];
      const qx = a[0] * nx + a[4] * ny + a[8] * nz, qy = a[1] * nx + a[5] * ny + a[9] * nz, qz = a[2] * nx + a[6] * ny + a[10] * nz;
      let rx = inN[0] * qx + inN[3] * qy + inN[6] * qz, ry = inN[1] * qx + inN[4] * qy + inN[7] * qz, rz = inN[2] * qx + inN[5] * qy + inN[8] * qz;
      const l = Math.hypot(rx, ry, rz) || 1; N[i * 3] = rx / l; N[i * 3 + 1] = ry / l; N[i * 3 + 2] = rz / l;
    }
  }
  S.proxy.geometry.attributes.position.needsUpdate = true; if (N) S.proxy.geometry.attributes.normal.needsUpdate = true;
  S.proxy.position.copy(sm.position); S.proxy.quaternion.copy(sm.quaternion); S.proxy.scale.copy(sm.scale);
}

// 매 장면 그리기 직전에 사람마다 부른다. near: 카메라와 가까운 사람(멀면 4장면마다만)
export function cpuSkin(model, near = true) {
  if (!model) return 0;
  if (model.userData.cpuSkinFor !== model) {
    model.userData.cpuSkinFor = model; model.userData.cpuSkins = [];
    model.traverse((o) => { if (o.isSkinnedMesh && o.parent) { const S = setup(o); if (S) { o.visible = false; model.userData.cpuSkins.push([o, S]); } } });
  }
  const list = model.userData.cpuSkins; if (!list.length) return 0;
  if (!near && (_frame + (model.id % 4)) % 4) return list.length;
  model.updateMatrixWorld(true);
  for (const [sm, S] of list) { sm.visible = false; skinOne(sm, S); }
  return list.length;
}
export function cpuSkinTick() { _frame++; }
export const CPU_SKIN = { on: false };
