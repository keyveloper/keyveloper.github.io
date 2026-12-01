---
title: "인터렉티브 웹 구현하기 ease-in-out ::after 글자모션 (5)"
description: "인터렉티브 웹 구현하기 ease-in-out ::after 글자모션 (5) — #인터렉티브웹 #글자모션 웹사이트 디자인 소개 및 학습목표 MASK이미지 모션을 활용하여 회사 소개 페..."
slug: "ease-in-out-after-5-222834874916"
topic: "frontend"
tutorial: "frontend-foundations"
section: "UI 프로젝트"
order: 4250
tags: ["MASK","Naver Blog"]
author: "공부기록"
publishedAt: "2022-08-02T12:00:00+09:00"
updatedAt: "2022-08-02T12:00:00+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/222834874916"
sourceId: "222834874916"
sourceCategoryNo: 52
sourceCategory: "MASK"
sourceCategoryPath: ["MASK"]
sourcePlatform: "naver-blog"
sourceVisibility: "public"
reviewFlags: ["manual-destination-review"]
---

#인터렉티브웹 #글자모션

> 웹사이트 디자인 소개 및 학습목표

[#](https://blog.naver.com/jword_/222834874916#)

** MASK이미지 모션을 활용하여 회사 소개 페이지 만들기**

mask모션을 활용하여 웹사이트를 제작해봅니다. 본글은 패스트 캠퍼스 "최성일"강사님의 강의를 요약한 내용입니다.

​

[이전글](https://blog.naver.com/PostList.naver?blogId=didehdrb21&categoryNo=52&skinType=&skinId=&from=menu&userSelectMenu=true)을 차례대로 보고 오셔야 이해가 빠릅니다

> 이번글에 사용할 언어

[![이미지](/images/naver/222834874916/01-691b746120a1.png)](https://blog.naver.com/jword_/222834874916#)

**CSS**

- ::after 활용하여 모션만들기
- article.on일때 모션이 일어나도록 코드하기

​

​

> CSS

**&::after 만들기**

| h2{ &::after{ content: ' '; display: block; background: #fff; width: 100%; height: 100%; position: absolute; top: 0px; left: -100%; transition: left ease-in-out 1s 0.6s ; } } | **after모션 설정**left: -100% : 로 보냈다가 article.on 될때 left:100%보낼 것.p1 / .p2 똑같이 만들면 되고, transition-delay값을 변경하여 시간차 모션을 만든다.​ |
| --- | --- |

**&::after 만들기**

| h2{ &::after{ content: ' '; display: block; background: #fff; width: 100%; height: 100%; position: absolute; top: 0px; left: -100%; transition: left ease-in-out 1s 0.6s ; } } | **after모션 설정**left: -100% : 로 보냈다가 article.on 될때 left:100%보낼 것.p1 / .p2 똑같이 만들면 되고, transition-delay값을 변경하여 시간차 모션을 만든다.left모션만** ease-in-out** //천천히-빠르게-천천히 움직이는 모션 |
| --- | --- |

** article.on일때 &::after모션 **

| &::after{ content: ''; display: block; background: #fff; width: 100%; height: 100%; position: absolute; top: 0px; left: -100%; transition: left ease-in-out 1s 1.4s ; } | **h2**display:inine-block: //h2의 전체 넓이는 자식요소의 크기가 결정::after모션을 h2에 달아줄 것이다.​**.inner**h1이 inline-block이라도 폰트 속성에 따라 위아래 여백이 남아있는 경우가 있다. 이럴 경우 transform: scaleY(1.3);을 통해 최대한 여백을 채워준다. 특히 아래여백이 많을경우 .p2와의 간격이 넓어진다. |
| --- | --- |

[![이미지](/images/naver/222834874916/02-f27ad358a05c.png)](https://blog.naver.com/jword_/222834874916#)

- inline-block을 적용했지만 위아래 간격이 넓은 것을 볼 수 있다.
- transform-origin : top center; 로 설정해줘야 아래 공백을 없앨 수 있다.

​

[![이미지](/images/naver/222834874916/03-da7e5e2852a9.png)](https://blog.naver.com/jword_/222834874916#)

[![이미지](/images/naver/222834874916/04-947e5cdf6ae6.png)](https://blog.naver.com/jword_/222834874916#)

transform-orign: top center;. (우)

그냥 transform을 적용하면 위 공백쪽으로 글자길이가 커지기 때문에, 반드시 transform-origin 속성을 걸어주자.

**​**

**::before 속성**

| .slogan{ &::before{ content: ''; display: block; border: 1px solid #fff; position: absolute; width: 600px; height: 600PX  top: 0px; right: 0px; *//opacity: 0;* transition: all 1.5s; } } | **::before**흰색 네모선을 만들어준다.aricle.on이 붙을경우 돌려줄 것이다. opacity:0; 을 지정후 article.on 일때 나타나도록 한다 |
| --- | --- |

[![이미지](/images/naver/222834874916/05-517b589508f8.png)](https://blog.naver.com/jword_/222834874916#)

**article.on 모션 지정**

| article.on { h2, .p1, .p2{ &::after{ left: 100%; } .inner{ opacity: 1; } } } | **article.on**h2, .p1, .p2 한번에 모션처리after요소가 좌->우로 이동.inner 글자가 나타나도록 설정 |
| --- | --- |

[#](https://blog.naver.com/jword_/222834874916#)

> 복습

[#](https://blog.naver.com/jword_/222834874916#)

** 짚어갈 포인트**

- **&:;after모션 **
- **ease-in-out 모션 이해하기**

​

이미 예전에 다뤘던 내용이 많아 생략한 부분이 많습니다.. [MUSIC PLAYER](https://blog.naver.com/PostList.naver?blogId=didehdrb21&categoryNo=43&skinType=&skinId=&from=menu&userSelectMenu=true), [SVG UI](https://blog.naver.com/PostList.naver?blogId=didehdrb21&categoryNo=50&skinType=&skinId=&from=menu&userSelectMenu=true) 보고오면 더 이해가 빠를 것입니다.

​
