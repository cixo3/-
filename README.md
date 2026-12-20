# moodlist — Playlist Studio

서버 없이 HTML, CSS, JavaScript로 작동하는 플레이리스트 편집기입니다.

## GitHub Pages 배포하기

1. 내려받은 ZIP 파일의 압축을 풉니다.
2. GitHub에서 본인이 만든 저장소에 들어갑니다. 무료 개인 계정에서 Pages를 이용하려면 일반적으로 Public 저장소를 사용합니다. 소스가 공개되므로 개인 정보나 개인 음악 파일은 저장소에 올리지 마세요.
3. `Code` 탭에서 `Add file → Upload files`를 누릅니다. 비어 있는 저장소에서는 `uploading an existing file` 링크를 누릅니다.
4. 압축을 풀어 나온 **index.html, style.css, script.js** 파일을 선택합니다. README.md는 선택 사항입니다. 폴더나 ZIP 자체가 아니라 파일을 업로드하세요.
5. `Commit changes`를 눌러 저장합니다.
6. 저장소의 `Settings → Pages`에서 Source를 `Deploy from a branch`로 설정합니다.
7. Branch에서 `main` (실제 기본 브랜치가 다른 경우 해당 브랜치), 폴더에서 `/(root)`를 선택하고 `Save`를 누릅니다.
8. 배포가 끝나면 Pages 설정에 표시된 사이트 주소를 열어 주세요. 일반적으로 https://사용자명.github.io/저장소명/ 형태입니다.

공식 가이드: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 기능

- 여러 오디오 파일 추가, 네이티브 오디오 플레이어, 이전/다음 곡
- 개별 YouTube 영상 링크를 등록하고 공식 삽입 플레이어로 재생
- 제목/아티스트 편집, 곡 순서 조정 및 삭제
- 4개 배경 테마, 직접 배경 이미지 업로드, 색상, 어둡기, 확대, 글꼴, 제목 크기 및 정렬
- 커버, 곡 목록, 현재 재생 곡의 세 레이아웃
- 16:9 (1920×1080), 1:1 (1080×1080), 9:16 (1080×1920)
- PNG/JPG 이미지 저장과 오디오 포함 WebM 또는 MP4 영상 저장

## 알아두기

- `index.html`을 직접 열어 디자인과 로컬 오디오를 사용할 수도 있습니다. YouTube 삽입 영상은 HTTPS로 배포된 사이트에서 테스트하세요.
- 업로드한 음악과 배경 이미지는 브라우저 내에서만 처리되며 GitHub나 별도 서버에 전송되지 않습니다. YouTube 링크는 해당 공식 플레이어에 연결됩니다.
- 영상 저장은 브라우저 지원 형식으로 실시간 녹화합니다. Chrome/Edge 사용을 권장하며 영상이 끝날 때까지 탭을 열어 두세요. 최대 60분이며 긴 영상은 기기 메모리나 저장 공간에 따라 실패할 수 있습니다.
- YouTube 영상 음원은 다운로드하거나 내보내지 않습니다. 일부 영상은 소유자 설정으로 삽입 재생이 제한되어 YouTube에서 직접 열어야 합니다. YouTube 곡 정보는 직접 입력합니다.
- 곡 목록 디자인의 공간이 부족하면 나머지 곡 수로 요약됩니다. 곡별 동적 표현은 '현재 재생 곡' 레이아웃을 선택하세요.
- 편집 프로젝트는 자동 저장되지 않습니다. 새로고침 전에 결과물을 저장하세요.
- 음악 파일 재생 및 디코딩 지원은 브라우저마다 다릅니다. MP3 또는 WAV를 권장합니다.
- 본인이 만든 음악, 이미지 또는 사용 권한이 있는 파일을 사용하세요.

## 소스 파일

- index.html: 화면 구성
- style.css: 화면 디자인 및 반응형 레이아웃
- script.js: 플레이리스트, 재생, 캔버스 디자인 및 내보내기 기능
