/* 12/18 대표님: 무지개 동산 '요일 미션' · 기억의 동산 '오늘의 추모'
 * 보상 규칙과 지급은 서버(rewards.js: missionInfo·claimMission)가 정한다. 여기는 화면만.
 *   요일 미션: 그날 요일 미션 하나 30P(일요일 50P), 한 주 7개를 다 하면 +200P
 *   오늘의 추모: 추모관 보기 20P · 생전 이야기 보기 30P · 헌화 20P (하루 한 분 기준) */
const PET = [
  ['photo', '📷', '사진 한 장 올리기', '우리 아이 추모관의 추모갤러리에 사진을 한 장 올려요'],
  ['water', '💧', '아이에게 물 주기', '메뉴 → 놀이마당에서 [💧 물]을 눌러요'],
  ['ball', '🎾', '공놀이 3번', '놀이마당·바닷가에서 [🎾 공 던지기]를 세 번 해요'],
  ['cafe', '☕', '카페에서 간식 주문', '몽실 카페에 들어가 음료나 아이 간식을 주문해요'],
  ['flower', '💐', '다른 집 아이에게 꽃 놓기', '다른 아이 집 앞에서 꽃·간식을 하나 놓아요'],
  ['tree', '🌳', '이름 나무 물 주기', '추억 나무숲에서 우리 아이 나무에 물을 줘요'],
  ['beach', '🌊', '바닷가 산책', '파랑 바닷가에 들어가 걸어요'],
];
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const kstDay = () => new Date(Date.now() + 9 * 3600e3).getUTCDay();
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
.mis-pill{position:fixed;left:50%;transform:translateX(-50%);top:calc(max(12px,env(safe-area-inset-top)) + 90px);z-index:9;border:0;border-radius:999px;padding:8px 14px;font:700 14px "IBM Plex Sans KR",sans-serif;background:rgba(255,255,255,.92);color:#4a3d52;box-shadow:0 4px 14px rgba(0,0,0,.18);cursor:pointer;max-width:calc(100vw - 32px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mis-pill.done{background:rgba(226,247,231,.95);color:#24623a}
.mis-bg{position:fixed;inset:0;z-index:40;display:flex;align-items:flex-end;justify-content:center;background:rgba(6,8,18,.55)}
.mis-bg[hidden]{display:none}
.mis-p{width:100%;max-width:480px;max-height:86vh;overflow:auto;background:#fffaf3;color:#2b2430;border-radius:20px 20px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));font-family:"IBM Plex Sans KR",sans-serif}
.mis-p h3{margin:0 0 4px;font-size:20px}.mis-p .sub{margin:0 0 14px;color:#6b6070;font-size:14px;line-height:1.5}
.mis-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;margin:6px 0;background:#f4eee6;font-size:15px}
.mis-row.today{background:#fff;border:2px solid #e2789a}.mis-row b{flex:1}.mis-row .d{width:22px;font-weight:700;color:#8a7f8e}.mis-row .ok{color:#24623a;font-weight:700}
.mis-btn{display:block;width:100%;margin-top:10px;padding:14px;border:0;border-radius:14px;font:700 16px "IBM Plex Sans KR",sans-serif;background:#e2789a;color:#fff;cursor:pointer}
.mis-btn.sec{background:#ece4d8;color:#3d3442}.mis-btn:disabled{opacity:.55}
.mis-fig{background:#fff;border-radius:14px;padding:14px;margin:8px 0;border:1px solid #eadfd2}
.mis-fig .t{font-size:18px;font-weight:700}.mis-fig .k{display:inline-block;margin:4px 0 6px;padding:2px 10px;border-radius:999px;background:#f3e3c7;font-size:13px}
.mis-fig .bio{font-size:15px;line-height:1.7;color:#3d3442;margin:8px 0 0}.mis-fig .q{font-style:normal;color:#7a6550;margin:6px 0 0;font-size:14px}
.mis-acts{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:10px}.mis-acts button{padding:12px 4px;border:0;border-radius:12px;background:#ece4d8;font:700 14px "IBM Plex Sans KR",sans-serif;color:#3d3442;cursor:pointer}
.mis-acts button.got{background:#e2f7e7;color:#24623a}
.mis-x{float:right;border:0;background:#ece4d8;width:40px;height:40px;border-radius:50%;font-size:18px;cursor:pointer}`;

function shell(id) {
  if (!document.getElementById('mis-css')) { const st = document.createElement('style'); st.id = 'mis-css'; st.textContent = CSS; document.head.appendChild(st); }
  const pill = document.createElement('button'); pill.className = 'mis-pill'; pill.id = id + '-pill'; document.body.appendChild(pill);
  const bg = document.createElement('div'); bg.className = 'mis-bg'; bg.hidden = true; bg.innerHTML = `<div class="mis-p" role="dialog" aria-modal="true"></div>`; document.body.appendChild(bg);
  bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('.mis-x')) bg.hidden = true; });
  return { pill, bg, panel: bg.firstChild };
}

/* 서버에서 오늘 상태 읽기: 로그인 안 했으면 조용히 null */
async function info(o) { try { if (o.quietInfo) return await o.quietInfo(); return await o.callFn('missionInfo', {}); } catch (e) { return null; } }

/** 무지개 동산 요일 미션. o = { callFn, toast, quietInfo? } → { done(task) } */
export function petMission(o) {
  const { pill, bg, panel } = shell('pm');
  let st = { done: false, weekDone: 0, logged: false }; const today = kstDay(); const T = PET[today], amt = today === 0 ? 50 : 30;
  const draw = () => { pill.className = 'mis-pill' + (st.done ? ' done' : ''); pill.textContent = st.done ? `✅ 오늘의 미션 완료 · 이번 주 ${st.weekDone}/7` : `📋 오늘의 미션 · ${T[1]} ${T[2]} +${amt}P`; };
  const sheet = () => {
    panel.innerHTML = `<button class="mis-x" aria-label="닫기">✕</button><h3>📋 요일 미션</h3><p class="sub">요일마다 미션이 하나씩 있어요. 하면 바로 포인트가 들어가요.<br>이번 주 <b>${st.weekDone}/7</b> · 일주일 7개를 모두 하면 <b>+200P</b></p>` +
      PET.map((p, i) => `<div class="mis-row${i === today ? ' today' : ''}"><span class="d">${DAYS[i]}</span><span>${p[1]}</span><b>${esc(p[2])}</b>${i === today ? (st.done ? '<span class="ok">완료</span>' : `<span>+${i === 0 ? 50 : 30}P</span>`) : `<small>+${i === 0 ? 50 : 30}P</small>`}</div>`).join('') +
      `<p class="sub" style="margin-top:12px">오늘 할 일: ${esc(T[3])}</p>` + (st.logged ? '' : '<p class="sub">로그인하면 포인트를 받을 수 있어요.</p>') + '<button class="mis-btn sec mis-x" style="float:none;width:100%;height:auto;border-radius:14px">닫기</button>';
    bg.hidden = false; };
  pill.onclick = sheet;
  draw();
  info(o).then((r) => { if (!r) return; st.logged = !!r.member; st.done = !!(r.done && Object.keys(r.done).some((k) => k.startsWith('pm_'))); st.weekDone = r.weekDone || 0; draw(); });
  let ballN = 0, busy = false;
  return {
    async done(task) {
      if (task === 'ball') { if (++ballN < 3) return; }
      if (task !== T[0] || st.done || busy) return;
      // 12/26 점검: 로그인 안 한 분이 바닷가에 들어가기만 해도 '마음을 남기려면 로그인이 필요해요' 창이 화면을 막았다 → 막지 않고 짧게 알려 준다
      if (!st.logged) { st.done = true; draw(); o.toast('🎉 오늘의 미션 완료! 로그인하면 포인트도 받아요', 3200); return; }
      busy = true;
      try { const r = await o.callFn('claimMission', { kind: 'pet', task });
        if (r && r.granted) { st.done = true; st.weekDone = Math.min(7, st.weekDone + 1); draw(); o.toast(`🎉 오늘의 미션 완료! +${r.granted}P` + (r.bonus ? ` · 이번 주 7개 모두 해서 +${r.bonus}P 더!` : ''), 3500); }
        else if (r && r.granted === 0 && !r.reason) { st.done = true; draw(); }
      } catch (e) { /* 로그인 안 했으면 callFn이 로그인 안내를 띄운다 */ } finally { busy = false; }
    },
  };
}

/** 기억의 동산 오늘의 추모. o = { callFn, toast, open(code), flower(code) → Promise<bool>, quietInfo? } */
export function todayMemory(o) {
  const { pill, bg, panel } = shell('tm');
  let figs = [], R = { view: 20, story: 30, flower: 20 }, done = {}, logged = false;
  const key = (t) => { const d = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); return `mm_${d}_${t}`; };
  const label = (f) => f.kind === 'anniv' ? (f.years > 0 ? `오늘 ${f.years}주기 기일` : '오늘 기일') : f.kind === 'bday' ? (f.years > 0 ? `오늘 탄신 ${f.years}주년` : '오늘 생신') : `${Number(f.when.slice(0, 2))}월 ${Number(f.when.slice(3))}일 기일${f.years > 0 ? ` · ${f.years}주기` : ''}`;
  const draw = () => { if (!figs.length) { pill.hidden = true; return; } pill.hidden = false; const f = figs[0]; const all = ['view', 'story', 'flower'].every((t) => done[key(t)]);
    pill.className = 'mis-pill' + (all ? ' done' : ''); pill.textContent = all ? `✅ 오늘의 추모 · ${f.name} ${f.honor || ''}` : `🕯 오늘의 추모 · ${f.name} ${f.honor || ''} ${label(f)}`; };
  const sheet = () => {
    const head = figs[0].kind === 'week' ? '이번 주에 기일이 있는 분이에요' : figs[0].kind === 'bday' ? '오늘 태어나신 분이에요' : '오늘 세상을 떠나신 분이에요';
    panel.innerHTML = `<button class="mis-x" aria-label="닫기">✕</button><h3>🕯 오늘의 추모</h3><p class="sub">${head}. 추모관 보기 ${R.view}P · 생전 이야기 ${R.story}P · 헌화 ${R.flower}P (하루 한 번씩)${logged ? '' : '<br>로그인하면 포인트를 받을 수 있어요.'}</p>` +
      figs.map((f, i) => `<div class="mis-fig"><div class="t">故 ${esc(f.name)} ${esc(f.honor || '')}</div><span class="k">${esc(label(f))}</span><div style="color:#6b6070;font-size:14px">${esc(f.title)}</div>${f.phrase ? `<p class="q">“${esc(f.phrase)}”</p>` : ''}<p class="bio" data-bio="${i}" hidden>${esc(f.bio)}</p>
        <div class="mis-acts"><button data-a="view" data-i="${i}" class="${done[key('view')] ? 'got' : ''}">추모관 보기</button><button data-a="story" data-i="${i}" class="${done[key('story')] ? 'got' : ''}">생전 이야기</button><button data-a="flower" data-i="${i}" class="${done[key('flower')] ? 'got' : ''}">💐 헌화</button></div></div>`).join('') +
      (o.app ? `<button class="mis-btn" data-push>${pushOn ? '🔕 아침 9시 오늘의 추모 알림 끄기' : '🔔 매일 아침 9시 오늘의 추모 알림 받기'}</button><p class="sub" style="margin:6px 0 0;font-size:13px">원하실 때만 보내 드려요. 언제든 여기서 끌 수 있어요.</p>` : '') +
      '<button class="mis-btn sec mis-x" style="float:none;width:100%;height:auto;border-radius:14px">닫기</button>';
    bg.hidden = false; if (o.app) o.app({ t: 'todayPush', ask: true }); };
  let pushOn = false;
  window.__todayPush = (on, ok) => { const was = pushOn; pushOn = !!on; const b = panel.querySelector('[data-push]'); if (b) b.textContent = pushOn ? '🔕 아침 9시 오늘의 추모 알림 끄기' : '🔔 매일 아침 9시 오늘의 추모 알림 받기'; if (!ok) o.toast('알림 설정을 바꾸지 못했어요. 휴대폰 알림 허용을 확인해 주세요'); else if (was !== pushOn) o.toast(pushOn ? '매일 아침 9시에 오늘의 추모를 알려 드릴게요' : '아침 알림을 껐어요'); };
  const claim = async (task, code) => { if (done[key(task)]) return; try { const r = await o.callFn('claimMission', { kind: 'memory', task, code }); if (r && r.granted) { done[key(task)] = true; o.toast(`🕯 ${r.name} +${r.granted}P`, 2600); draw(); } else if (r && !r.reason) done[key(task)] = true; } catch (e) {} };
  panel.addEventListener('click', async (e) => {
    if (e.target.closest('[data-push]') && o.app) { o.app({ t: 'todayPush', on: !pushOn }); return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const f = figs[+b.dataset.i]; if (!f) return; const a = b.dataset.a;
    if (a === 'story') { const p = panel.querySelector(`[data-bio="${b.dataset.i}"]`); if (p) { p.hidden = false; p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } b.textContent = '읽는 중…'; setTimeout(async () => { await claim('story', f.code); b.textContent = '생전 이야기'; b.classList.add('got'); }, 8000); return; }
    if (a === 'flower') { b.disabled = true; const ok = await o.flower(f.code).catch(() => false); b.disabled = false; if (ok) { b.classList.add('got'); await claim('flower', f.code); } return; }
    if (a === 'view') { await claim('view', f.code); o.open(f.code); }
  });
  pill.onclick = sheet; pill.hidden = true;
  info(o).then((r) => { if (!r) return; logged = !!r.member; figs = r.figs || []; R = r.memR || R; done = r.done || {}; draw(); });
}
