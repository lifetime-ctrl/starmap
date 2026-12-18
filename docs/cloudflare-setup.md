# Cloudflare로 옮기고 AI 초안 켜기

Claude API 키는 손님 브라우저에 보이면 안 돼서, 키를 서버(Cloudflare Pages Functions)에만 넣어 둬요.
아래 단계는 모두 직접 하시는 부분이에요. 가입, 결제, 키 만들기는 대신해 드릴 수 없어요.
대시보드 메뉴 이름은 조금 바뀌어 있을 수 있어요.

## 1. Cloudflare에 사이트 연결 (무료)

1. Cloudflare에 가입하고 로그인해요.
2. **Workers & Pages → Create → Pages → Connect to Git** 에서 GitHub를 연결하고 `lifetime-ctrl/starmap` 저장소를 골라요.
3. 빌드 설정을 이렇게 넣어요.
   - Production branch: `main`
   - Framework preset: `None`
   - Build command: `npm run build`
   - Build output directory: `dist`
4. 저장하면 첫 배포가 돌아가고 `프로젝트이름.pages.dev` 주소가 생겨요.

PR을 합치기 전에도, Cloudflare가 브랜치마다 미리보기 주소를 만들어 줘서 먼저 확인해 볼 수 있어요.

## 2. Anthropic API 키 만들기 (유료)

1. Anthropic의 Claude Console에 가입하고 결제 수단을 등록해요. 선불 크레딧을 조금 충전해 두면 돼요.
2. 설정에서 **월 사용 한도(spend limit)** 를 낮게 걸어 두는 걸 권해요. 예상보다 많이 쓰는 일을 막아 줘요.
3. **API Keys → Create Key** 로 키를 만들어요. 키는 한 번만 보이니 바로 다음 단계에 붙여 넣어요.
4. 키는 채팅, 메일, 저장소 어디에도 적지 마세요.

## 3. Cloudflare에 비밀값 넣기

Cloudflare 프로젝트 → **Settings → Variables and Secrets** 에서 아래 두 개를 **Secret** 으로 추가해요.
Production과 Preview 둘 다 넣어야 미리보기 주소에서도 돼요.

| 이름 | 값 |
|---|---|
| `ANTHROPIC_API_KEY` | 2단계에서 만든 키 |
| `ADMIN_PASSWORD` | 작업실에서 쓸 비밀번호 (직접 정하기, 길게) |

넣은 뒤 **Deployments → 최근 배포 → Retry deployment** 로 한 번 다시 배포해요.

## 4. 작업실에서 초안 만들기

1. `프로젝트이름.pages.dev/admin` 에 들어가요. 검색에는 안 나오게 막아 뒀어요.
2. 관리자 비밀번호 → 주문 정보 → **원국 계산** → **AI 초안 만들기** 순서로 눌러요.
3. 초안을 읽고 고친 뒤 **PDF 미리보기·저장** 을 눌러 PDF로 저장해요. 인쇄 창에서 '배경 그래픽'을 켜 주세요.
4. 한 번 만들 때마다 화면에 실제 요금이 나와요. 예상은 건당 400~800원 정도예요.

## 5. 주소 옮기기 (나중에)

Cloudflare 주소가 잘 되는 걸 확인한 뒤에, GitHub Pages를 끄고 홍보 링크를 새 주소로 바꾸면 돼요.
도메인을 사면 Cloudflare 프로젝트의 **Custom domains** 에서 연결해요.

## 개발자용 메모

- 서버 코드: `functions/api/draft.js` (모델 `claude-opus-5-5`, 거절 시 자동 대체 모델 사용)
- 작업실 화면: `admin.html`, `admin.js`, `admin.css`
- 계산 확인: `npm test`
- 로컬 실행: `npx wrangler pages dev dist` (비밀값은 `.dev.vars` 파일에, 이 파일은 저장소에 올리지 않아요)
