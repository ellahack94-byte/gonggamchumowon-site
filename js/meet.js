/* 12/14 가족 부르기: 지금 내가 있는 자리로 오는 링크를 만들어 보낸다. 링크를 연 가족은 그 자리 곁에서 시작한다.
   링크에는 공간 이름과 자리(소수 첫째 자리까지)만 담는다. 이름·계정 정보는 담지 않는다. */
(function () {
  function read() {
    try { var m = new URLSearchParams(location.search).get('meet'); if (!m) return null; var a = m.split(',').map(Number);
      if (a.length !== 2 || !isFinite(a[0]) || !isFinite(a[1]) || Math.abs(a[0]) > 90 || Math.abs(a[1]) > 90) return null; return { x: a[0], z: a[1] }; } catch (e) { return null; }
  }
  function link(x, z) { var u = new URL(location.href); var keep = new URLSearchParams(); keep.set('meet', x.toFixed(1) + ',' + z.toFixed(1)); return u.origin + u.pathname + '?' + keep.toString(); }
  function sheet(text) {
    var old = document.getElementById('meet-sheet'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'meet-sheet'; d.className = 'sheet';
    d.innerHTML = '<div class="panel" role="dialog" aria-modal="true" aria-labelledby="mt-t"><button class="x" data-close aria-label="닫기">✕</button><h2 id="mt-t">가족 부르기</h2><p>아래 글을 복사해 가족 단톡방이나 문자로 보내 주세요. 링크를 누르면 지금 내 자리 곁에서 시작해요.</p><textarea id="mt-text" readonly rows="4" style="width:100%;box-sizing:border-box;border-radius:12px;padding:10px;font:inherit;background:rgba(255,255,255,.08);color:inherit;border:1px solid rgba(255,255,255,.25)"></textarea><button class="btn main" id="mt-copy" style="width:100%;margin-top:10px">복사하기</button></div>';
    document.body.appendChild(d); var ta = d.querySelector('#mt-text'); ta.value = text;
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) d.remove(); });
    d.querySelector('#mt-copy').onclick = function () { var b = this; var done = function () { b.textContent = '복사했어요'; }; try { navigator.clipboard.writeText(text).then(done, function () { ta.select(); done(); }); } catch (e) { ta.select(); try { document.execCommand('copy'); } catch (er) {} done(); } };
  }
  // where: '기억의 동산' 등, x/z: 지금 자리, name: 내 이름표(없으면 비움)
  function invite(where, x, z, name) {
    var url = link(x, z), text = (name ? name + ' 님이 ' : '') + '공감 추모원 ' + where + '에서 기다리고 있어요. 함께 기억해요.\n' + url;
    var ch = window.ChumowonPlaza || window.ChumowonApp;
    if (navigator.share && !ch) { navigator.share({ title: '공감 추모원 ' + where, text: text }).catch(function () { sheet(text); }); return; }
    sheet(text);
  }
  window.CMMeet = { read: read, invite: invite, link: link };
})();
