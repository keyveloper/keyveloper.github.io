---
title: "postman 사용법 Response받아보기"
description: "postman 사용법 Response받아보기 — #postman #webserver #java웹서버 #postman사용법 #개발자의도구들 AI스쿨 msa기반 java 백엔드 코스 중..."
slug: "postman-response-223459957035"
topic: "backend"
tutorial: "backend-engineering"
section: "Java HTTP 서버"
order: 2300
tags: ["[java]HTTPserver","Naver Blog"]
author: "공부기록"
publishedAt: "2024-05-28T12:10:00+09:00"
updatedAt: "2024-05-28T12:10:00+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/223459957035"
sourceId: "223459957035"
sourceCategoryNo: 95
sourceCategory: "[java]HTTPserver"
sourceCategoryPath: ["[java]HTTPserver"]
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

#postman #webserver #java웹서버 #postman사용법 #개발자의도구들

​

**AI스쿨 msa기반 java 백엔드 코스 중에 공부한 내용을 작성하였습니다**

\* 현재 웹 서버 프로젝트를 진행중입니다. 전체적인 목차를 보시려면 [여기](https://blog.naver.com/jword_/223453720361)에서 참고하세요

[![이미지](/images/naver/223459957035/01-83b8885629ef.jpg)](https://blog.naver.com/jword_/223459957035#)

> 웹 클라이언트

[이전글](https://m.blog.naver.com/jword_/223459905617)을 통하여 웹서버가 어떻게 HTTP request를 parsing하고, HTTP response를 만들어 보내는지 구체적으로 다뤄보았습니다. 저는 웹서버만 만들었기 때문에 클라이언트는 이미 만들어진 유용한 도구들 중 하나를 선택해서 사용하였는데요.

​

오늘은 그중에서 제일 직관적이고 간단하게 웹 클라이언트 역할이 되어줄  postman 을 사용하여 만들어진 webserver가 제대로 동작하는지 알아보았습니다.

> postman 사용하기

우선 기본적으로 postman 사이트에 접속 후 로그인을 진행해주세요.

[![이미지](/images/naver/223459957035/02-187eb79e0930.png)](https://blog.naver.com/jword_/223459957035#)

[![이미지](/images/naver/223459957035/03-a190e54989e2.png)](https://blog.naver.com/jword_/223459957035#)

위 화면에서 좌측 workspace를 클릭 해주세요. 이후 한 번더 My WorkSpacke 클릭.

​

[![이미지](/images/naver/223459957035/04-3dd34f16f395.png)](https://blog.naver.com/jword_/223459957035#)

+ 모양을 클릭하면

[![이미지](/images/naver/223459957035/05-9ff6795a0e9a.png)](https://blog.naver.com/jword_/223459957035#)

새로운 창이 나오는데, 이제 여기에서 서버로 패킷을 만들어 보낼 수 있습니다.

[![이미지](/images/naver/223459957035/06-bdd30e16ad58.png)](https://blog.naver.com/jword_/223459957035#)

[![이미지](/images/naver/223459957035/07-2aa8599f5bb5.png)](https://blog.naver.com/jword_/223459957035#)

여러 메서드를 지원하고 있고, body도 여러 형태로 보낼 수 있어요.

> GET /time 요청 보내기

[![이미지](/images/naver/223459957035/08-f2b19f9b0be0.png)](https://blog.naver.com/jword_/223459957035#)

제가 만든 서버에 GET /time 패킷을 보냈더니, Json으로 된 시간 데이터가 잘 온것을 볼 수 있습니다.

​

이전에 [node js](https://m.blog.naver.com/PostList.naver?blogId=jword_&from=postList&categoryNo=56) 공부할때는 막연하게 **이렇게 요청하면 이렇게 데이터가 오는구나 **수준만 알았는데. 서버를 직접 구현하고 보니, 모든 데이터는 서버에서 가공하여 보낸다는 것을 깨닫게 되었습니다.

​

클라이언트와 서버가 잘 약속만 한다면, HTTP프로토콜로 사실상 모든 데이터 전송이 가능하겠구나 싶기도 하네요.

[![이미지](/images/naver/223459957035/09-718e208807d9.png)](https://blog.naver.com/jword_/223459957035#)

헤더도 보시면 제가 보낸 필드만 잘나오는 걸 보실 수 있습니다.

> 브라우저에서 테스트하기

기본적으로 브라우저 주소창은 GET메서드를 지원합니다. 그럼 브라우저에 직접 요청을 해도 올바르게 데이터가 와야될 것 입니다.

[![이미지](/images/naver/223459957035/10-a69e2389184a.png)](https://blog.naver.com/jword_/223459957035#)

테스트 해보니 문제없이 잘 작동하는 것을 볼 수 있었습니다.
