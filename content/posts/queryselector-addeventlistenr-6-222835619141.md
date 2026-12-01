---
title: "querySelector,addEventListenr로 패널 활성화 시키기 (6)"
description: "querySelector,addEventListenr로 패널 활성화 시키기 (6) — #querySelector #querySelectorAll 웹사이트 디자인 소개 및 학습목표 MASK이미지 모션을 활용하여 ..."
slug: "queryselector-addeventlistenr-6-222835619141"
topic: "frontend"
tutorial: "frontend-foundations"
section: "UI 프로젝트"
order: 4240
tags: ["MASK","Naver Blog"]
author: "공부기록"
publishedAt: "2022-08-03T12:00:00+09:00"
updatedAt: "2022-08-03T12:00:00+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/222835619141"
sourceId: "222835619141"
sourceCategoryNo: 52
sourceCategory: "MASK"
sourceCategoryPath: ["MASK"]
sourcePlatform: "naver-blog"
sourceVisibility: "public"
reviewFlags: ["manual-destination-review"]
---

#querySelector #querySelectorAll

> 웹사이트 디자인 소개 및 학습목표

[#](https://blog.naver.com/jword_/222835619141#)

** MASK이미지 모션을 활용하여 회사 소개 페이지 만들기**

mask모션을 활용하여 웹사이트를 제작해봅니다. 본글은 패스트 캠퍼스 "최성일"강사님의 강의를 요약한 내용입니다.

​

[이전글](https://blog.naver.com/PostList.naver?blogId=didehdrb21&categoryNo=52&skinType=&skinId=&from=menu&userSelectMenu=true)을 차례대로 보고 오셔야 이해가 빠릅니다

> 사용하는 언어

[![이미지](/images/naver/222835619141/01-b465e9b555c0.png)](https://blog.naver.com/jword_/222835619141#)

[![이미지](/images/naver/222835619141/02-ea4c060e5233.png)](https://blog.naver.com/jword_/222835619141#)

[![이미지](/images/naver/222835619141/03-6cd68e3589df.png)](https://blog.naver.com/jword_/222835619141#)

[![이미지](/images/naver/222835619141/04-08bbad5cdcdd.png)](https://blog.naver.com/jword_/222835619141#)

**JS**

- querySelector, querySelectorAll을 효율적으로 사용한다.
- addEventListener, classList로 왼쪽 버튼을 활성화 시킨다.

> JS

**DOM요소 찾기**

| const wrap = document.querySelector('main');const panels = wrap.querySelectorAll('section article');const btns = wrap. querySelectorAll('#navi li');**​** | **wrap**main 전채영역**panels**section article //video, .slogan이 들어있는 전체패널**btns**ul.#navi li //클릭시 활성화되는 버튼 |
| --- | --- |

**click이벤트**

| btns.forEach((*btn*,*index*)=>{ *btn*.addEventListener('click', *e*=>{ btns\[*index*\].classList.add('on'); panels\[*index*\].classList.add('on'); })}) | **forEach**배열의 반복문 //forEach(요소,순번)**addEventListener('click',e=>{})**btn=배열 클릭시 이벤트발생**classList**클릭하는 요소(btns,panels)의 순번에 클래스를 on부여 |
| --- | --- |

| btns.forEach((*btn*,*index*)=>{ *for*(i=0 ; i<btns.length; i++){ btns\[i\].classList.remove('on'); panels\[i\].classList.remove('on'); }}) | **classList.remove**for 반복문을 활용하여 패널과 버튼의 class에 on을 제거해준다.for반복문이 계속돌면서 class="on"을 찾고 삭제할 것 |
| --- | --- |

**class="on"제거**

| btns.forEach((*btn*,*index*)=>{ *for*(i=0 ; i<btns.length; i++){ btns\[i\].classList.remove('on'); panels\[i\].classList.remove('on'); }}) | **classList.remove**for 반복문을 활용하여 패널과 버튼의 class에 on을 제거해준다.for반복문이 계속돌면서 class="on"을 찾고 삭제할 것이렇게 해줘야 현재 패널만 "on"클래스 부여가능 |
| --- | --- |

[#](https://blog.naver.com/jword_/222835619141#)

> 복습

[#](https://blog.naver.com/jword_/222835619141#)

** 짚어갈 포인트**

- **qeurySelector효율적으로**
- **addEventListenr ('click')**
- **class="on" 제거하기**

​

이미 예전에 다뤘던 내용이 많아 생략한 부분이 많습니다.. [MUSIC PLAYER](https://blog.naver.com/PostList.naver?blogId=didehdrb21&categoryNo=43&skinType=&skinId=&from=menu&userSelectMenu=true), [SVG UI](https://blog.naver.com/PostList.naver?blogId=didehdrb21&categoryNo=50&skinType=&skinId=&from=menu&userSelectMenu=true) 보고오면 더 이해가 빠를 것입니다.

​
