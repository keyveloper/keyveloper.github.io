---
title: "MySql WorkBench 동작원리"
description: "MySql WorkBench 동작원리 — #mysqlworkbench #jword 학습법 이론 학습을 하기 이전, 명심해야할 학습법이 있다. 1.이해가지 않는다고 ..."
slug: "mysql-workbench-222902888227"
topic: "cs"
tutorial: "computer-science-foundations"
section: "프로그래밍 언어"
order: 4040
tags: ["Languages","Naver Blog"]
author: "공부기록"
publishedAt: "2022-10-17T20:42:32+09:00"
updatedAt: "2022-10-17T20:42:32+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/222902888227"
sourceId: "222902888227"
sourceCategoryNo: 39
sourceCategory: "Languages"
sourceCategoryPath: ["Languages"]
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

#mysqlworkbench #jword

> 학습법 이론

학습을 하기 이전, 명심해야할 학습법이 있다.

​

1.이해가지 않는다고 뒤돌아가 다시 보지 말 것

2.외우지 말라

=> 자주 봐서 외워짐을 당하라

=> 구글검색하여 copy and paste하라

3. 이해하는게 중요하다

=> 왜 생겨났는지?

=> 왜 사용하는지?

===> 응용이 가능해진다.

​

> MySql workbench 이해하기

**MySql Workbench 다운로드**

** ** mysqlworkbech 다운로드 방법은 구글링을 통해 알아보도록 하자.(너무나 많다)

**MySql Workbench 개념설명**

처음시작하는 사람일수록 사용하는 이유와 목적에 대해 정확히 알아야한다. 처음 MySql workbench를 다운받고 나서 굉장히 당황스러웠다. 영상에서 본 것처럼 테이블을 만들고 데이터를 넣고 싶었는데, 뭐가 뭔지 하나도 몰라 따로 workbench에 대해 공부했다. 몇개의 포스팅을 통해 workbech를 마스터해볼 수 있을 것이다.

[![이미지](/images/naver/222902888227/01-dce94378b722.png)](https://blog.naver.com/jword_/222902888227#)

[이전글](https://blog.naver.com/jword_/222897662527)에서 RDBMS를 배웠다. RDBMS를 간단하게 데이터가 저장된 서버로 이해하자. **workbech**는 **사용자가 생산한 데이터와 RDBMS를 연결해주는 하나의 도구**로 이해하면 편하다.

​

원래는 sql을 명령어를 사용하여 RDBMS로 데이터를 저장,수정,받아오기 등의 작업을 수행할 수 있는데, workbench는 별도의 sql문을 사용하지 않아도 프로그램내에서 자동으로 sql문을 만들어, RDBMS에 데이터를 보내거나 받아올 수 있다.
