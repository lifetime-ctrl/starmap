# 자동 발송 켜기: 결제되면 리포트가 저절로 손님 메일로 가요

손님이 신청서를 쓰고 페이앱으로 결제하면, 사람 손 없이 이렇게 흘러가요.

1. 신청서는 은채 님 메일 대신 별의지도 서버(Cloudflare)에 저장돼요. 원국도 서버가 계산해요.
2. 페이앱이 "결제 완료"를 서버에 알려 줘요(결제 통보). 서버는 연동 KEY·VALUE·결제 KEY로 진짜 통보인지 확인하고, 금액이 주문과 같은지도 봐요.
3. 서월(AI)이 리포트를 써요. Anthropic의 묶음 요청(Message Batches)을 써서 요금이 절반이고, 보통 한 시간 안에 끝나요.
4. 보내기 전에 두 번 걸러요: 규칙 검사(제목·길이·금지어) + 다른 AI 검수(건강·죽음·사고·이혼 단정, 투자 권유, 확정 예언 등).
   걸리면 짚은 문장을 알려 주며 다시 쓰고(최대 2번), 그래도 걸리면 보내지 않고 은채 님께 주문번호만 알려요.
5. 통과하면 리포트를 손님 전용 링크(`/report?t=...`)에 올리고 "완성" 메일을 보내요. 손님은 화면에서 읽고 PDF로 저장해요.
6. 보낸 즉시 이름·이메일·생년월일·고민을 지워요. 리포트는 30일 뒤 지워져요. 결제 전에 멈춘 신청서는 3일 뒤 지워져요.

은채 님께 오는 알림 메일에는 주문번호, 상품, 금액, 상태만 있어요. 손님 개인정보는 보지 않아도 돼요.

`config.js`의 `autoDelivery`가 `false`인 동안에는 지금처럼(신청서 메일 + 가격별 결제 링크) 그대로예요.

---

## 준비 순서

값을 넣는 곳은 모두 **Cloudflare 대시보드 > Workers & Pages > starmap 프로젝트 > Settings > Variables and Secrets** 예요.
비밀값은 "Type: Secret"으로 넣고, Production과 Preview에 같이 넣어요. 채팅이나 GitHub에는 절대 붙여 넣지 않아요.
값을 넣은 뒤에는 **Deployments에서 최신 배포를 다시 배포(Retry deployment)** 해야 반영돼요.

### 1. 저장소(KV) 만들기 (무료)
1. Cloudflare 대시보드 > Storage & Databases > KV > Create namespace, 이름은 `starmap-orders`.
2. starmap 프로젝트 > Settings > Bindings > Add > KV namespace: Variable name `ORDERS`, namespace `starmap-orders`.

무료 한도는 하루 쓰기 1,000번이에요. 주문 한 건에 6~8번 쓰니까 하루 100건 남짓까지 무료예요.

### 2. 메일 보내는 서비스 Resend 가입 (무료)
1. resend.com 에 가입해요(구글 계정으로 가능). 무료 요금제는 한 달 3,000통, 하루 100통이에요.
2. API Keys > Create API key (권한: Sending access) → Cloudflare에 `RESEND_API_KEY` (Secret).
3. `OPERATOR_EMAIL`(Secret 아니어도 돼요)에 Resend에 가입한 메일 주소를 넣어요. 알림과 테스트 메일이 이 주소로 가요.
4. `MAIL_FROM`은 아직 비워 둬요. 도메인을 인증하기 전에는 Resend의 테스트 주소로 보내는데, 이 주소로는 가입한 본인 메일로만 보낼 수 있어요. 그래서 테스트에는 충분하지만 실제 손님에게는 못 보내요(8번).

### 3. 페이앱 연동 정보
페이앱 판매자 관리 사이트 > 설정 > 연동 정보에 있는 값을 넣어요.

| Cloudflare 이름 | 페이앱에서 |
|---|---|
| `PAYAPP_USERID` | 판매자 아이디 |
| `PAYAPP_LINKKEY` | 연동 KEY |
| `PAYAPP_LINKVAL` | 연동 VALUE |
| `PAYAPP_REQUESTKEY` | 결제 KEY (있으면. 넣으면 통보의 위조 방지 해시까지 확인해요) |

그리고 GitHub의 `config.js`에서 `payappUserid: ''` 칸에 판매자 아이디를 넣어요(결제 창을 여는 데 쓰는 공개 값이에요).

연동 정보 칸이 비어 있거나 보이지 않으면, 개인 판매자도 API 연동을 쓸 수 있는지 페이앱 고객센터(1800-3772)에 물어봐요. 공식 개발 문서에는 개인 판매자 제한이 적혀 있지 않아요.

