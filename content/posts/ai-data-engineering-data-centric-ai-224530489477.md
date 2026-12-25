---
title: "[AI Data Engineering] Data-Centric AI"
description: "[AI Data Engineering] Data-Centric AI — #Data-CentricAI #AI데이터엔지니어링 #AI엔지니어링 1. Data-Cetnric AI 데이터 중심 AI는 ..."
slug: "ai-data-engineering-data-centric-ai-224530489477"
topic: "ai-agent"
tutorial: "personal-agi"
section: "AI Agent"
order: 9000
tags: ["Data","AI데이터엔지니어링","AI엔지니어링"]
author: "공부기록"
publishedAt: "2026-12-25T15:30:14+09:00"
updatedAt: "2026-12-25T15:30:14+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/224530489477"
sourceId: "224530489477"
sourceCategory: "FDE/AI Agent/ AI"
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

#Data-CentricAI #AI데이터엔지니어링 #AI엔지니어링

​

## 1. Data-Cetnric AI

데이터 중심 AI는 모델의 알고리즘은 고정한 채, 학습에 사용되는 데이터 품질, 일관성, 대표성을 체계적으로 개선하여 AI성능을 높이는 개발 패러다임이다.

​

이미 모델 아키텍처는 충분히 성장했음므로 학습에 사용되는 데이터의 푸질, 일관성, 대표성을 체계적으로 개선하여 AI 성능을 높이는 개발 패러다임이라고 할 수 있다.

​

"my comment"

- 실제 모델은 나날히 발전한다.
- 모델이 좋아져도 노이즈 데이터가 많은 경우 결과물 자체가 저하될 수 있다.
- AI에게 맞는 최적화된 데이터 설계가 필요하다.

​

​

## 2. Model-Cetnric AI vs Data-Centric AI 비교

기존의 방식이 어떤 차이가 있는지 한눈에 비교가 가능하다.

| **구분** | **Model-Centric AI (모델 중심 AI)** | **Data-Centric AI (데이터 중심 AI)** |
| --- | --- | --- |
| **핵심 초점** | 알고리즘 및 신경망 아키텍처 개선 | 학습 데이터의 품질 및 일관성 개선 |
| **데이터 처리** | 주어진 데이터셋을 고저된 상수로 취급 | 데이터를 핵심 엔지니어링 대상으로 보고 지속 수정 |
| **모델 처리** | 파라미터 튜닝, 레이어 추가, 손실 함수 변경 | 검증된 표준 모델을 고정해서 사용 |
| **주요 기법** | 하이퍼파라미터 최적화, 드롭아웃, 규제 | 라벨 일관성 확보, 노이즈 제거, 데이터 증강 |

- Data-Centric AI는 데이터를 어떻게 일관되게 설계할 것인지에 대한 고민

​

## 3. 주요 핵심 기법

Data-Cetnric AI를 구현시에는 주로 다음 네 가지 작업에 집중하낟.

**​**

- **라벨 일관성 확보(Label Consistency):** 여러 작업자가 데이터를 분류하는 경우 기준이 달라 여러 에러가 생길 수 있다. 이를 줄이기 위해 명확한 가이드를 제시하여 데이터 일관성을 유지하여 품질을 향상
- **노이즈 및 이상치 제거(Data Cleaning):** 잘못 표기된 데이터, 중복 데이터, 결측치 등을 걸러내어 모델이 잘못된 패턴을 학습하지 않도록한다.
- **데이터 증강 및 균형 맞추기(Data Augmentation & Balancing**): 실제 현장에서 드물게 발생하지만 치명적인 예외 상황이나 부족한 클래스의 데이터를 합성, 보완하여 편향을 없앤다.
- **실제 환경 반영(Domain Coverage**): 실험실의 깔끔한 데이터가 아니라 실제 서비스 환경의 다양한 변수(조면, 노이즈, 신조어 등)을 포함하도록 데이터셋을 설계한다.

​

ㅇ

[네이버 원문 보기](<https://blog.naver.com/jword_/224530489477>)
