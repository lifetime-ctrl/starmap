/* ==========================================================
   별의지도 판매 설정
   여기 빈칸("")만 채우면 홈페이지 전체(가격, 신청서, 결제 버튼, 하단 사업자 정보, 약관)에 반영돼요.
   ========================================================== */
globalThis.STARMAP_CONFIG = { // 브라우저에서는 window.STARMAP_CONFIG 와 같아요. 서버(functions/)도 이 파일을 읽어요.
  /* 상품 목록: 가격(price)이 비어 있으면(null) 홈과 신청서에 "가격 준비 중"으로 보이고 신청을 받지 않아요.
     payappUrl 은 상품마다 결제 링크가 다를 때 넣어요. 비어 있으면 아래 가격별 링크(payappLinks)를 써요. */
  products: [
    /* 정가는 nextPrice(1월 5일부터)예요. 오픈 이벤트(12/23~1/4) 동안은 아래 sale.price(9,900원)로 팔아요.
       needsWorry: 고민 칸 필수(지금은 모든 상품이 선택) / healthNote: 건강·컨디션 이야기가 있어 '의학적 진단 아님' 안내를 붙여요
       needsMbti: 지금 알고 있는 MBTI 필수 / needsPartner: 상대방 생년월일도 받아요 / monthly: 신청일부터 한 달을 풀어요 */
    {
      id: 'life',
      name: '인생 전반 리포트',
      short: '인생 전반',
      price: 19900,          // 원
      nextPrice: 19900,     // 2027년 1월 5일부터 정가 (아래 newPriceFrom)
      pages: '18쪽 이상',
      payappUrl: '',
      healthNote: true,
    },
    {
      id: 'hidden',
      name: '숨은 나 리포트',
      short: '숨은 나',
      price: 14900,
      nextPrice: 14900,
      pages: '17쪽 이상',
      payappUrl: '',
    },
    {
      id: 'love',
      name: '연애 사주 리포트',
      short: '연애 사주',
      price: 14900,
      nextPrice: 14900,
      pages: '17쪽 이상',
      payappUrl: '',
      needsPartner: true,    // 연인(또는 상대방)의 생년월일이 필요해요
    },
    {
      id: 'lead',
      name: '내가 갑이 되는 법',
      short: '내가 갑',
      price: 14900,
      nextPrice: 14900,
      pages: '17쪽 이상',
      payappUrl: '',
    },
    {
      id: 'realme',
      name: '진짜 나 리포트',
      short: '진짜 나',
      price: 14900,
      nextPrice: 14900,
      pages: '17쪽 이상',
      payappUrl: '',
      needsMbti: true,       // 지금 알고 있는 MBTI가 꼭 필요해요
    },
    {
      id: 'now',
      name: '지금의 나는? 리포트',
      short: '지금의 나',
      price: 14900,
      nextPrice: 14900,
      pages: '17쪽 이상',
      payappUrl: '',
      monthly: true,         // 신청한 날부터 한 달
      healthNote: true,
    },
    {
      id: 'crush',
      name: '짝사랑 사주 리포트',
      short: '짝사랑',
      price: 19900,
      nextPrice: 19900,
      pages: '17쪽 이상',
      payappUrl: '',
      needsPartner: true,    // 그 사람의 생년월일이 필요해요
    },
  ],
  /* 예전 상품 주소(order.html?product=charm 등)로 오면 가장 가까운 새 상품으로 보여요 */
  oldProducts: { charm: 'hidden', image: 'hidden', flirt: 'love', match: 'love', solo: 'love', mbti: 'realme', money: 'life', people: 'life', dohwa: 'hidden', career: 'life', health: 'now' },
  /* 오픈 이벤트: 이 기간(한국 시간, 마지막 날 포함)에는 모든 상품이 price 원이에요.
     화면에는 '오픈 특가 9,900원 ~1월 4일'과 '정가 ○원 (1월 5일부터)'이 보여요. 줄 긋는 이전 가격은 쓰지 않아요
     (그 가격에 실제로 판 적이 없어서요). 기간이 끝나면 저절로 정가로 바뀌어요. */
  sale: {
    name: '오픈 특가',
    price: 9900,
    from: '2026-12-23',
    until: '2027-01-04',
    payappUrl: 'https://www.payapp.kr/L/z4qCwF', // 9,900원 결제 링크
  },
  /* 이 날부터 nextPrice 가 있는 상품은 정가가 nextPrice 로 바뀌어요. 그 금액의 결제 링크를 payappLinks 에 꼭 더해요. */
  newPriceFrom: '2027-01-05',

  deliveryDays: 3,           // (더 이상 화면에 쓰지 않아요. 발송 안내는 '24시간 이내'로 바뀜)

  /* 신청서 메일 받기: web3forms.com 에서 받을 이메일을 넣으면 Access Key가 메일로 와요. 그 키를 붙여 넣어요. */
  web3formsKey: 'eaea3991-9db7-40b6-aadf-78383dc538a2',

  /* 페이앱 결제 링크: 상품 가격마다 링크가 하나씩 있어요. 결제 버튼은 신청한 상품 가격에 맞는 링크로 바로 가요.
     새 가격을 만들면 페이앱에서 그 금액의 링크를 만들어 여기에 한 줄 더해요. 맞는 링크가 없으면 "결제 링크는 이메일로 보내 드릴게요"가 나와요. */
  payappLinks: {
    14900: 'https://www.payapp.kr/L/z4qqyB',
    12900: 'https://www.payapp.kr/L/z4qqx4', // 1월 5일부터는 쓰지 않아요 (진짜 MBTI가 19,900원으로)
    10900: 'https://www.payapp.kr/L/z4qBjA', // 1월 5일부터는 쓰지 않아요 (10,900원 상품이 14,900원으로)
    19900: 'https://www.payapp.kr/L/z4qCLD', // 1월 5일부터 인생 지도·진짜 MBTI·궁합
  },
  payappUrl: '',             // (예전 방식) 모든 상품 공통 링크. 비워 두면 위 가격별 링크만 써요.

  /* 자동 발송: true 로 바꾸면 신청서가 별의지도 서버로 가고, 페이앱 결제가 확인되는 순간
     서월이 리포트를 쓰고 손님 메일로 보내요. 은채 님은 손님 정보를 보지 않아요.
     켜기 전에 docs/auto-delivery-setup.md 순서대로 준비하고 테스트 주문을 끝까지 해 봐요.
     false 이면 지금처럼 신청서가 은채 님 메일로 오고, 결제는 위 가격별 링크로 받아요. */
  autoDelivery: false,
  payappUserid: '',          // 페이앱 판매자 아이디 (결제창을 열 때 써요. 비밀번호가 아니에요)
  reportDays: 30,            // 손님 리포트 링크가 열려 있는 날 수. 지나면 리포트가 서버에서 지워져요

  /* 사업자 정보: 사업자등록증이 나오면 채워요. 빈칸은 화면에 "등록 후 기재"로 보여요. */
  business: {
    tradeName: '별의지도',
    owner: '송은채',          // 대표자
    regNo: '781-39-01544',   // 사업자등록번호
    mailOrderNo: '간이과세자 신고 면제', // 통신판매업 신고번호 (신고하면 번호로 바꿔요)
    address: '',             // 사업장 주소 (비워 두면 화면에 주소 줄이 보이지 않아요)
    email: '',               // 비워 두면 메일 주소 대신 '문의하기' 버튼이 보이고, 문의는 신청서와 같은 메일함(Web3Forms)으로 와요
    phone: '',               // 고객 문의 전화 (선택)
    privacyOfficer: '송은채', // 개인정보 보호책임자 이름
  },

  policyDate: '2027년 1월 4일', // 약관·개인정보처리방침 시행일
};
