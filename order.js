/* 리포트 신청서: Web3Forms로 신청서를 별의지도 메일로 보내고, 결제 단계로 넘어가요 */
(function () {
  const C = window.STARMAP_CONFIG || {};
  const site = window.StarmapSite;
  const form = document.querySelector('#order-form');
  if (!form || !site) return;

  const $ = (sel) => form.querySelector(sel);
  const errorEl = document.querySelector('#form-error');
  const submit = document.querySelector('#order-submit');

  /* MBTI 16개 */
  const mbti = $('select[name="mbti"]');
  ['E', 'I'].forEach((a) => ['S', 'N'].forEach((b) => ['T', 'F'].forEach((c) => ['J', 'P'].forEach((d) => {
    const o = document.createElement('option'); o.textContent = a + b + c + d; mbti.appendChild(o);
  }))));

  /* 음력이면 윤달 체크, 시간 모름이면 시간 칸 끄기 */
  const cal = $('select[name="calendar"]');
  const leapWrap = document.querySelector('#leap-wrap');
  cal.addEventListener('change', () => { leapWrap.hidden = cal.value !== '음력'; });
  const timeUnknown = $('input[name="time_unknown"]');
  const timeInput = $('input[name="birth_time"]');
  timeUnknown.addEventListener('change', () => { timeInput.disabled = timeUnknown.checked; if (timeUnknown.checked) timeInput.value = ''; });

  const worry = $('textarea[name="worry"]');
  const count = document.querySelector('#worry-count');
  worry.addEventListener('input', () => { count.textContent = String(worry.value.length); });

  /* 오픈 전(키 없음)에는 신청서를 닫아 둬요 */
  if (!site.acceptsOrders()) {
    form.hidden = true;
    document.querySelector('#order-closed').hidden = false;
    return;
  }

  const orderNo = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `SM${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${rand}`;
  };

  const check = () => {
    const f = new FormData(form);
    if (!String(f.get('name') || '').trim()) return '이름 또는 닉네임을 적어 주세요.';
    const email = String(f.get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '이메일 주소를 다시 확인해 주세요.';
    if (email !== String(f.get('email_confirm') || '').trim()) return '두 이메일 주소가 서로 달라요.';
    if (!f.get('birth_date')) return '생년월일을 입력해 주세요.';
    if (!f.get('time_unknown') && !f.get('birth_time')) return '태어난 시간을 입력하거나 "시간을 몰라요"를 선택해 주세요.';
    if (!f.get('gender')) return '성별을 선택해 주세요.';
    if (String(f.get('worry') || '').trim().length < 5) return '고민을 조금 더 자세히 적어 주세요.';
    if (!f.get('agree_privacy') || !f.get('agree_custom') || !f.get('agree_terms')) return '필수 확인 항목 세 가지에 모두 체크해 주세요.';
    return '';
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const problem = check();
    errorEl.textContent = problem;
    if (problem) return;

    const f = new FormData(form);
    const no = orderNo();
    const payload = {
      access_key: C.web3formsKey,
      subject: `[별의지도 신청] ${no} ${String(f.get('name')).trim()}`,
      from_name: '별의지도 신청서',
      replyto: String(f.get('email')).trim(),
      botcheck: f.get('botcheck') ? true : '',
      주문번호: no,
      이름: String(f.get('name')).trim(),
      이메일: String(f.get('email')).trim(),
      생년월일: `${f.get('birth_date')} (${f.get('calendar')}${f.get('leap') ? ', 윤달' : ''})`,
      태어난시간: f.get('time_unknown') ? '모름' : f.get('birth_time'),
      성별: f.get('gender'),
      MBTI: f.get('mbti'),
      고민: String(f.get('worry')).trim(),
      동의: '개인정보 수집·이용, 개별 제작 상품 환불 제한, 이용약관·만 14세 이상 (모두 동의)',
      상품: `${(C.product || {}).name} / ${site.values.price}`,
    };

    submit.disabled = true;
    submit.textContent = '보내는 중...';
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || '전송 실패');
    } catch (err) {
      console.error(err);
      errorEl.textContent = '신청서를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.';
      submit.disabled = false;
      submit.textContent = '신청서 보내고 결제하기';
      return;
    }

    form.hidden = true;
    const done = document.querySelector('#order-done');
    done.hidden = false;
    document.querySelector('#order-no').textContent = no;
    document.querySelector('#done-email').textContent = payload.이메일;
    const url = site.payUrl();
    if (url) {
      document.querySelector('#pay-link').href = url;
    } else {
      document.querySelector('#pay-box').hidden = true;
      document.querySelector('#pay-pending').hidden = false;
    }
    done.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();
