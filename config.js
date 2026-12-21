/* ==========================================================
   별의지도 판매 설정
   여기 빈칸("")만 채우면 홈페이지 전체(가격, 신청서, 결제 버튼, 하단 사업자 정보, 약관)에 반영돼요.
   ========================================================== */
window.STARMAP_CONFIG = {
  /* 상품 목록: 가격(price)이 비어 있으면(null) 홈과 신청서에 "가격 준비 중"으로 보이고 신청을 받지 않아요.
     payappUrl 은 상품마다 결제 링크가 다를 때 넣어요. 비어 있으면 아래 공통 payappUrl 을 써요. */
  products: [
    {
      id: 'life',
      name: '서월의 인생 지도 리포트',
      short: '인생 지도',
      price: 14900,          // 원
      pages: '약 13쪽',
      payappUrl: '',
    },
    {
      id: 'charm',
      name: '내 숨은 매력 리포트',
      short: '숨은 매력',
      price: 9900,           // 원
      pages: '약 11쪽',
      payappUrl: '',
    },
    {
      id: 'image',
      name: '내 숨은 이미지 리포트',
      short: '숨은 이미지',
      price: 9900,           // 원
      pages: '약 11쪽',
      payappUrl: '',
    },
    {
      id: 'flirt',
      name: '숨은 바람기 리포트',
      short: '숨은 바람기',
      price: 9900,           // 원
      pages: '약 10쪽',
      payappUrl: '',
      target: true,          // 나 또는 상대방의 사주로 풀어요
    },
    {
      id: 'mbti',
      name: '나의 진짜 MBTI 리포트',
      short: '진짜 MBTI',
      price: 12900,          // 원
      pages: '약 12쪽',
      payappUrl: '',
      needsMbti: true,       // 지금 알고 있는 MBTI가 꼭 필요해요
    },
    {
      id: 'love',
      name: '연애 사주 리포트',
      short: '연애',
      price: 9900,          // 원
      pages: '약 10쪽',
      payappUrl: '',
    },
    {
      id: 'match',
      name: '궁합 사주 리포트',
      short: '궁합',
      price: 14900,          // 원
      pages: '약 10쪽',
      payappUrl: '',
      needsPartner: true,    // 두 사람의 생년월일이 필요해요
    },
    {
      id: 'money',
      name: '금전 사주 리포트',
      short: '금전',
      price: 9900,          // 원
      pages: '약 10쪽',
      payappUrl: '',
    },
    {
      id: 'people',
      name: '인간관계 사주 리포트',
      short: '인간관계',
      price: 9900,          // 원
      pages: '약 10쪽',
      payappUrl: '',
    },
    {
      id: 'dohwa',
      name: '도화 사주 리포트',
      short: '도화',
      price: 9900,          // 원
      pages: '약 9쪽',
      payappUrl: '',
    },
    {
      id: 'career',
      name: '직업·진로 사주 리포트',
      short: '직업·진로',
      price: 9900,          // 원
      pages: '약 10쪽',
      payappUrl: '',
    },
    {
      id: 'health',
      name: '건강 사주 리포트',
      short: '건강',
      price: 9900,          // 원
      pages: '약 9쪽',
      payappUrl: '',
    },
  ],
  deliveryDays: 3,           // 결제 확인 후 영업일

  /* 신청서 메일 받기: web3forms.com 에서 받을 이메일을 넣으면 Access Key가 메일로 와요. 그 키를 붙여 넣어요. */
  web3formsKey: 'eaea3991-9db7-40b6-aadf-78383dc538a2',

  /* 페이앱 공통 결제 링크: 판매자 심사가 끝나면 받는 결제 링크(https://...)를 붙여 넣어요. 상품마다 금액이 다르면 위 상품별 payappUrl 을 채워요. */
  payappUrl: 'https://www.payapp.kr/L/z4qqqC', // 결제 화면에서 손님이 9,900 / 12,900 / 14,900원 중 상품 금액을 골라요

  /* 사업자 정보: 사업자등록증이 나오면 채워요. 빈칸은 화면에 "등록 후 기재"로 보여요. */
  business: {
    tradeName: '별의지도',
    owner: '',               // 대표자
    regNo: '',               // 사업자등록번호 000-00-00000
    mailOrderNo: '',         // 통신판매업 신고번호 (간이과세자면 '간이과세자 신고 면제'처럼 적어요)
    address: '',             // 사업장 주소
    email: '',               // 고객 문의 이메일
    phone: '',               // 고객 문의 전화 (선택)
    privacyOfficer: '',      // 개인정보 보호책임자 이름
  },

  policyDate: '2027년 1월 4일', // 약관·개인정보처리방침 시행일
};
