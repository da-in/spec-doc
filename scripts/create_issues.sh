#!/usr/bin/env bash
# Bootstrap: create GitHub Issues from docs/14 (skip if [F-xx] already exists).
# Issue 본문·AC·진행 상태의 SSOT는 GitHub — 생성 후 gh issue edit / 웹에서 보강한다.
set -euo pipefail

ensure_labels() {
  gh label create "1순위" --color "B60205" --description "즉시 구현" 2>/dev/null || true
  gh label create "2순위" --color "D93F0B" --description "핵심 확장" 2>/dev/null || true
  gh label create "3순위" --color "FBCA04" --description "여유 있으면" 2>/dev/null || true
  gh label create "4순위" --color "C5DEF5" --description "스펙 아웃·mock" 2>/dev/null || true
}

find_issue_number() {
  local id="$1"
  gh issue list --limit 100 --state all --json number,title \
    --jq ".[] | select(.title | test(\"^\\\\[F-${id}\\\\]\")) | .number" | head -1
}

create_issue() {
  local id="$1" priority="$2" name="$3" page="$4" done="$5"
  local existing
  existing="$(find_issue_number "$id")"
  if [[ -n "$existing" ]]; then
    echo "SKIP F-${id}: already #${existing}"
    return 0
  fi
  gh issue create \
    --title "[F-${id}] ${name}" \
    --label "${priority}" \
    --body "$(cat <<EOF
## F-${id}: ${name}

**페이지/영역:** ${page}
**우선순위:** ${priority}
**참고 문서:** \`docs/11_page_routing_split.md\`, \`docs/14_priority_matrix.md\`, \`docs/13_sketch_and_decision.md\`(뷰어 UI)

## 완료 조건

${done}

## 체크리스트

- [ ] UI (해당 시)
- [ ] API / CLI / 빌드 파이프라인 (해당 시)
- [ ] 데모·Step 12 여정에서 확인 가능
EOF
)"
  echo "CREATED F-${id}: [F-${id}] ${name}"
}

ensure_labels

create_issue "01" "1순위" "라우트·페이지 구조 스캔" "역산·빌드" "대상 웹앱 레포에서 라우트·페이지 구조를 스캔해 기능 단위 입력 데이터를 생성한다."
create_issue "02" "2순위" "페이지 컴포넌트·API 호출부 정적 분석" "역산·빌드" "페이지 컴포넌트·API 호출부를 정적 분석해 스펙 메타데이터를 보강한다."
create_issue "03" "1순위" "마크다운·JSON 스펙 자동 생성" "역산·빌드" "스캔 결과를 마크다운·JSON 스펙 산출물로 자동 생성한다."
create_issue "04" "1순위" "npm 패키지 설치" "CLI" "프로젝트에 specbook 패키지를 의존성으로 추가·설치할 수 있다."
create_issue "05" "1순위" "specbook run 로컬 뷰어 실행" "CLI" "\`specbook run\`(또는 동등 명령)으로 로컬 스펙 뷰어가 실행된다."
create_issue "06" "1순위" "specbook build 정적 산출물 빌드" "CLI" "\`specbook build\`로 정적 스펙 뷰어 산출물을 생성한다."
create_issue "07" "2순위" "zero-config 프레임워크 감지" "CLI" "React/Next 등 웹앱 프레임워크를 zero-config로 감지한다."
create_issue "08" "1순위" "package.json specbook 스크립트" "CLI" "package.json에 specbook 실행 스크립트 템플릿을 제공한다."
create_issue "09" "1순위" "좌측 트리 + 우측 상세 뷰어 UI" "뷰어 공통" "Storybook형 좌측 트리·우측 상세 레이아웃이 모든 뷰어 페이지에 적용된다."
create_issue "10" "1순위" "페이지별 기능 트리 사이드바" "기능 탐색" "/browse에서 페이지별 기능 트리 사이드바가 표시된다."
create_issue "11" "1순위" "전역 검색" "뷰어 공통" "헤더 전역 검색으로 기능명·키워드를 검색할 수 있다."
create_issue "12" "1순위" "검색 결과 매칭·경로·있음/없음" "기능 탐색" "검색 결과에 즉시 매칭·경로·있음/없음이 표시된다."
create_issue "13" "1순위" "기능 ID·페이지·경로 목록화" "기능 탐색" "F-xx ID·페이지·경로가 목록·트리에 노출된다."
create_issue "14" "1순위" "기능 상세 카드" "기능 상세" "/features/:id에서 기획 관점 설명·흐름 카드가 표시된다."
create_issue "15" "1순위" "기능·페이지 링크 복사" "기능 상세" "기능·페이지 링크를 복사해 PRD에 붙일 수 있다."
create_issue "16" "1순위" "홈 기능 개수·페이지 맵 요약" "홈" "/ 홈에서 기능 개수·페이지 맵 요약이 표시된다."
create_issue "17" "4순위" "시작하기 온보딩 가이드" "홈" "첫 화면 온보딩 가이드(스펙 아웃·mock 가능)."
create_issue "18" "4순위" "역할별 기능 필터" "홈" "일반 사용자/어드민 역할별 필터(스펙 아웃·mock 가능)."
create_issue "19" "4순위" "Swagger API 링크 연동" "기능 상세" "기능 카드에 Swagger API 링크 연동(스펙 아웃·mock 가능)."
create_issue "20" "4순위" "Storybook 스토리 링크 연동" "기능 상세" "기능 카드에 Storybook 스토리 링크 연동(스펙 아웃·mock 가능)."
create_issue "21" "1순위" "프로덕션·스테이징 딥링크" "기능 상세" "기능 카드에서 프로덕션·스테이징 딥링크로 이동할 수 있다."
create_issue "22" "2순위" "마지막 스캔 시점 표시" "기능 상세" "커밋 해시·빌드 시간 등 마지막 스캔 시점이 표시된다."
create_issue "23" "4순위" "원클릭 실화면 열기" "기능 상세" "원클릭으로 실화면 대조(스펙 아웃·mock 가능)."
create_issue "24" "4순위" "CI 자동 재생성" "CI·배포" "PR·배포 시 specbook 자동 재생성(스펙 아웃·mock 가능)."
create_issue "25" "2순위" "정적 호스팅 URL 배포" "CI·배포" "정적 호스팅 URL로 기획자가 브라우저에서 열람할 수 있다."
create_issue "26" "4순위" "유사·관련 기능 검색" "기능 탐색" "신규 기획 전 유사·관련 기능 검색(스펙 아웃·mock 가능)."
create_issue "27" "1순위" "샘플 Next.js 데모 앱" "시연 타깃" "specbook을 붙인 샘플 Next.js 앱으로 해커톤 시연이 가능하다."
create_issue "28" "3순위" "3분 시연 스크립트 문서" "시연 자료" "설치→실행→목록 확인 3분 시연 스크립트 문서가 있다."
create_issue "29" "3순위" "화면 스크린샷 표시 (UI 슬롯)" "기능 상세" "F-14 상세 카드 하단 Split Preview Panel: empty state, 정적 이미지, Copy image link. 자동 캡처 파이프라인 스펙 아웃."

echo ""
echo "Done."
gh issue list --limit 50 --json number,title,labels --jq '.[] | "#\(.number) \(.title) \([.labels[].name]|join(","))"'
