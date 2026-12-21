/* 리포트 신청서: Web3Forms로 신청서를 별의지도 메일로 보내고, 결제 단계로 넘어가요 */
(function () {
  const C = window.STARMAP_CONFIG || {};
  const site = window.StarmapSite;
  const form = document.querySelector('#order-form');
  if (!form || !site) return;

  const $ = (sel) => form.querySelector(sel);
  const errorEl = document.querySelector('#form-error');
  const submit = document.querySelector('#order-submit');

  /* 상품 고르기: order.html?product=charm 처럼 들어오면 그 상품이 골라져 있어요 */
  const products = site.products;
  const pick = document.querySelector('#product-pick');
  const wanted = new URLSearchParams(location.search).get('product');
  const first = site.findProduct(wanted) || products[0];
  products.forEach((p) => {
    const label = document.createElement('label');
    label.className = 'pick-card';
    label.innerHTML = '<input type="radio" name="product"><span class="pick-name"></span><span class="pick-meta"></span>';
    const input = label.querySelector('input');
    input.value = p.id;
    input.checked = p === first;
    label.querySelector('.pick-name').textContent = p.name;
    label.querySelector('.pick-meta').textContent = `${site.priceText(p)} · ${p.pages || ''}`;
    if (!p.price) label.classList.add('is-soon');
    pick.appendChild(label);
  });
  const current = () => site.findProduct(($('input[name="product"]:checked') || {}).value) || first;
  const partnerMode = () => current().target && ($('input[name="target"]:checked') || {}).value === '상대방';
  const matchMode = () => Boolean(current().needsPartner);

  const syncProduct = () => {
    const p = current();
    const partner = partnerMode();
    document.querySelector('#order-product-name').textContent = p.name;
    document.querySelector('#order-product-pages').textContent = p.pages || '';
    document.querySelector('#order-price').textContent = site.priceText(p);
    document.querySelector('#pay-price').textContent = site.priceText(p);
    document.querySelector('#target-pick').hidden = !p.target;
    document.querySelector('#partner-wrap').hidden = !partner;
    document.querySelector('#partner-agree-wrap').hidden = !(partner || matchMode());
    document.querySelector('#partner-birth').hidden = !matchMode();
    document.querySelector('#health-note').hidden = p.id !== 'health';
    document.querySelector('#birth-legend').textContent = partner ? '02 · 상대방이 태어난 순간' : '02 · 태어난 순간';
    if (matchMode()) document.querySelector('#birth-legend').textContent = '02 · 내가 태어난 순간';
    document.querySelector('#mbti-label').textContent = p.needsMbti ? '지금 알고 있는 내 MBTI (필수)' : (partner ? '상대방 MBTI' : 'MBTI');
    const worryNeeded = p.id === 'life';
    document.querySelector('#worry-required').textContent = worryNeeded ? '필수' : '선택';
    document.querySelector('#worry-label').textContent = worryNeeded ? '요즘 가장 큰 고민을 적어 주세요' : '서월에게 더 묻고 싶은 것이 있으면 적어 주세요';
    worry.required = worryNeeded;
    pick.querySelectorAll('.pick-card').forEach((c) => c.classList.toggle('is-on', c.querySelector('input').checked));
  };

  /* MBTI 16개 */
  const mbti = $('select[name="mbti"]');
  ['E', 'I'].forEach((a) => ['S', 'N'].forEach((b) => ['T', 'F'].forEach((c) => ['J', 'P'].forEach((d) => {
    const o = document.createElement('option'); o.textContent = a + b + c + d; mbti.appendChild(o);
  }))));

  /* 음력이면 윤달 체크, 시간 모름이면 시간 칸 끄기 */
  const cal = $('select[name="calendar"]');
  const leapWrap = document.querySelector('#leap-wrap');
  cal.addEventListener('change', () => { leapWrap.hidden = cal.value !== '음력'; });
  const pCal = $('select[name="p_calendar"]');
  pCal.addEventListener('change', () => { document.querySelector('#p-leap-wrap').hidden = pCal.value !== '음력'; });
  const pUnknown = $('input[name="p_time_unknown"]');
  const pTime = $('input[name="p_birth_time"]');
  pUnknown.addEventListener('change', () => { pTime.disabled = pUnknown.checked; if (pUnknown.checked) pTime.value = ''; });
  const timeUnknown = $('input[name="time_unknown"]');
  const timeInput = $('input[name="birth_time"]');
  timeUnknown.addEventListener('change', () => { timeInput.disabled = timeUnknown.checked; if (timeUnknown.checked) timeInput.value = ''; });

  const worry = $('textarea[name="worry"]');
  const count = document.querySelector('#worry-count');
  worry.addEventListener('input', () => { count.textContent = String(worry.value.length); });

  form.addEventListener('change', (e) => { if (e.target.name === 'product' || e.target.name === 'target') syncProduct(); });
  syncProduct();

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
    const p = current();
    if (!p.price) return `${p.name}는 아직 가격을 정하는 중이라 신청을 받지 않아요.`;
    if (!String(f.get('name') || '').trim()) return '이름 또는 닉네임을 적어 주세요.';
    const email = String(f.get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '이메일 주소를 다시 확인해 주세요.';
    if (email !== String(f.get('email_confirm') || '').trim()) return '두 이메일 주소가 서로 달라요.';
    if (!f.get('birth_date')) return '생년월일을 입력해 주세요.';
    if (!f.get('time_unknown') && !f.get('birth_time')) return '태어난 시간을 입력하거나 "시간을 몰라요"를 선택해 주세요.';
    if (partnerMode() && !String(f.get('partner_name') || '').trim()) return '상대방 이름 또는 닉네임을 적어 주세요.';
    if (!f.get('gender')) return '성별을 선택해 주세요.';
    if (matchMode()) {
      if (!String(f.get('p_name') || '').trim()) return '상대방 이름 또는 닉네임을 적어 주세요.';
      if (!f.get('p_birth_date')) return '상대방 생년월일을 입력해 주세요.';
      if (!f.get('p_time_unknown') && !f.get('p_birth_time')) return '상대방이 태어난 시간을 입력하거나 "시간을 몰라요"를 선택해 주세요.';
      if (!f.get('p_gender')) return '상대방 성별을 선택해 주세요.';
    }
    if (p.needsMbti && f.get('mbti') === '모름') return '지금 알고 있는 MBTI를 골라 주세요. 이 리포트는 그 MBTI와 사주를 비교해요.';
    if (p.id === 'life' && String(f.get('worry') || '').trim().length < 5) return '고민을 조금 더 자세히 적어 주세요.';
    if (!f.get('agree_privacy') || !f.get('agree_custom') || !f.get('agree_terms')) return '필수 확인 항목에 모두 체크해 주세요.';
    if ((partnerMode() || matchMode()) && !f.get('agree_partner')) return '상대방 정보에 관한 확인 항목에 체크해 주세요.';
    return '';
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const problem = check();
    errorEl.textContent = problem;
    if (problem) return;

    const f = new FormData(form);
    const p = current();
    const partner = partnerMode();
    const no = orderNo();
    const payload = {
      access_key: C.web3formsKey,
      subject: `[별의지도 신청] ${no} ${p.short || p.name} ${String(f.get('name')).trim()}`,
      from_name: '별의지도 신청서',
      replyto: String(f.get('email')).trim(),
      botcheck: f.get('botcheck') ? true : '',
      주문번호: no,
      상품: `${p.name} / ${site.priceText(p)}`,
      상품코드: p.id,
      풀이대상: p.target ? (partner ? `상대방 (${String(f.get('partner_name')).trim()})` : '나') : '나',
      이름: String(f.get('name')).trim(),
      이메일: String(f.get('email')).trim(),
      [partner ? '상대방_생년월일' : '생년월일']: `${f.get('birth_date')} (${f.get('calendar')}${f.get('leap') ? ', 윤달' : ''})`,
      [partner ? '상대방_태어난시간' : '태어난시간']: f.get('time_unknown') ? '모름' : f.get('birth_time'),
      [partner ? '상대방_성별' : '성별']: f.get('gender'),
      MBTI: f.get('mbti'),
      ...(matchMode() ? {
        상대방: String(f.get('p_name')).trim(),
        상대방_생년월일: `${f.get('p_birth_date')} (${f.get('p_calendar')}${f.get('p_leap') ? ', 윤달' : ''})`,
        상대방_태어난시간: f.get('p_time_unknown') ? '모름' : f.get('p_birth_time'),
        상대방_성별: f.get('p_gender'),
      } : {}),
      고민: String(f.get('worry')).trim() || '(적지 않음)',
      동의: `개인정보 수집·이용, 개별 제작 상품 환불 제한, 이용약관·만 14세 이상${partner || matchMode() ? ', 상대방 정보 이용 확인' : ''} (모두 동의)`,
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
    const url = site.payUrl(p);
    if (url) {
      document.querySelector('#pay-link').href = url;
    } else {
      document.querySelector('#pay-box').hidden = true;
      document.querySelector('#pay-pending').hidden = false;
    }
    done.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();
