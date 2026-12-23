# 이벤트 코드 (일회용 할인·당첨 코드)

신청서에 **이벤트 코드** 칸이 생겨요.

- **할인 코드**: 어떤 리포트든 9,900원. 신청서를 보내면 9,900원 페이앱 결제 링크로 가요.
- **당첨 코드**: 결제 없이 신청돼요. 추첨 당첨자에게 드려요.
- 코드는 한 번만 쓸 수 있어요. 신청서를 보내는 순간 '사용함'으로 바뀌어요.
- 신청 메일 제목에 `[할인코드]` 또는 `[당첨]`이 붙고, 본문에 코드와 정가가 같이 적혀요.

## 처음 한 번 할 설정 (Cloudflare 대시보드, 직접)

### 1. 저장소(KV) 연결
자동 발송 준비(`auto-delivery-setup.md` 1번)를 이미 했다면 건너뛰어요. 코드도 같은 저장소를 써요.
1. Storage & Databases → KV → Create namespace, 이름 `starmap-orders`
2. starmap 프로젝트 → Settings → Bindings → Add → KV namespace
   Variable name `ORDERS`, namespace `starmap-orders` (Production, Preview 둘 다)

### 2. 9,900원 결제 링크 넣기
starmap 프로젝트 → Settings → Variables and Secrets → Add
- 이름: `COUPON_PAYAPP_URL`
- 값: 페이앱에서 만든 9,900원 링크 (https://www.payapp.kr/L/... )
- 종류: **Secret**, Production과 Preview 둘 다

이 링크는 `config.js`나 저장소에 적지 않아요. 저장소가 공개라서, 적으면 코드 없이도 누구나 9,900원으로 결제할 수 있어요.
설정에만 넣으면 맞는 코드를 넣은 손님에게만 보여요.

### 3. 다시 배포
Deployments → 최근 배포 → Retry deployment

## 코드 만들기 (작업실)
1. `/admin` → 맨 위에 관리자 비밀번호
2. **이벤트 코드** 칸에서 종류·개수·사용 기한·메모를 넣고 **코드 만들기**
3. 새 코드가 나오면 **새 코드 복사** → 한 사람에게 하나씩 DM으로 보내요
4. **목록 보기**로 어떤 코드를 언제, 어느 상품·주문번호에 썼는지 봐요

## 알아 둘 점
- 페이앱 링크는 고정 금액 링크라, 코드를 쓴 손님이 링크를 남에게 넘기면 그 사람도 9,900원으로 결제할 수는 있어요.
  9,900원 결제가 들어오면 신청 메일에 `[할인코드]`가 있는지 확인해 주세요. 없으면 확인 메일을 보내거나 환불해요.
- 신청서 전송이 실패하면 코드는 30분 안에 저절로 되돌아가요.
- 코드는 사용 기한이 지나고 30일 뒤 저장소에서 저절로 지워져요.
- 자동 발송(autoDelivery)을 켜면 할인 코드는 결제 금액 9,900원으로 그대로 돼요. 당첨 코드는 자동 접수에서 받지 않아요.

## 개발자용 메모
- `server/coupons.js`(KV 키 `c:<8자리>`), `functions/api/coupon.js`(손님: check/redeem/release), `functions/api/coupons.js`(관리자: create/list)
- 확인: `node tests/coupon-check.mjs`
- KV는 지역 간 반영이 최대 1분쯤 늦을 수 있어서, 아주 드물게 같은 코드가 거의 동시에 두 번 쓰일 수 있어요. 목록에서 확인돼요.
