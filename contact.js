/* 문의하기: 신청서와 같은 Web3Forms 키로 보내요. 받는 메일 주소는 Web3Forms에만 있고 이 코드에는 없어요. */
(function () {
  const C = window.STARMAP_CONFIG || {};
  const form = document.querySelector('#contact-form');
  if (!form) return;
  if (!C.web3formsKey) { form.hidden = true; document.querySelector('#contact-closed').hidden = false; return; }

  const err = document.querySelector('#contact-error');
  const btn = document.querySelector('#contact-submit');
  const val = (n) => String(new FormData(form).get(n) || '').trim();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    if (!val('name')) { err.textContent = '이름 또는 닉네임을 적어 주세요.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) { err.textContent = '답장 받을 이메일을 다시 확인해 주세요.'; return; }
    if (!val('message')) { err.textContent = '문의 내용을 적어 주세요.'; return; }
    if (!form.agree.checked) { err.textContent = '개인정보 수집에 동의해 주세요.'; return; }

    const payload = {
      access_key: C.web3formsKey,
      subject: `[별의지도 문의] ${val('name')}`,
      from_name: '별의지도 문의하기',
      replyto: val('email'),
      botcheck: form.botcheck.checked ? true : '',
      이름: val('name'),
      이메일: val('email'),
      주문번호: val('order_no') || '(없음)',
      문의: val('message'),
    };
    btn.disabled = true; btn.textContent = '보내는 중...';
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || '전송 실패');
    } catch (x) {
      console.error(x);
      err.textContent = '문의를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.';
      btn.disabled = false; btn.textContent = '문의 보내기';
      return;
    }
    form.hidden = true;
    document.querySelector('#contact-done-email').textContent = payload.이메일;
    document.querySelector('#contact-done').hidden = false;
  });
})();
