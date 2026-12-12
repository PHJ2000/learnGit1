# 갈피 1.0 · Learn Git

파이썬 예제를 고치며 **무슨 줄이 다음 커밋에 들어갈지** 확인하는 오프라인 Git 실습실입니다. 코드와 안내 문서가 동시에 바뀐 첫 화면에서 코드 한 파일만 골라 커밋해 보세요. 직접 만든 이력을 실제 Git으로 옮길 수도 있습니다.

**[Galpi.html](Galpi.html) 한 파일을 내려받아 브라우저로 여세요.** GitHub에서는 파일 페이지의 원본 다운로드 버튼을 사용합니다. 처음부터 인터넷, 계정, Git 설치 없이 수업과 자유 실습을 이용할 수 있습니다. 파일 미리보기 앱이 열리면 JavaScript를 지원하는 데스크톱 브라우저로 여세요.

![hello.py의 추가된 줄과 이전 세 커밋, 다음 단계가 나란히 보이는 갈피 실습실](docs/workspace.png)

## 처음 3분

1. **명령 넣기**를 누르고 Enter로 `git status`를 실행합니다. 파일 이름 앞 두 칸은 각각 스테이지와 작업 파일의 변경 상태입니다. [Git 상태 표기](https://git-scm.com/docs/git-status)
2. `git add hello.py`를 입력하거나 **파일 → hello.py → 등록**을 누릅니다. 창이 좁으면 목표 아래의 **파일 · 명령창 · 이력** 탭으로 오갑니다. [등록할 때 선택되는 내용](https://git-scm.com/docs/git-add)
3. `git diff --staged`로 확인합니다. `+    print_git()` 줄이 보여야 합니다. `README.md`까지 등록했다면 `git restore --staged README.md`로 안내 문서의 등록만 취소합니다. [파일과 스테이지 복원](https://git-scm.com/docs/git-restore)
4. `git commit -m "Git 인사도 출력"`을 실행합니다. 커밋을 누르면 부모와 달라진 줄이 보입니다. `git status`로 아직 남아 있는 변경을 확인하고 **확인 문제**를 풀어 보세요.

명령을 다시 쓰려면 입력창에서 ↑ 또는 ↓를 누릅니다. 편집 중 Ctrl+S 또는 ⌘+S는 실습 파일에 반영합니다. **힌트 보기**는 현재 상태에서 예시를 시험해 본 뒤 명령을 제안합니다. 단계가 꼬이면 알려 주는 시점으로 돌아가거나 **실습 기록**에서 임의의 활동 직후를 고르세요. 되돌린 뒤 새 활동을 하면 그 뒤의 기록은 사라집니다. 연습 기록의 되돌리기는 갈피의 기능입니다.

## 수업 선택

16개 수업의 56단계를 원하는 순서로 풀 수 있습니다. 과제별 저장소가 독립적입니다. 예시 명령을 따라가거나 파일 탭과 브랜치 도구를 섞어 쓰세요. 단계마다 저장소의 변화를 확인하고, 특정 명령으로 결과를 읽는 과제에서는 명령도 검사합니다.

| 수업 | 다루는 내용 | CLI용 ID |
| --- | --- | --- |
| 기록의 기본 | 선택 커밋, 최초 커밋, 등록 뒤의 편집 | `select` `init` `snapshot` |
| 변경 관리 | 복원, 로그 추적 중단, 마지막 커밋 수정 | `restore` `ignore` `amend` |
| 브랜치와 병합 | 분기, 빨리 감기, 부모가 둘인 병합, 충돌 | `branch` `fast-forward` `merge` `conflict` |
| 이력 탐색 | 상쇄 커밋, 태그와 분리된 HEAD | `revert` `explore` |
| 협업 | 가상 복제, 가져오기, 업스트림, 이력 합치기 | `clone` `fetch` `publish` `together` |
| 자유 실습 | 새 파일과 브랜치, 동료 커밋, 직접 만든 저장소 | `play` |

### 충돌을 읽는 방법

`conflict`에서 `git merge welcome`을 실행하고 **직접 편집**을 엽니다. 양쪽과 공통 조상의 문장을 비교하세요. `git ls-files -u`와 `git show :1:README.md`도 지원합니다. 번호 1은 공통 조상, 2는 현재 쪽, 3은 합쳐 오는 쪽입니다. [Git의 인덱스 정보](https://git-scm.com/docs/git-ls-files) · [버전 지정 문법](https://git-scm.com/docs/gitrevisions)

![같은 문장의 두 버전과 공통 조상, 직접 고칠 수 있는 최종 내용](docs/conflict.png)

충돌 표시를 지우고 두 인사를 한 줄에 넣으세요. `git add README.md` 후 `git commit -m "제목 통합"`으로 두 부모가 연결되는지 확인합니다. 다시 시작하려면 해결 전 `git merge --abort` 또는 실습 기록을 이용합니다. [병합 설명](https://git-scm.com/docs/git-merge)

### 동료의 수정과 내 변경

자유 실습의 **이력 → 동료 작업**에서 가상 원격 main의 문서를 고칩니다. 내 작업 파일이 그대로인지 확인하고 `git fetch origin`과 `git show origin/main`을 실행하세요. 내 변경이 없으면 `git merge --ff-only origin/main`으로 따라갈 수 있습니다. 서로 다른 커밋이 생기면 양쪽 이력을 확인한 뒤 병합합니다. `origin`은 수업 안에 있는 두 번째 저장소입니다. 실제 주소, 인증 정보, 회사 코드를 넣지 마세요. [fetch](https://git-scm.com/docs/git-fetch) · [push](https://git-scm.com/docs/git-push)

## 기록 보관과 이동

| 목적 | 방법 | 담기는 내용 |
| --- | --- | --- |
| 이어서 연습 | 같은 환경에서 다시 열기 | 브라우저 IndexedDB에 명령과 편집을 저장합니다. 파일 경로, 브라우저 정책, 사생활 보호 모드에 따라 사라질 수 있습니다. |
| 다른 기기에서 복구 | 보관함 → 전체 백업 | `galpi/1` JSON에 수업과 자유 실습, 되살릴 활동, 파일 본문과 답이 포함됩니다. 불러올 때 모든 활동을 처음부터 재실행합니다. 한 수업 또는 전체를 골라 확인 후 교체합니다. |
| 복습 · 인쇄 | 보관함 → 학습 기록 | A4용 HTML 진도표입니다. 선택하면 현재 시점까지의 명령, 파일 이름, 퀴즈 답을 추가합니다. 브라우저에서 인쇄하거나 PDF로 저장합니다. |
| 실제 Git으로 옮기기 | Git 번들 | 현재 실습의 로컬 브랜치와 태그에서 도달하는 커밋을 담습니다. 작업 중인 파일, 미등록 변경, 원격에만 있는 이력, 진도 정보는 제외됩니다. |

저장 중지 안내가 나타나면 **그 탭에서 먼저 전체 백업**을 받으세요. 다른 탭이 먼저 저장한 경우 새로고침한 후 필요한 수업만 복구합니다. 기존 상태를 유지해야 한다면 복원 전에도 별도 백업을 받으세요. 백업은 평문입니다. 신뢰하는 파일을 사용하고 공유 전 명령과 과거 파일까지 검토하세요. 제외 규칙이나 추후 삭제로 과거 커밋의 내용이 사라지지 않습니다.

### 번들에서 실제 저장소 열기

첫 수업을 마치고 받은 번들을 예로 듭니다. 실습 화면에 표시되는 실제 브랜치 및 파일 이름을 사용하고 새 폴더에서 진행하세요. 분리된 HEAD는 `git switch -c saved` 등으로 먼저 보관하세요. [브랜치 전환](https://git-scm.com/docs/git-switch) · [번들 복제](https://git-scm.com/docs/git-bundle)

```sh
git clone -b main galpi-select.bundle my-galpi
cd my-galpi
git log --all --graph --oneline
git fsck --strict
```

복제 후 `origin`은 로컬 번들 파일을 가리킵니다. 이 파일에 push할 수 없습니다. 작성자와 시간은 연습용으로 고정했습니다. 호환을 위해 SHA-1 Git 객체와 v2 번들 및 PACK을 생성합니다. ID는 출처를 증명하지 않습니다. [Git 객체](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects) · [번들 형식](https://git-scm.com/docs/gitformat-bundle) · [PACK 형식](https://git-scm.com/docs/gitformat-pack)

## 터미널에서 사용하기

[galpi.mjs](galpi.mjs)는 Node.js 22.13 이상에서 추가 패키지 없이 동작합니다. `run`의 입력은 실습 명령으로만 해석합니다. 새 파일로 출력할 때는 `-o`를 붙입니다. 기존 파일은 덮어쓰지 않습니다. 명령 결과는 표준 오류, 백업이나 조회 데이터는 표준 출력으로 구분됩니다.

```sh
node galpi.mjs --help
node galpi.mjs list
node galpi.mjs start --task select -o a.json
node galpi.mjs run a.json --line "git status" -o b.json
node galpi.mjs run b.json --line "git add hello.py" -o c.json
node galpi.mjs status c.json
node galpi.mjs move c.json --step 1 -o previous.json
node galpi.mjs edit c.json --path hello.py --file hello.py -o edit.json
```

```sh
node galpi.mjs sample -o sample.json
node galpi.mjs check sample.json
node galpi.mjs report sample.json --history -o review.html
node galpi.mjs bundle sample.json --task conflict
node galpi.mjs bundle sample.json --task conflict -o conflict.bundle
```

`answer`의 `--choice`는 1부터 3까지, `move`의 `--step`은 시작점 0부터 세는 활동 순서입니다. JSON 내부의 답 인덱스는 0부터 셉니다. `sample`은 완성된 예시여서 복원하면 선택한 범위의 기록을 교체합니다. `bundle`만 `-o`를 생략하면 내보낼 범위를 미리 보여 줍니다.

## 학습 범위와 한계

- **명령 목록**에서 지원하는 예시를 찾을 수 있습니다. 셸, 사용자 파일 본문, 실제 Git, 외부 프로세스, 네트워크를 실행하지 않습니다. Git을 직접 호출하는 부분은 개발 테스트입니다. 시작 기본 브랜치는 main이며 빈 로컬 실습이나 준비된 가상 원격을 사용합니다.
- 한글·영문·숫자·밑줄로 시작하는 이름과 `.gitignore`를 지원합니다. 경로는 최대 4개 구성 요소, 96자·180바이트입니다. 한 파일은 UTF-8 24 KiB·360줄 이내로 제한하고 LF로 정리합니다. 실행 권한·심볼릭 링크·바이너리 파일·하위 모듈은 지원하지 않습니다.
- 파일 트리별 40개·총 120,000바이트, 수업별 초기 이력을 포함한 100커밋과 브랜치·태그 각 20개를 지원합니다. 수업별 450개 활동·640,000바이트, 전체 2,800개 활동·백업 6 MiB가 상한입니다. 명령 한 줄은 280자, 긴 출력은 약 7,000자에서 잘립니다.
- 상태는 경로별 두 칸 표기이며 이동은 삭제와 추가로 보입니다. [제외 규칙](https://git-scm.com/docs/gitignore)은 `*`, `?`, `**`, 경로, 폴더, `!` 예외를 중심으로 처리합니다. 문자 집합, 이스케이프, 전역 설정을 모두 재현하지 않습니다.
- 변경이 남은 브랜치 전환, 충돌 표시가 있는 파일 등록, 강제 push를 제한합니다. 줄 단위 3방향 병합은 이름 변경 추적과 교차 병합을 지원하지 않으며 실제 Git과 충돌 위치가 달라질 수 있습니다. `pull`은 기본적으로 빨리 감기만 시도합니다. 실패한 실습 동작은 전체가 취소됩니다.
- 수업은 연습용입니다. 진도는 이 버전의 시작 파일과 예시를 바탕으로 다시 계산합니다. 공식 수료나 타인의 실력을 증명하는 자료로 쓰지 마세요.

## 소스와 검증

기존 `hello.py` 예제의 잘못된 출력 구문을 고쳤습니다. `python3 hello.py`를 실행하면 `hello world`가 나옵니다. 외부 Python 의존성은 필요 없습니다. 웹과 CLI 빌드는 예제 파일을 읽어 같은 초기 이력을 사용합니다.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run package
```

`npm test`에는 Node.js 외에 Git이 필요합니다. TypeScript 검사, 생성물 재현, 학습·복구·CLI 테스트, 임시 저장소에서 실제 Git과의 대조를 실행합니다. 모든 수업의 번들을 복제하고 `git fsck --strict`와 트리·부모·파일 내용을 확인합니다. 소스 변경 후 `npm run build`로 실행 파일과 외부 구성 요소 고지를 함께 갱신하세요. `npm run package`는 `dist/Galpi-1.0.0.zip`에 실행 파일, 문서, 예시 백업 및 SHA-256 목록을 만듭니다.

브라우저 검사는 별도입니다. 테스트 전용 환경에서 Playwright 브라우저를 설치하세요.

```sh
npx playwright install chromium firefox webkit
ENGINE=chromium AXE=yes npm run browser
ENGINE=firefox npm run browser
ENGINE=webkit npm run browser
```

직접 파일 열기와 루프백 서버에서 9개 화면 폭, 수업 전 과정, 접근성 규칙 일부, 복구 충돌, 다운로드와 CLI 결과를 확인합니다. 배포판만 받았다면 위 개발 명령은 소스 저장소에서 실행하세요.

## 라이선스와 기여

저장소의 [LICENSE](LICENSE)에 Apache License 2.0 원문이 있습니다. 종전 README와 파일의 표기가 달라 이 문서와 패키지 메타데이터는 기존 LICENSE에 맞췄습니다. [외부 구성 요소와 글꼴의 고지](THIRD_PARTY_NOTICES.txt)도 함께 보관하세요. 변경을 제안할 때는 별도 브랜치에 재현 예제, 테스트와 새 빌드를 포함해 주세요.
