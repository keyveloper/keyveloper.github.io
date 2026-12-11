---
title: "Snort 및 Snort Rule Signature"
description: "Snort 및 Snort Rule Signature — #snort #snortrulesignature #스노트 #스노트시그니처 #시그니처기반탐지 1.1 Snort란 Snort는 네트워크..."
slug: "snort-snort-rule-signature-224511482055"
topic: "security"
tutorial: "computer-science-foundations"
section: "Security"
order: 9000
tags: ["Naver Blog"]
author: "공부기록"
publishedAt: "2026-12-10T18:28:00+09:00"
updatedAt: "2026-12-10T18:28:00+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/224511482055"
sourceId: "224511482055"
sourceCategory: "Security"
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

#snort #snortrulesignature #스노트 #스노트시그니처 #시그니처기반탐지

​

## 1.1 Snort란

Snort는 네트워크를 지나는 트래픽을 분석하여, 미리 정의한 조건에 맞는 패킷을 발견하면 경고 및 차단하는 오픈소스 IDS, IPS 시스템이다.

​

여기서 조건에 맞는 하나의 Rule을 정의하는 것인데, 이렇게 정의된 룰을 Snort Rule이라 한다. 룰을 만들때는 특정 기준이 필요하다. 이 때 세우는 기준이 바로 시그니처 이다. 시그니처에는 문자열, TCP 플래그 조합, 통신 방향 연결, 연결 상태, 일정 시간 동안의 발생 횟수 등을 사용 가능하다.

​

**업계의 입지**

Snort는 Rule에 매우 직관적이며 유연한 규칙을 설정할 수 있어 전 세계에서 가장 널리 쓰이는 보안도구가 되었다. 사용 보안 장비, 차세대 오픈소스 엔진도 Snort의 룰 문법을 그대로 호환할 만큼 사실상의 푶준적 지위를 가지고 있다.

## 1.2. 네트워크 배치 구조 (IDS 미러링 모드 vs IPS 인라인 모드)

Snort는 네트워크의 어느 위치(When), 어떻게(how) 연결 시키는지에 따라서 IDS 혹은 IPS가 된다.

​

**IDS 구성: 미러링(Mirroring) 및 패시브(Passive) 모드**

- **미러링****(Mirroring)****:** 네트워크 스위치의 특정 포트를 지나가는 원본 트래픽을 똑같이 복제하여 다른 포트로 보내주는 포트 미러링(SPAN)이나, 광케이블 랜선 중간에 물리적으로 달아서 트래픽을 복사하는 네트워크 탭 구성. Snort는 실제 통신 경로에서 복제본을 받아온다.
- **특징:**
  - 위협 대응: 경고 알림 및 로그 기록
  - 네트워크 영향도: 장비 장애 발생시에 기존 네트워크 통신에 영향 없음
  - 패킷 처리 방식: 복제된 패킷 사본을 전달받아서 분석함

​

**IPS 구성: 인라인(Inline) 및 액티브(Active) 모드**

- **인라인(Inline**): 외부 인터넷망과 내부 서버망이 연결되는 트래픽의 유일한 길목 가운데에 Snort를 물리적으로 끼워넣는 배치 구조이다. 모든 패킷은 Snort를 통과한다.
- 특징:
  - 위협대응: 악성 패킷을 즉시 폐기
  - 네트워크 영향도: 장비 장애나 오탐 발생시에 정상 서비스 통신 방해
  - 패킷 처리 방식: 실제 지나가는 원본 처리

​

​

## 1.3. Snort의 3가지 핵심 동작 모드 (스니퍼, 패킷 로거, NIDS/NIPS)

Snort는 실행시 붕여하는 명령어 옵션에 따라서 다르게 동작한다.

​

- 스니퍼 모드(Sniffer Mode): 네트워크 인터페이스를 지나가는 패킷을 실시간으로 읽어서 화면에 출력한다.
- 패킷 로거 모드(Packet Logger Mode): 수집한 패킷을 화면에 띄우는 대신 저장된 디스크 경로에 파일 형태로 저장한다. 침해 사고 발생 후 원인을 규명하는 포렌식, 트래픽 재현 테스트를 ㅟ한 원본 데이터 확보
- NIDS/NIPS: 가장 핵심으로, 사전에 정의한 설정 파일 및 탐지 규칙(Rule)을 불러와서 패킷을 정밀 검사한다. 규칙과 일치하는 위협이 발견되는 경우 설정에 따라 관리자에게 경고를 보내거나 패킷을 차단.

​

\\

[네이버 원문 보기](<https://blog.naver.com/jword_/224511482055>)
