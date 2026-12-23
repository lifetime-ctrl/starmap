/* 리포트 신청서: Web3Forms로 신청서를 별의지도 메일로 보내고, 결제 단계로 넘어가요 */
(function () {
  const C = window.STARMAP_CONFIG || {};
  const site = window.StarmapSite;
  const form = document.querySelector('#order-form');
  if (!form || !site) return;

  const $ = (sel) => form.querySelector(sel);
  const errorEl = document.querySelector('#form-error');
  const submit = document.querySelector('#order-submit');

  /* 자동 발송: config.js 의 autoDelivery 가 true 이거나, 테스트 주문(order.html?auto=test)일 때
     신청서가 은채 님 메일 대신 별의지도 서버(/api/order)로 가고, 결제가 확인되면 리포트가 자동으로 손님 메일로 가요. */
  const params = new URLSearchParams(location.search);
  const testOrder = params.get('auto') === 'test';
  const autoMode = Boolean(C.autoDelivery) || testOrder;

  /* 상품 고르기: order.html?product=charm 처럼 들어오면 그 상품이 골라져 있어요 */
  const products = site.products;
  const pick = document.querySelector('#product-pick');
  const wanted = params.get('product');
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
  /* 상품을 골라서 들어왔으면 그 상품만 보여 주고, 버튼을 누르면 전체 목록을 펼쳐요 */
  if (site.findProduct(wanted)) {
    pick.classList.add('is-collapsed');
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'pick-more';
    more.textContent = `다른 리포트로 바꾸기 (${products.length - 1}개 더 보기)`;
    more.addEventListener('click', () => { pick.classList.remove('is-collapsed'); more.remove(); });
    pick.after(more);
  }
  /* 이벤트 코드: 적용하면 { code, kind, price } 가 들어가요. 실제 사용 처리는 신청서를 보낼 때 서버가 해요 */
  let coupon = null;
  const current = () => site.findProduct(($('input[name="product"]:checked') || {}).value) || first;
  const partnerMode = () => current().target && ($('input[name="target"]:checked') || {}).value === '상대방';
  const matchMode = () => Boolean(current().needsPartner);

  const syncProduct = () => {
    const p = current();
    const partner = partnerMode();
    document.querySelector('#order-product-name').textContent = p.name;
    document.querySelector('#order-product-pages').textContent = p.pages || '';
    if (coupon && p.price) {
      document.querySelector('#order-price').textContent = coupon.price ? `${site.won(coupon.price)} (이벤트 코드)` : '0원 (당첨 코드)';
    } else {
      document.querySelector('#order-price').innerHTML = site.priceHtml(p);
    }
    document.querySelector('#pay-price').textContent = coupon && coupon.price ? site.won(coupon.price) : site.priceText(p);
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

  /* ---------- 이벤트 코드 ---------- */
  const couponBox = document.querySelector('#coupon-box');
  const couponInput = document.querySelector('#coupon-input');
  const couponMsg = document.querySelector('#coupon-msg');
  const couponHint = couponMsg.textContent;
  const couponState = (cls, msg) => {
    couponBox.classList.toggle('is-ok', cls === 'ok');
    couponBox.classList.toggle('is-bad', cls === 'bad');
    couponMsg.textContent = msg;
  };
  const askCoupon = async (body) => {
    const res = await fetch('/api/coupon', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || '코드를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    return data;
  };
  const applyCoupon = async () => {
    const code = couponInput.value.trim();
    coupon = null;
    syncProduct();
    if (!code) { couponState('', couponHint); return true; }
    couponState('', '코드를 확인하는 중이에요…');
    try {
      const d = await askCoupon({ action: 'check', code });
      coupon = { code, kind: d.kind, price: d.price };
      const until = d.expiresAt ? new Date(d.expiresAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' }) : '';
      couponState('ok', d.kind === 'free'
        ? '당첨 코드가 적용됐어요. 결제 없이 신청할 수 있어요.'
        : `코드가 적용됐어요. 어떤 리포트든 ${site.won(d.price)}이에요${until ? ` (${until}까지)` : ''}.`);
      syncProduct();
      return true;
    } catch (err) {
      couponState('bad', err.message);
      return false;
    }
  };
  document.querySelector('#coupon-apply').addEventListener('click', applyCoupon);
  couponInput.addEventListener('input', () => {
    if (coupon) { coupon = null; syncProduct(); couponState('', couponHint); }
  });
  couponInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } });

  /* 무료 풀이에서 알려 주신 정보가 있으면 미리 채워요 (빈 칸만, 고칠 수 있어요) */
  (function prefillFromReading() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem('starmap-reading') || 'null'); } catch { saved = null; }
    if (!saved || !saved.birth || !saved.birth.date) return;
    const setIfEmpty = (el, value) => { if (el && value && !el.value) el.value = value; };
    setIfEmpty($('input[name="birth_date"]'), saved.birth.date);
    if (saved.birth.calendar) { cal.value = saved.birth.calendar; leapWrap.hidden = cal.value !== '음력'; }
    const leap = $('input[name="leap"]');
    if (leap) leap.checked = Boolean(saved.birth.leap);
    if (saved.time) { setIfEmpty(timeInput, saved.time); timeUnknown.checked = false; timeInput.disabled = false; }
    else { timeUnknown.checked = true; timeInput.value = ''; timeInput.disabled = true; }
    setIfEmpty($('select[name="gender"]'), saved.gender);
    if (saved.mbti && mbti.value === '모름') mbti.value = saved.mbti;
    if (saved.worry && !worry.value) { worry.value = saved.worry; count.textContent = String(worry.value.length); }
    const note = document.createElement('p');
    note.className = 'prefill-note';
    note.textContent = '무료 풀이에서 알려 주신 생년월일과 고민을 미리 채워 두었어요. 다르면 고쳐 주세요.';
    const birthSet = document.querySelector('#birth-legend');
    if (birthSet && birthSet.parentNode) birthSet.parentNode.insertBefore(note, birthSet.nextSibling);
  })();

  /* 오픈 전(키 없음)에는 신청서를 닫아 둬요 */
  if (!autoMode && !site.acceptsOrders()) {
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
    /* 코드를 적고 '적용'을 안 눌렀으면 여기서 확인해요 */
    if (couponInput.value.trim() && !coupon && !(await applyCoupon())) {
      errorEl.textContent = '이벤트 코드를 확인해 주세요. 코드 없이 신청하려면 칸을 비워 주세요.';
      return;
    }

    if (autoMode) { await submitAuto(); return; }

    const f = new FormData(form);
    const p = current();
    const partner = partnerMode();
    const no = orderNo();

    /* 코드는 신청서를 보내기 직전에 '사용함'으로 바꾸고, 결제 링크를 받아요 */
    let used = null;
    if (coupon) {
      submit.disabled = true;
      submit.textContent = '코드 확인 중...';
      try {
        used = await askCoupon({ action: 'redeem', code: coupon.code, product: p.id, orderNo: no });
      } catch (err) {
        errorEl.textContent = err.message;
        couponState('bad', err.message);
        coupon = null; syncProduct();
        submit.disabled = false;
        submit.textContent = '신청서 보내고 결제하기';
        return;
      }
    }
    const priceLine = used
      ? (used.kind === 'free' ? `${p.name} / 0원 (당첨 코드 ${used.code}, 코드 없을 때 ${site.priceText(p)})` : `${p.name} / ${site.won(used.price)} (할인 코드 ${used.code}, 코드 없을 때 ${site.priceText(p)})`)
      : (() => {
        const x = site.pricing(p);
        return x.sale ? `${p.name} / ${site.priceText(p)} (${x.sale.name}, 정가 ${site.won(x.regular)}${x.regularFrom ? ` ${x.regularFrom}부터` : ''})` : `${p.name} / ${site.priceText(p)}`;
      })();
    const payload = {
      access_key: C.web3formsKey,
      subject: `[별의지도 신청]${used ? (used.kind === 'free' ? ' [당첨]' : ' [할인코드]') : ''} ${no} ${p.short || p.name} ${String(f.get('name')).trim()}`,
      from_name: '별의지도 신청서',
      replyto: String(f.get('email')).trim(),
      botcheck: f.get('botcheck') ? true : '',
      주문번호: no,
      상품: priceLine,
      ...(used ? { 이벤트코드: `${used.code} (${used.kind === 'free' ? '당첨, 결제 없음' : `${site.won(used.price)} 할인`})` } : {}),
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
      if (used) {
        // 신청서가 안 갔으니 코드를 되돌려서 다시 쓸 수 있게 해요
        askCoupon({ action: 'release', code: coupon.code, orderNo: no }).catch(() => {});
      }
      submit.disabled = false;
      submit.textContent = '신청서 보내고 결제하기';
      return;
    }

    form.hidden = true;
    const done = document.querySelector('#order-done');
    done.hidden = false;
    document.querySelector('#order-no').textContent = no;
    document.querySelector('#done-email').textContent = payload.이메일;
    const url = used ? used.payUrl : site.payUrl(p);
    if (used && used.kind === 'free') {
      document.querySelector('#pay-box').hidden = true;
      document.querySelector('#pay-free').hidden = false;
    } else if (url) {
      document.querySelector('#pay-link').href = url;
    } else {
      document.querySelector('#pay-box').hidden = true;
      document.querySelector('#pay-pending').hidden = false;
    }
    done.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- 자동 발송 신청 ---------- */
  const formBody = () => {
    const f = new FormData(form);
    const p = current();
    const get = (k) => (f.get(k) === null ? '' : String(f.get(k)));
    return {
      product: p.id,
      target: p.target ? (partnerMode() ? '상대방' : '나') : '나',
      partner_name: get('partner_name').trim(),
      name: get('name').trim(),
      email: get('email').trim(),
      birth_date: get('birth_date'),
      calendar: get('calendar'),
      leap: Boolean(f.get('leap')),
      birth_time: get('birth_time'),
      time_unknown: Boolean(f.get('time_unknown')),
      gender: get('gender'),
      mbti: get('mbti') === '모름' ? '' : get('mbti'),
      worry: get('worry').trim(),
      p_name: get('p_name').trim(),
      p_birth_date: get('p_birth_date'),
      p_calendar: get('p_calendar'),
      p_leap: Boolean(f.get('p_leap')),
      p_birth_time: get('p_birth_time'),
      p_time_unknown: Boolean(f.get('p_time_unknown')),
      p_gender: get('p_gender'),
      agree: {
        privacy: Boolean(f.get('agree_privacy')),
        custom: Boolean(f.get('agree_custom')),
        terms: Boolean(f.get('agree_terms')),
        partner: Boolean(f.get('agree_partner')),
      },
      botcheck: f.get('botcheck') ? '1' : '',
      coupon: coupon ? coupon.code : '',
    };
  };

  /* 페이앱 결제 창 (공식 JS: https://docs.payapp.kr/dev_center01.html) */
  const loadPayApp = () => new Promise((resolve, reject) => {
    if (window.PayApp) { resolve(window.PayApp); return; }
    const sc = document.createElement('script');
    sc.src = 'https://lite.payapp.kr/public/api/v2/payapp-lite.js';
    sc.onload = () => (window.PayApp ? resolve(window.PayApp) : reject(new Error('no PayApp')));
    sc.onerror = () => reject(new Error('load failed'));
    document.head.appendChild(sc);
  });

  const openPay = async (o) => {
    const err = document.querySelector('#auto-pay-error');
    err.textContent = '';
    if (!C.payappUserid) { err.textContent = '결제 설정이 아직 끝나지 않았어요. 잠시 뒤 다시 시도해 주세요.'; return; }
    try {
      const PayApp = await loadPayApp();
      PayApp.setParam('userid', C.payappUserid);
      PayApp.setParam('shopname', (C.business && C.business.tradeName) || '별의지도');
      PayApp.setParam('goodname', o.goodname);
      PayApp.setParam('price', String(o.price));
      PayApp.setParam('feedbackurl', o.feedbackUrl);
      PayApp.setParam('var1', o.orderNo);
      PayApp.setParam('returnurl', o.reportUrl);
      PayApp.setParam('smsuse', 'n');
      PayApp.setParam('checkretry', 'y');
      PayApp.setParam('skip_cstpage', 'y');
      if (typeof PayApp.payrequest === 'function') PayApp.payrequest();
      else PayApp.call();
    } catch (e) {
      console.error(e);
      err.textContent = '결제 창을 열지 못했어요. 광고 차단 기능을 끄고 다시 눌러 주세요.';
    }
  };

  async function submitAuto() {
    const body = formBody();
    if (testOrder) {
      let key = sessionStorage.getItem('starmap-test-key');
      if (!key) { key = window.prompt('테스트 주문이에요. 관리자 비밀번호를 넣어 주세요.') || ''; sessionStorage.setItem('starmap-test-key', key); }
      body.testKey = key;
    }
    submit.disabled = true;
    submit.textContent = '보내는 중...';
    let o;
    try {
      const res = await fetch('/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      o = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(o.error || '신청서를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    } catch (err) {
      if (testOrder && /비밀번호/.test(err.message)) sessionStorage.removeItem('starmap-test-key');
      errorEl.textContent = err.message;
      submit.disabled = false;
      submit.textContent = '신청서 보내고 결제하기';
      return;
    }
    form.hidden = true;
    const done = document.querySelector('#order-done');
    done.hidden = false;
    document.querySelector('#order-no').textContent = o.orderNo;
    document.querySelector('#pay-box').hidden = true;
    document.querySelector('#manual-delivery-hint').hidden = true;
    document.querySelector('#auto-pay').hidden = false;
    document.querySelector('#auto-price').textContent = site.won(o.price);
    document.querySelector('#auto-email').textContent = body.email;
    document.querySelector('#auto-report-link').href = o.reportUrl;
    document.querySelector('#auto-pay-btn').addEventListener('click', () => openPay(o));
    done.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
})();
