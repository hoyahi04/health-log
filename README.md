# 건강기록 (health-log)

인체 그림에 아픈 곳을 표시하고, 정신·사회적 건강과 생활 습관을 매일 기록하는 개인용 웹사이트예요.

## 기능 (1단계)
- **오늘 기록**: 앞/뒤 인체 그림에서 부위를 눌러 통증 강도(1~5), 느낌(뻐근함·찌릿함 등), 메모를 남겨요. 강도에 따라 색이 진해져요.
  - 정신: 기분·스트레스·불안(1~5), 한 줄 일기
  - 사회: 만난 사람 수, 대화의 질, 외로움
  - 생활: 수면, 운동, 음주, 복용 약
- **달력**: 날짜별 기록과 세 영역 상태를 점으로 보고, 눌러서 수정해요.
- **통계**: 한 달간 자주 아팠던 부위 히트맵, 영역별 점수 추이(14/30/90일), 수면 시간 그래프
- **백업**: JSON 내보내기/가져오기, 전체 삭제

## 3D 인체 모델
- 모델: [MakeHuman](https://github.com/makehumancommunity/makehuman) 기본 메시 (CC0 1.0). 눈썹·머리카락·생식기 같은 보조 메시는 뺐어요.
- 부위 구분: `tools/segment.py`가 관절 위치를 기준으로 면마다 부위를 정해서 `public/models/body.bin`을 만들어요.
  ```bash
  # 남성 체형 (MakeHuman macrodetails 타깃, 인종 3종 균등 혼합)
  T=makehuman/data/targets/macrodetails
  python3 tools/segment.py path/to/base.obj public/models \
    $T/asian-male-young.target:0.3333 $T/african-male-young.target:0.3334 $T/caucasian-male-young.target:0.3333
  ```
  부위 구분은 기본 메시 기준으로 계산하고, 출력 좌표에만 체형 타깃을 적용해요.
- 렌더링: three.js (돌리기·확대, 누르면 부위 선택, 통증 강도에 따라 피부색이 변해요)

## 데이터와 개인정보
기록은 **브라우저의 localStorage에만** 저장돼요. 이 레포나 서버로는 아무것도 전송되지 않아요.
기기 간에 옮기려면 백업 탭에서 내보낸 JSON을 다른 기기에서 가져오세요. 백업 파일은 레포에 커밋하지 마세요 (`.gitignore`에 등록되어 있어요).

## 개발
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ 생성
```

## 배포
`main`에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가 GitHub Pages로 배포해요.
Settings → Pages → Source를 **GitHub Actions**로 설정해야 해요.
비공개 레포에서 Pages를 쓰려면 GitHub Pro(학생은 GitHub Education으로 무료)가 필요해요.

## 다음 단계 (예정)
- 로그인 + DB 동기화(Supabase 등)로 폰/PC 같이 쓰기
