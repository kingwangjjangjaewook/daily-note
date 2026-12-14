# Daily Note — 하루의 기록

Express와 MongoDB를 이용한 학교 과제용 일기장 웹 프로젝트입니다. 일기 목록, 작성, 상세 조회, 수정, 삭제를 지원하며 날짜 및 기분을 기록하고 제목·내용을 검색할 수 있습니다. 공개 GitHub 저장소와 Vercel 배포를 위해 실제 접속 정보는 소스에 넣지 않았습니다.

## 기술 스택

- Node.js 24 / Express
- MongoDB (공식 Node.js 드라이버)
- HTML / CSS / JavaScript
- GitHub Public / Vercel

## VS Code에서 실행

1. ZIP을 풀고 VS Code에서 daily-note 폴더를 엽니다.
2. VS Code 터미널에서 `npm install`을 실행합니다.
3. `.env.example` 파일을 복사해 파일명을 `.env`로 변경합니다. 아래 환경변수 값을 자신의 설정으로 채웁니다.
4. `npm start` 실행 후 http://localhost:3000 접속합니다.
5. 로그인 없이 바로 일기를 작성합니다.

| 변수 | 입력할 값 |
|---|---|
| MONGODB_URI | MongoDB Atlas의 Drivers 메뉴에서 복사한 본인의 접속 문자열 |
| MONGODB_DB | 일기장 전용 데이터베이스 이름 (예: daily_note) |
| PORT | 로컬 포트 (기본 3000, Vercel에는 설정할 필요 없음) |

실제 DB 연결 주소와 비밀번호를 GitHub, README, 프론트엔드, 스크린샷에 넣지 마세요.

### MongoDB Atlas 준비

- https://www.mongodb.com/atlas 에서 클러스터를 준비합니다.
- Database Access에서 전용 DB에 readWrite 권한을 가진 전용 DB 사용자를 생성합니다.
- Network Access에서 실행 환경의 허용된 출발지 IP를 등록합니다. 가능하면 Vercel의 고정 출발지 IP 또는 지원되는 사설 연결을 사용하세요. 전체 인터넷을 허용하는 설정은 보안을 약화시키므로 피하세요.
- 클러스터의 Connect > Drivers에서 접속 문자열을 복사합니다. 비밀번호 및 DB명은 환경변수에서만 설정합니다.
- Vercel의 네트워크 구성이 Atlas 접근 목록과 맞지 않으면 배포는 성공해도 DB 요청이 실패할 수 있습니다.

## GitHub 공개 저장소

https://github.com/new 에서 새 저장소 이름을 daily-note로 정하고 Public을 선택합니다. 빈 저장소를 만드는 경우, README 추가 옵션은 선택하지 않습니다.

VS Code 터미널에서 프로젝트 폴더로 이동하여 아래를 순서대로 실행합니다.

```bash
git init
git add .
git status
git commit -m "Initial Daily Note project"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_ID/daily-note.git
git push -u origin main
```

YOUR_GITHUB_ID는 본인 GitHub 사용자명으로 바꿉니다. git status에 .env 또는 node_modules가 나오면 업로드를 멈추고 .gitignore를 확인합니다.

## Vercel 배포

1. https://vercel.com/new 에서 GitHub 계정으로 연결 후 daily-note 저장소를 Import합니다.
2. Framework는 Express 자동 감지 설정을 사용합니다. Root Directory는 프로젝트 루트입니다. 별도 빌드 명령이나 출력 디렉터리는 필요하지 않습니다.
3. Environment Variables에서 MONGODB_URI, MONGODB_DB 두 개를 추가합니다. 실제 값은 Vercel에 직접 입력합니다.
4. Deploy를 누릅니다. 기존 배포에 환경변수를 추가하거나 변경한 경우 다시 배포합니다.
5. 배포 URL에서 바로 일기를 작성하고, 새로고침 후 조회·수정·삭제가 모두 되는지 확인합니다.

공식 참고: https://vercel.com/docs/frameworks/backend/express

## REST API

| Method | URL | 역할 |
|---|---|---|
| GET | /api/diaries | 목록 조회 |
| GET | /api/diaries/:id | 상세 조회 |
| POST | /api/diaries | 작성 |
| PUT | /api/diaries/:id | 수정 |
| DELETE | /api/diaries/:id | 삭제 |

MongoDB의 diaries 컬렉션에는 _id, title, content, date, mood, createdAt, updatedAt 필드가 저장됩니다. 비밀번호나 DB 접속 문자열은 저장하지 않습니다. 서버에서 일기 데이터를 처리하며 브라우저는 MongoDB에 직접 연결하지 않습니다.

## 보안 및 테스트

- .gitignore 및 .vercelignore에서 비밀 파일을 제외합니다.
- DB 접속 정보는 환경변수로만 읽습니다.
- JSON 요청 검증, ObjectId 검증, 명시적 허용 필드만 DB에 전달, XSS 방지(textContent), 삭제 확인을 적용했습니다.
- 학교 과제용 공개 시연 버전으로 로그인 기능이 없습니다. 배포 URL에 접속한 누구나 일기를 조회·수정·삭제할 수 있으므로 실제 사생활이나 개인정보를 입력하지 말고 과제 전용 DB를 사용하세요.
- `npm test`: 기본적으로 인메모리 테스트 저장소에서 CRUD API와 입력 검증를 검사합니다. 별도로 TEST_MONGODB_URI를 로컬 테스트 DB 주소로 지정하면 실제 MongoDB 드라이버를 사용하는 통합 테스트가 실행됩니다. 테스트는 랜덤 이름의 독립 DB를 사용합니다.