### 4. 안전 스위치와 정기 확인
- `DELIVERY_MODE` = `test` (테스트 동안. 손님 메일 대신 `OPERATOR_EMAIL`로만 가고, 신청서도 관리자 비밀번호가 있어야 받아요)
- `TICK_SECRET` (Secret) = 아무도 모르는 긴 문자열 하나 (예: 비밀번호 생성기로 40자)
- GitHub 저장소 > Settings > Secrets and variables > Actions
  - Secrets 탭: `TICK_SECRET` = 위와 같은 값
  - Variables 탭: `SITE_URL` = `https://starmap-9xp.pages.dev` (도메인을 붙이면 그 주소)

GitHub이 10분마다 `/api/tick`을 불러서, 손님이 링크를 열지 않아도 다 쓴 리포트를 검사하고 완성 메일을 보내요.
GitHub은 저장소에 60일 동안 변화가 없으면 이 정기 작업을 멈춰요. Actions 탭에서 다시 켤 수 있어요.

`ANTHROPIC_API_KEY`와 `ADMIN_PASSWORD`는 이미 넣어 두었으니 그대로 써요.

### 5. 다시 배포
Deployments > 최신 배포 > Retry deployment.

### 6. 테스트 주문 (돈 안 들어요, AI 요금만 약 500원)
1. `https://starmap-9xp.pages.dev/order.html?auto=test` 를 열어 신청서를 써요. 관리자 비밀번호를 물어보면 넣어요.
2. "결제하기"는 누르지 않아도 돼요. 화면에 나온 주문번호를 메모해요.
3. `/admin` 작업실 맨 아래 "자동 발송 테스트"에 주문번호를 넣고 "결제된 것으로 처리".
4. 곧 `OPERATOR_EMAIL`로 "결제 확인" 메일이 와요. 보통 한 시간 안에 "완성" 메일이 와요.
5. 완성 메일의 링크로 리포트를 열어 보고, "PDF로 저장"까지 해 봐요.

### 7. (선택) 진짜 결제로 한 번 더
테스트 모드 그대로 `order.html?auto=test`에서 실제로 결제해 보면 페이앱 결제 통보까지 확인돼요. 결제 금액은 실제로 나가니, 페이앱 판매자 사이트에서 바로 취소(환불)해요. 취소하면 리포트와 정보가 지워지는지도 같이 확인돼요.

### 8. 실제 손님에게 보내려면: 도메인
Resend가 아무에게나 메일을 보내려면 내 도메인(예: `starmap.kr`)을 인증해야 해요.
1. 도메인 사기 (Cloudflare 대시보드 > Domain Registration에서 살 수 있어요. .com은 1년 약 1만 5천 원 안팎, 정확한 값은 구입 화면에서 확인).
2. Resend > Domains > Add domain → 안내하는 DNS 기록을 Cloudflare DNS에 넣어요(Cloudflare에서 산 도메인이면 Resend가 자동으로 넣어 주기도 해요).
3. 인증이 끝나면 `MAIL_FROM` = `별의지도 <report@내도메인>`.
4. (권장) 같은 도메인을 Pages 프로젝트 > Custom domains에 연결하고, `SITE_URL`도 그 주소로 바꿔요.

### 9. 켜기 (은채 님 확인 후)
1. Cloudflare `DELIVERY_MODE` = `live` → 다시 배포.
2. GitHub `config.js`에서 `autoDelivery: true`.

이제 홈의 신청서가 자동 발송으로 바뀌어요. 끄고 싶으면 `autoDelivery: false`로 되돌리면 돼요(이미 결제된 주문은 끝까지 처리돼요).

---

## 비용 (대략)
- AI: 리포트 한 건에 약 400~600원 (쓰기는 묶음 요청이라 절반 요금, 검수 포함). 다시 쓰면 그만큼 더 나가요.
- Resend, Cloudflare Pages·KV, GitHub Actions: 위 한도 안에서는 무료.
- 페이앱 수수료는 지금과 같아요.

## 문제가 생기면
- 손님이 "메일이 안 와요": 스팸함 → 그래도 없으면 주문번호로 은채 님께 문의하게 돼요. 리포트 링크는 신청 완료 화면에도 있어요.
- "자동 발송 보류" 알림이 오면: 검사에서 세 번 걸린 주문이에요. 손님에게는 "한 번 더 살펴보고 있어요" 메일이 이미 갔어요. 작업실에서 직접 쓰거나 페이앱에서 환불해 주세요(이때만 손님 정보를 보게 돼요). 보류 주문은 30일 뒤 지워져요.
- 결제 금액이 주문과 다르면 쓰지 않고 보류해요. 페이앱에서 확인 후 환불해 주세요.
