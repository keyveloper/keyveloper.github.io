---
title: "보안 관제 업무시 활용하는 웹페이지들 (ipconfig, whois)"
description: "보안 관제 업무시 활용하는 웹페이지들 (ipconfig, whois) — #보안관제 #ipconfig #Whois #virustotal ipconfig 사이트의 목적 IP 주소의 위치와 네트워크 정보를 조..."
slug: "ipconfig-whois-224444917268"
topic: "security"
tutorial: "computer-science-foundations"
section: "Security"
order: 9000
tags: ["Naver Blog"]
author: "공부기록"
publishedAt: "2026-10-17T20:21:19+09:00"
updatedAt: "2026-10-17T20:21:19+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/224444917268"
sourceId: "224444917268"
sourceCategory: "Security"
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

#보안관제 #ipconfig #Whois #virustotal

​

> ipconfig

**사이트의 목적**

IP 주소의 위치와 네트워크 정보를 조회하는 사이트다. IP 주소나 도메인을 입력하면 국가, 지역, 인터넷 서비스 제공업체(ISP), 네트워크 식별 번호(ASN), IP 대역등 확인이 가능하다. 별도의 검색없이 조회하면 현재 접속에 사용된 공인 IP주소를 보여준다.

​

[![이미지](/images/naver/224444917268/01-0082d3fc6014.png)](https://blog.naver.com/jword_/224444917268#)

[![이미지](/images/naver/224444917268/02-24d465fcbb89.png)](https://blog.naver.com/jword_/224444917268#)

- ASN: 해당 IP와 관련된 자율 시스템(AS)의 식별 번호이다.
  - IP들이 어떤 통신사, 클라우드 등의 네트워크에 속하는지 확인할 때 사용한다.
- Network vs 내 아이피 주소
  - 내 아이피주소: 현재 사이트에 접속시 외부에서 보이는 공인 IP.
    - 내 접속 주소를 확인하거나 방화벽 허용 목록에 등록할 주소를 확인할 때 사용한다.

​

**​**

**​**

**어떻게 업무에 활용하는가?**

보안관제에서는 로그에 나타난 IP주소의 배경을 파악하는데 활용될 수 있다.

​

예를들어 특정 IP에서 로그인 실패가 반복되면 해당 IP의 국가와 네트워크 정보를 확인하여 평소 접속 패턴관 다른점은 없는지 비교항여 추가 조사 여부를 결졍할 수 있다.

- 국내쪽에서 로그인되던 아이디가 갑자기 해외 쪽에서 다수의 로그인 접속 시도

​

다만 조회되는 정보는 추정 정보이다. VPN이나 프록시를 사용한 경우 부정확할 수 있다.

​

> Whois

**사이트의 목적**

Whois는 한국인터넷진흥원(KISA)이 제공하는 인터넷 주소 정보 검색 사이트이다. **도메인, IP 주소, AS 번호**를 입력하여 해당 인터넷 주소의 등록,관리 정보를 확인할 수 있다.

​

조회 대상과 정보 공개 범위에 따라 IP주소의 관리 기관과 할당 대역, 도메인의 등록일, 만료일 네임서버 등의 정보를 확인할 수 있다.

​

**어떻게 업무에 활용하는가**

보안관제에서는 로그에서 발견한 의심스러운 IP 주소나 도메인의 등록 배경과 관리 주제를 파악하는데 사용한다.

​

예를들어 특정 IP에서 공격이 반복되면 해당 주소를 관리하는 기관과 공개된 연락처를 확인하여 사고 신고에 활용할 수 있다.

​

[![이미지](/images/naver/224444917268/03-cc127f542c51.png)](https://blog.naver.com/jword_/224444917268#)

다만 조회 결과에 표기된 기관이 실제 공격자를 의미하지는 않는다.

​

보안관제가 주로 보는 데이터

- 피싱 의심:
  - Creation Date
    - 최근이라면 의심해볼만함
- 도메인 탈취 변조 의심
  - Updated Date, Name Server, Domain Status
    - 이상현상 시점과 등록 정보 갱신 시점이 가까운 경우 관련 변경을 체크한다.
    - 기존 네임서버와 현재 값이 다르고 승인된 작업도 없다면 무단 변경 가능성을 조사한다
    - 갱신날짜 만으로 변경 내용을 알 수 없어, 과거 기록과 관리자 작업 이력을 비교한다.
- 악성 도메인을 신고할때
  - Register, Register Abuse Contact
    - 등록대행자와 악용 신고 연락처를 확인한다. 피싱 페이지 주소, 발견 시각, 사칭 대상, 화면 등 근거를 정리하여 해당 업체의 신고 절차에 따라 전달
- DNS 보안 설정 점검
  - DNSSEC
    - unsigned라면 등록 정보상 DNSSEC 서명 위임이 설정되지 않은 상태로 해석한다. 자체 도메인 점검이라면 DNS 운영 담당자에게 적용 여부와 구성을 확인한다. 다른 사이트를 조사할 때는 이 값만으로 악성이라고 판단하지 않는다.

​

​

---

​

전체 key가 의미하는 것

| **키 이름** | **의미** |
| --- | --- |
| Domain Name | 조회한 도메인 이름 |
| Registry Domain ID | 도메인 등록부에서 해당 도메인을 구분하는 고유 식별자 |
| Registrar WHOIS Server | 등록대행자가 운영하는 WHOIS 조회 서버 주소 |
| Registrar URL | 등록대행자의 웹사이트 주소 |
| Updated Date | 도메인 등록 정보가 마지막으로 갱신된 시점. 웹사이트 내용의 수정일은 아니다. |
| Creation Date | 도메인 등록 기록이 생성된 시점 |
| Registry Expiry Date | 등록부에 기록된 도메인의 만료 예정 시점 |
| Registrar | 도메인 등록·갱신 등을 처리하는 등록대행자. 도메인 소유자와는 다르다. |
| Registrar IANA ID | 등록대행자를 구분하는 고유 식별 번호 |
| Registrar Abuse Contact Email | 도메인 악용 문제를 등록대행자에게 신고하는 이메일 주소 |
| Registrar Abuse Contact Phone | 도메인 악용 문제를 등록대행자에게 신고하는 전화번호 |
| Domain Status — clientDeleteProhibited | 등록대행자가 도메인 삭제를 제한한 상태 |
| Domain Status — clientTransferProhibited | 등록대행자가 다른 등록대행자로의 도메인 이전을 제한한 상태 |
| Domain Status — clientUpdateProhibited | 등록대행자가 도메인 등록 정보 변경을 제한한 상태 |
| Name Server — NS1.NAVER.COM | 해당 도메인의 DNS 정보를 담당하도록 등록된 권한 네임서버 |
| Name Server — NS2.NAVER.COM | 함께 등록된 또 다른 권한 네임서버 |
| Name Server — NS3.NAVER.COM | 함께 등록된 또 다른 권한 네임서버. 이름의 숫자가 우선순위를 의미하지는 않는다. |
| DNSSEC | DNS 데이터의 출처·무결성을 검증하는 DNSSEC의 위임 상태. unsigned는 서명 위임이 설정되지 않았다는 표시다. |
| URL of the ICANN Whois Inaccuracy Complaint Form | WHOIS 등록 정보가 부정확할 때 신고하는 ICANN 페이지 주소 |
| Last update of whois database | WHOIS 데이터베이스의 갱신 시각. 해당 도메인의 등록 정보 변경 시점과는 구분한다. |

[네이버 원문 보기](<https://blog.naver.com/jword_/224444917268>)
