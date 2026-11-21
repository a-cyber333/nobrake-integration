# NoBrake 전장 통합

전자팀과 기계팀이 파트 현황, 이슈, 차량 적용 전 점검, 시험 결과, 회의 기록을 관리하는 웹앱입니다. 운영 환경은 Firebase Hosting, Google 로그인, Firestore로 구성되어 있습니다.

## 팀원과 개발하기

1. 운영자는 비공개 GitHub 저장소를 만들고 소스 파일을 올립니다. 저장소의 **Settings → Collaborators**에서 개발자의 GitHub 계정을 초대합니다.
2. 개발자는 초대를 수락하고 저장소를 복제합니다. 수정할 기능마다 `main`에서 새 브랜치를 만듭니다.
3. 아래 명령으로 로컬에서 화면과 기록 기능을 확인합니다. 구조에 따라 수정할 파일을 아래 표에서 찾을 수 있습니다.
4. 변경을 브랜치에 커밋하고 GitHub에 푸시한 뒤 `main`으로 Pull Request를 엽니다. 무엇을 바꿨는지와 어떻게 확인했는지를 적습니다. 검토 후 승인된 변경을 합칩니다.

```sh
git clone <비공개 저장소 주소>
cd <저장소 폴더 이름>
git switch -c feature/part-filters
node build.mjs
node preview.mjs
```

Node.js 24 이상에서 실행하고 브라우저로 `http://127.0.0.1:4178/`을 엽니다. 로컬 미리보기에는 전자팀 기본 파트와 점검 템플릿이 있고, 변경 내용은 미리보기 프로세스가 종료될 때 초기화됩니다. Google 로그인, 기계팀 전환, 접근 요청 권한은 Firebase 테스트 환경에서 확인합니다.

| 변경할 부분 | 관련 파일 |
| --- | --- |
| 대시보드, 목록, 편집 화면 | `app.js`, `style.css`, `index.html` |
| 파트와 기록 생성·수정·삭제 | `workspace-data.js`, `firebase-workspace.js` |
| Google 로그인과 팀 전환 | `firebase-app.js` |
| 접근 요청·승인 | `firebase-access.js`, `firestore.rules` |
| Firebase 배포 빌드 | `build-firebase.mjs`, `firebase.json` |

`main`에 합친 변경은 빌드와 기본 검사를 통과하면 Firebase Hosting에 배포됩니다. 로그인과 접근 설정이 바뀌는 경우에는 운영자 확인이 필요합니다. [Firebase 배포 안내](FIREBASE.md)를 참고하세요. 운영 데이터, 계정 인증 파일, 배포용 압축 파일은 저장소에 올리지 않습니다.
