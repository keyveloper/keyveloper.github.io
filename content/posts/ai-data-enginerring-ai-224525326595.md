---
title: "[AI Data Enginerring] AI 데이터 엔지니어링 및 평가 파이프라인 프로젝트 목차"
description: "[AI Data Enginerring] AI 데이터 엔지니어링 및 평가 파이프라인 프로젝트 목차 — #AI데이터엔지니어링 #AI평가파이프라인 0. 개요 프로젝트 목적 AI 엔지니어링에 필요한 자신만의 데..."
slug: "ai-data-enginerring-ai-224525326595"
topic: "ai-agent"
tutorial: "personal-agi"
section: "AI Agent"
order: 9000
tags: ["AI데이터엔지니어링","AI평가파이프라인"]
author: "공부기록"
publishedAt: "2026-12-21T17:15:08+09:00"
updatedAt: "2026-12-21T17:15:08+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/224525326595"
sourceId: "224525326595"
sourceCategory: "FDE/AI Agent/ AI"
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

#AI데이터엔지니어링 #AI평가파이프라인

​

​

## 0. 개요

프로젝트 목적

- AI 엔지니어링에 필요한 자신만의 데이터셋을 구축하는 방법을 배운다.
- 만들어진 데이터셋 기반으로 AI가 창작물을 생성할 때 필요한 지침과 평가 기준을 세운다.
  - 데이터를 신뢰할 수 있는가?
  - 사람이 읽기 쉽게 작성하였는가?
  - 민감한 내용을 노출하지는 않았는가? 등
- 최종적으로 평가물을 사람이 검토하는 것에서 AI가 자동으로 검토까지 완성하는 단계에 도달한다.

​

## 1. 목차

### 1.1. 데이터 중심 AI & 노이즈 필터링: 구조화 추출

- 데이터 설계: Data-Centric AI, 도메인 통합 온톨로지(공통 메타데이터 + JsonB), 엣지케이스 예외 규칙, Annotation Rubric
- 노이즈 필터링: MinHash, LSH, SimHASH(중복 제거), 정규식 휴리스틱 광고/스팸 필터링
- AI Pre-labeling & 환각 통제: Structred Outputs(Pydantic/Json Schema), 근거 인용 강제(evidence\_quote), 문자열 매칭 원문 실종 검증
- **산출물:** 광고 중복 제거 후 원문 근거가 검증된 구조화 팩트 추출기

​

​

### 1.2. 엔티티 정규화 & 하이브리드 지식 DB HTML

- 엔티티 정규화: 2단계 매칭(Blocking -< Fuzzy Matching + 임베딩 코사인 유사도), Canonical ID 병합
- 지식 DB 아키텍처: 하이브리드 DB(PostgreSQL + pgvector), 데이터 부패(staleness) 방지, Current vs snapshot 시계열테이블 분리
- HITL & 품질 측정: Active Learning(불확실성, 이상치 기반 선별 검수), Gold Standard(정답셋), 이관성 지표(Cohen's Kappa, Krippendorff's Alpah) 응용
- **산출물:** 중복 통합 및 시계열 이력이 관리되는 하이브리드 지식 DB & 선별 검수기

​

### 1.3. 글쓰기 데이터셋(SFT/RLHF) & 하이브리드 RAG

- 파인튜닝, 프롬프트 데이터: SFT(지시, 팩트, 원고) 데이터셋 구조 RLHF 선호도 쌍(Chosen vs Rejected), 스타일 경계선 정리
- 합성 데이터(Syntehtic Data): 시드(Seed) 원고 기반 데이터 증강, 데이터 오염(Data Contaminatino) 및 과적합 방지
- 컨텍스트 엔지니어링 : 하이브리든 RAG( 메탇이터 필터 + 벡터 검색 + Re-ranking), 동적 Few-shot 프롬프트 라우팅
- **산출물:** DB 팩트만을 근거로 원하는 문제를 구사하는 RAG 글쓰기 엔진

​

​

### 1.4. 4. RLAIF 자동검수 & 적대적 검증, 자가 교정 루프

- 자동 평가(RLAIF): Constitutional AI(글쓰기 헌법/ 루브릭), CoT기반 다차원 LLM-as-a-Judge(리커트척도 + 감정근ㄱ), NLI(자연어 추론) 기반 사실성 환각 탐지
- 적대적 검증: Red-teaming(부실, 모순, 편향 리뷰 주입 스트레스 테스트)
- 자동화 루프 & 역전파: Self-Correction 상태머신(Langgraph), 골든 세트 회귀 테스트 (Eval),Error analysis 및 Data Flywheel 역전파
- 산출물: 무인 검수, 재작성 및 레드팀 검증을 통과한 End-to-End 자동 발행 파이프라인

[네이버 원문 보기](<https://blog.naver.com/jword_/224525326595>)
