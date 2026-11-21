# NoBrake 전장 통합 Firebase 배포

Firebase Hosting에서 기존 NoBrake 웹앱을 실행합니다. Google 계정으로 인증한 뒤 등록된 팀원만 공동 Firestore 데이터베이스에서 현황을 읽고 저장할 수 있습니다.

1. [Firebase 콘솔](https://console.firebase.google.com/)에서 운영할 프로젝트를 열고 웹 앱을 등록합니다.
2. Authentication의 **Sign-in method**에서 Google을 활성화합니다. Firestore Database를 프로덕션 모드로 생성합니다.
3. Firestore의 **Data**에서 `nobrakeMembers` 컬렉션에 팀원별 문서를 추가합니다. 문서 ID는 로그인에 사용할 Google 이메일을 소문자로 적고, 필드는 `active: true`를 입력합니다. 사용 권한을 해제하려면 `active`를 `false`로 바꿉니다. 웹앱에서는 이 목록을 바꿀 수 없습니다.
4. 이 프로젝트 폴더에서 `npx firebase-tools login`으로 프로젝트 관리자 계정에 연결합니다. `npx firebase-tools deploy --project <프로젝트 ID> --only firestore:rules,firestore:indexes,hosting`으로 배포합니다. Hosting 빌드는 배포 명령이 실행합니다.
5. 출력된 `web.app` 주소에서 등록된 Google 계정으로 로그인합니다. 계정 A가 임시 기록을 저장한 뒤 계정 B에서 다시 불러와 같은 값이 보이는지 확인합니다. 미등록 계정으로 로그인하면 기록이 표시되지 않아야 합니다.

Firebase 앱은 배포 주소에서 프로젝트 연결 정보를 가져옵니다. Firestore에는 첫 저장 시 초기 파트와 점검 템플릿이 함께 저장됩니다.

## 사이트에서 접근 요청 처리

미등록 팀원은 Google 로그인 후 **접근 요청**을 누릅니다. 운영자는 사이트 상단의 **접근 요청**에서 대기 목록을 열고 승인하거나 거절합니다. 승인된 팀원은 신청 화면의 **다시 확인**을 눌러 입장합니다. 승인하면 전자팀과 기계팀 공간에 모두 접근할 수 있습니다.

운영자 버튼을 활성화하려면 Firestore 콘솔의 `nobrakeAdmins`에 운영자의 Google 이메일을 소문자 문서 ID로 등록하고 `active`를 불리언 `true`로 설정합니다. 운영자는 `nobrakeMembers`에도 활성 상태로 등록돼 있어야 합니다.

## GitHub에서 자동 배포

Pull Request에서는 배포용 파일을 만들고 기본 검사를 실행합니다. `main`에 합쳐진 변경은 같은 검사를 통과한 뒤 Firebase Hosting으로 배포합니다. 운영 기록과 Firestore 규칙은 Hosting 배포에 포함되지 않습니다.

로그인, 접근 요청, Firestore 규칙이나 Firebase 설정 파일이 바뀌면 운영자 검토 전까지 Hosting 배포도 멈춥니다. 검토를 마치고, 필요한 경우 Firestore 규칙과 색인을 먼저 수동 배포하세요. 신뢰하는 커밋에서 `node scripts/check-access-config.mjs`를 실행하고 결과를 GitHub 저장소의 **Actions 변수** `NOBRAKE_ACCESS_SHA256`에 저장한 뒤 **Actions → NoBrake Hosting → Run workflow → main**을 실행하면 Hosting 배포를 다시 시도합니다.

- [Google 로그인 설정](https://firebase.google.com/docs/auth/web/google-signin)
- [Firebase Hosting 시작하기](https://firebase.google.com/docs/hosting/quickstart)
- [Firestore 접근 규칙](https://firebase.google.com/docs/firestore/security/get-started)
