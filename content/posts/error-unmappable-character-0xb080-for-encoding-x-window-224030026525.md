---
title: "[error] unmappable character (0xB080) for encoding x-windows-949`:16:37-0`"
description: "[error] unmappable character (0xB080) for encoding x-windows-949`:16:37-0` — 에러 설명 상황: Java로 println에 한글 입력시 발생함 이유: 인코딩 에러 - 한글 인코딩 안돼서 깨짐 해..."
slug: "error-unmappable-character-0xb080-for-encoding-x-window-224030026525"
topic: "backend"
tutorial: "backend-engineering"
section: "웹 서버"
order: 480
tags: ["webserver","Naver Blog"]
author: "공부기록"
publishedAt: "2025-10-02T20:35:27+09:00"
updatedAt: "2025-10-02T20:35:27+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/224030026525"
sourceId: "224030026525"
sourceCategoryNo: 122
sourceCategory: "webserver"
sourceCategoryPath: ["webserver"]
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

> 에러 설명

**상황**: Java로 println에 한글 입력시 발생함

**이유**: 인코딩 에러 - 한글 인코딩 안돼서 깨짐

​

> 해결

build.gradle 파일에 아래 코드를 추가한다.

​

```text
                                    tasks.withType(JavaCompile) {
    options.encoding = 'UTF-8'
}

```

​
