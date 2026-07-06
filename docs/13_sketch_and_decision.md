# Step 13. 스케치 및 결정

> 목적: 화면 설계안을 **각자 그려본 뒤** 팀이 맞추고, **최종 스케치만** 남긴다.

> **Guide:** (Step 02처럼 **대면 워크숍**으로 진행. Agent가 대신 채우지 않는다.)  
> 1. **각자** AI(v0, Bolt.new, Cursor 등)에게 `docs/11`·`docs/12`을 참고해 **페이지별 화면 스케치**를 그려본다.  
> 2. 팀이 스케치를 **공유**하고, 레이아웃·흐름·느낌을 **이야기**한다.  
> 3. 합의된 **최종 스케치**만 이 문서에 등록한다.  
> - 스케치 생성·비교는 각자·팀에서 한다. 이 문서에는 **결정 결과**만 적는다.  
> - v0·Bolt.new 등에 넘길 문장은 `docs/11`·`docs/12`을 참고해 각자 AI에게 요청하면 된다.  
> - 여러 후보 중 **팀이 고른 것**만 적는다. 개인 스케치 전부를 문서에 옮기지 않는다.

## 최종 스케치

> **Lazyweb 최종 시안 (단일 SSOT):** Shell + Mini Map + 기능 상세 Split Preview Panel 통합 리포트  
> **링크:** https://www.lazyweb.com/report/lazyweb/1ccb6a65-cd9a-444a-815f-f5c0f6ca0929/?source=create  
> **한 줄 요약:** Storybook Shell·홈 미니 맵·`/features/:id` Split Preview(F-29)를 한 리포트에서 구현. 추천 bet **Split Preview Panel**.

> *(참고)* Shell+Mini Map 단독 검토 리포트는 비최종: `bfa1f620-…` — 구현·Agent는 위 최종 링크만 따른다.

### 뷰어 공통 — Storybook Shell (F-09, F-10, F-11)

> **선택:** 최종 리포트 내 Shell — 페이지 그룹 트리 + 헤더 전역 검색 + 우측 상세  
> **한 줄 요약:** 모든 라우트에서 동일 AppShell; 사이드바는 페이지 노드(홈·탐색·상세) 아래 F-xx 자식.

### 페이지 1: 홈 — Shell + Mini Flow Map (F-16)

> **선택:** 최종 리포트 — **`/`만** Step 12 미니 플로우 맵  
> **한 줄 요약:** 우측 패널에 홈→탐색→상세 미니 맵 + 기능·페이지 통계.

### 페이지 2: 기능 탐색 (F-10, F-12, F-13)

> **선택:** 최종 리포트 Shell — 페이지별 기능 트리 + 검색 결과 경로·있음/없음  
> **한 줄 요약:** `/browse`는 Shell 우측에 트리·목록·검색 매칭.

### 페이지 3: 기능 상세 — Split Preview Panel (F-14, F-29, F-15, F-21)

> **선택:** 최종 리포트 추천 bet — **Split Preview Panel** (스펙 아래 Screen preview)  
> **한 줄 요약:** F-14 마크다운 아래 F-29 preview 패널; Copy image link · Open full · Open staging(F-21); 캡처 없으면 empty state.

## 합의 사항

> 스케치 토론에서 팀이 맞춘 내용

- **디자인 방향:** Lazyweb 최종 리포트(`1ccb6a65`) 하나로 통일 — Storybook Shell + 홈 미니 맵 + Split Preview Panel. Command-First·전체 Map Home·Shell 단독 리포트는 채택하지 않음.
- **공통 UI 규칙:** 헤더 전역 검색(F-11), 페이지 그룹 트리(F-10), breadcrumb·경로 컬럼, PRD용 링크 복사(F-15).
- **구현 시 유의:** F-29는 **UI 슬롯**만 Step 14 3순위; 정적·수동 이미지로 시연 가능. 자동·반자동 캡처 파이프라인은 이번 MVP 스펙 아웃. F-21(라이브 스테이징)과 F-29(공유용 캡처) 역할 분리.
