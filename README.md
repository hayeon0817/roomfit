# roomfit — 공간 기반 AI 인테리어 & 멀티스토어 원스톱 커머스

## 언제든 바로 열어서 보기 (Mac)

### 1. 더블클릭으로 바로 실행 (가장 쉬움)
프로젝트 폴더의 **`RoomFit_실행하기.command`** 파일을 더블클릭하면 자동으로 로컬 서버가 켜지고 브라우저에 `http://localhost:4173` 앱이 열립니다.
*(처음 실행 시 macOS 보안 안내가 뜨면 파일을 우클릭 → `열기`를 선택해 주세요.)*

### 2. 터미널로 실행
```bash
cd /Users/hayeon/Downloads/interior
npm run dev
# 또는 프로덕션 미리보기
npm run build && npm run preview -- --port 4173 --open
```

### 3. 앱처럼 설치해서 쓰기 (PWA)
브라우저에서 `http://localhost:4173`을 연 뒤:
- **Chrome**: 주소창 오른쪽 **`설치(앱으로 설치)`** 아이콘 클릭
- **Safari**: 상단 메뉴 **`파일 → Dock에 추가`** 클릭

### 4. 핸드폰·외부에서도 열리는 영구 URL로 배포하기
`npm run build` 후 생성된 **`dist/`** 폴더를 [Netlify Drop](https://app.netlify.com/drop)이나 Vercel에 드래그 앤 드롭하면 바로 영구 HTTPS 주소가 발급됩니다.
