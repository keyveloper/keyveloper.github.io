---
title: "[SAA-C03] Machine Learning 서비스"
description: "[SAA-C03] Machine Learning 서비스 — #개발자의도구들 #AWSComprehend #AWSTranslate #AWSTranscribe #AWSRekognition #AWS..."
slug: "saa-c03-machine-learning-224067301511"
topic: "certification"
tutorial: "certification"
section: "AWS SAA-C03"
order: 290
tags: ["공지사항","Naver Blog"]
author: "공부기록"
publishedAt: "2025-11-06T22:26:32+09:00"
updatedAt: "2025-11-06T22:26:32+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/224067301511"
sourceId: "224067301511"
sourceCategoryNo: 2
sourceCategory: "공지사항"
sourceCategoryPath: ["공지사항"]
sourcePlatform: "naver-blog"
sourceVisibility: "public"
permalink: "/docs/cloud/saa-c03-machine-learning-224067301511/"
---

#개발자의도구들 #AWSComprehend #AWSTranslate #AWSTranscribe #AWSRekognition #AWSTextTract

​

\* AWS SAA 도전기 목록: [https://blog.naver.com/jword\_/224028873217](https://blog.naver.com/jword_/224028873217)

> **🧠 AWS Machine Learning 서비스 요약 **
>
> 출처: Exmptopic

**​**

| **분류** | **서비스** | **주요 기능** | **사용 예시** | **특징/비고** |
| --- | --- | --- | --- | --- |
| 🔤 **텍스트·언어** | **Amazon Comprehend** | 자연어 처리(NLP)감정 분석, 엔티티 추출, 키프레이즈 추출, 언어감지 | 고객 리뷰의 긍정/부정 추출 | Fully ManagedNLP API |
|  | **Amazon Translate** | 다국어 번역 | 웹사이트/앱 다국어지원 | 실시간, 대량 번역 |
|  | **Amazon Transcribe** | 음성 => 텍스트 | 콜센터 통화 기록 텍스트로 | 자동 언어 감지 |
|  | **Amazon Polly** | 텍스트 => 음성 | 오디오 북, | 다양한 언어/목소리 |
|  | **Amazon Lex** | 음성/텍스트 기반 챗봇 | 고객 상담 봇주문 봇 | Alexa 엔진 |
|  | **Amazon Textract** | 문서 이미지에서 text + 구조화 데이터 추출 | 스캔된 PDF에서 표, 폼, 자동 인식 | OCR + 폼/테이블 인식 |
| 👁️ **비전(이미지/영상)** | **Amazon Rekognition** | 이미지/동영상 인식객체, 얼굴, 텍스트, 부적절 콘텐츠 | 얼굴 감지, SNS 콘텐츠 필터링 | S3 영상 분석 기능 통합 |
| 🎧 **음성/대화형 AI** | **Amazon Transcribe + Amazon Comprehend + Lex + Polly 조합** | 음성 -> 텍스트 -> 의미 분석 -> 답변/음성 추출(TTS) | IVR 시스템, 스마트 스피커 | AWS AI 파이프라인 구성 |
| 🧮 **예측/분석형 AI** | **Amazon Forecast** | 시계열 예측(매출, 트래픽, 수요) | 재고, 매출, 방문자 수 예측 | 내부적으로 SageMaker 사용 |
|  | **Amazon Personalize** | 실시간 개인화 | 상품을 본 고객은 .. 추천 | Amazon.com 추천 알고리즘 |
|  | **Amazon Fraud Detector** | 사기 탐지 모델 생성 | 결제 사기계정 해킹 탐지 | SageMaker 기반규칙 + ML 결합 |
| 🔍 **검색/분석형 AI** | **Amazon Kendra** | 자연어 기반 기업용 검색 | 사내 문서, FAQ 검색 | S3/SharePoint 통합 |
| 🧪 **커스텀 모델 학습/배포** | **Amazon SageMaker** | ML 모델을 직접 학습,튜닝, 배포 | 데이터 사이언스, 커스텀 분류기 | Ground Truth(라벨링),Notebook, Endpoint 등 구성요소 포함 |

> **🧩 자주 출제되는 매칭 유형**

| **요구사항** | **정답 서비스** | **키워드** |
| --- | --- | --- |
| 고객 리뷰의 감정(긍정/부정) 분석 | **Comprehend** | Sentiment, Entities |
| 음성 파일을 텍스트로 변환 | **Transcribe** | Speech to Text |
| 텍스트를 자연스러운 음성으로 출력 | **Polly** | Text to Speech |
| 다국어 번역 자동화 | **Translate** | Language Translate |
| 챗봇 구축 | **Lex** | Conversational AI |
| 이미지에서 얼굴, 객체 감지 | **Rekognition** | Vision/Detection |
| 문서에서 표, 키-값 데이터 추출 | **Textract** | OCR + Structured Data |
| 사용자별 맞춤 추천 | **Personalize** | Recommendation |
| 판매·수요 예측 | **Forecast** | Time Series Prediction |
| 결제 사기 탐지 | **Fraud Detector** | Fraud Detection |
| 사내 문서에서 자연어 검색 | **Kendra** | Enterprise Search |
| 커스텀 ML 모델 직접 학습 | **SageMaker** | Build, Train, Deploy |

**​**
