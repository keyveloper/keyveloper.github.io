---
title: "[AI Data Engineering] MinHash, LSH, SimHASH"
description: "[AI Data Engineering] MinHash, LSH, SimHASH — #AI엔지니어링 #데이터엔지니어링 #DataEngineering #MinHash #LSH #SimHash 0. 개요 Data Ce..."
slug: "ai-data-engineering-minhash-lsh-simhash-224530590626"
topic: "ai-agent"
tutorial: "personal-agi"
section: "AI Agent"
order: 9000
tags: ["AI엔지니어링","데이터엔지니어링","DataEngineering","MinHash","LSH","SimHash"]
author: "공부기록"
publishedAt: "2026-12-25T17:17:27+09:00"
updatedAt: "2026-12-25T17:17:27+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/224530590626"
sourceId: "224530590626"
sourceCategory: "FDE/AI Agent/ AI"
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

#AI엔지니어링 #데이터엔지니어링 #DataEngineering #MinHash #LSH #SimHash

## 0. 개요

Data Cetnric AI 파이프라인에서 웹 크롤링이나 대규모 로그 데이터를 수집하다 보면, 글자 하나까지 똑같은 완전 중복뿐 아니라 문자 일부만 수정된 펌글, 어뷰징 리뷰, 템플릿 기반 스팸 같은 유사 중복 데이터가 대량으로 수집된다.

​

이런 중복 데이터를 거르지 않고 LLM 파인튜닝이나 구조화 추출에 투입하면 모델이 특정 패턴에 과적합 되어 불필요한 LLM 추론 비용이 발생한다.

​

수백만 건 이상의 대규모 데이터셋에서 모든 문서 쌍을 일일이 비교하는 것은 연산 시간상 불가능하므로, 압도적인 연산 효율로 유사 중복 문서를 탐지하고 제거하는 핵심 알고리즘을 배운다.

​

## 1. 대규모 유사 중복 제거의 개념 및 설계 목적

유사 중복 제거(Near-Deduplication)는 **텍스트의 표현이나 어순이 미세하게 변형되어도 실질적으로 내용자체는 동일한 유사 문서를 수학적, 확률적 해싱 기법으로 탐지하여 필터링하는 데이터 정제 과정**이다.

​

이 기법들을 도입하는 핵심 목적

- 텍스트 전체를 직접 대조하는 고비용 문자열 비교 대신 짧운 해시 서명으로 압축하여 연산 복잡도와 메모리 사용량을 획기적으로 절감한다.
- 광고성 됍 글이나 기계적으로 변형된 어뷰징 텍스트를 사전에 차단하여 데이터셋의 다양성가 순도를 확보한다.
- LLM 추출 파이프라인에 중복 문서가 반복 유입되는 것을 막아서 API 토큰 비용과 처리 시간을 최적화한다.

​

## 2. MinHash 기법

MinHash(Min-wise Independant Permutations)는 두 문서 집합 간의 유사도를 측정하는 자카드 유사도를 직접 계산하지 않고, 다수의 해시 함수를 적용하여 **추출한 최솟값들의 서명으로 빠르게 근사하는 확률적 해싱 기법**이다.

​

두 문서가 얼마나 비슷한지 측정하는 가장 직관적인 방법은 문서를 단어 또는 문자 단위 조각의 집합으로 만들고, 두 집합의 교집합 크기를 합칩합 크기로 나누는 자카드 유사도를 구하는 것이다. 하지만 문서가 길고 개수가 많아지면 집합 연산 자체가 엄청난 벼옥이 생긴다.

​

MinHash는 이 집합 연산을 단순 정수 비교로 치환한다. 먼저 문서를 K-shingle(연속된 3단어 묶음) 집합 으로 분해한 뒤, 각 조각에 서로 다른 N개의 해시 함수를 적용해 가장 작은 해시값(min-hash) 하나씩을 뽑는다. 이렇게 모인 128개의 숫자가 해당 문서의 고유한 지문이 되며 수학적으로 두 문서의 짐문에서 같은 위치의 숫자가 일치할 확률은 두 문서의 실제 자카드 유사도와 수렴 하므로 긴 원문 대신 짧은 정수 배열만 대조해도 유사도를 초고속으로 판별할 수 있다.

​

​

## 3. LSH (Locality-Sensitive Hashing) 기법

LSH는 고차원 데이터 공간에서 서로 유사한 데이터 포인트들이 높은 확률로 동일한 해시 버켓에 매핑되도록 설계하여, 전체 데이터를 전수 비교하지 않고 후보군만 추리는 인덱싱 기법이다.

​

문서를 짧은 지문으로 압추하더라도, 문서가 1,000만건이라면 결국 1,000만 건끼리 지문 을비교하는 문제를 완벽히 피할 수 없다. LSH는 이 탐색 범위를 좁히기 위해 minHash와 짝을 지어 동작한다.

​

구체적으로 MinHash로 생서된 128개짜리 서명 벡터를 여러 개의 밴드로 쪼개고 각 밴드 단위로 다시 해싱하여 버킷에 넣느나. 두 문서가 전체적으로 비슷하다

​

-- 작성중 --

[네이버 원문 보기](<https://blog.naver.com/jword_/224530590626>)
