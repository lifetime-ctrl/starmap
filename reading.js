/* 서월이 풀이해 주는 화면 (무료 풀이)
   첫 화면의 기록실에서 받은 정보는 이 탭의 sessionStorage 에만 있어요(서버로 보내지 않아요).
   그 정보로 원국을 다시 계산해서, 서월이 한 마디씩 풀어 줘요. */
(() => {
  'use strict';
  const host = document.getElementById('talk');
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem('starmap-reading') || 'null'); } catch { saved = null; }
  const empty = () => window.StarmapTalk.play(host, [{
    pose: 'greet', title: '서월의 기록실',
    lines: ['어서 오세요. 아직 펼친 지도가 없네요.', '태어난 날을 알려 주시면 제가 바로 펼쳐 드릴게요.'],
    actions: '<a class="talk-btn is-gold" href="index.html#report">태어난 날 알려 주기</a>',
  }]);
  if (!saved || !saved.birth || !window.StarmapSaju || !window.StarmapFree) { empty(); return; }
  let saju;
  try {
    saju = window.StarmapSaju.compute({ date: saved.birth.date, calendar: saved.birth.calendar, leap: !!saved.birth.leap, time: saved.time || null, gender: saved.gender || '' });
  } catch (err) {
    console.error('사주원국 계산 실패', err);
    empty();
    return;
  }
  window.StarmapTalk.play(host, window.StarmapFree.buildScenes(saju, { mbti: saved.mbti || '', worry: saved.worry || '' }));
})();
