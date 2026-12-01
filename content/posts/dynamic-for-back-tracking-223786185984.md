---
title: "Dynamic for문 - 백트랙킹 기법 (back tracking)"
description: "Dynamic for문 - 백트랙킹 기법 (back tracking) — #LeetCode #순열과조합 #dynamicfor #백트래킹 #backtracking #dfs #개발자의도구들 only 파이썬 목표 참..."
slug: "dynamic-for-back-tracking-223786185984"
topic: "cs"
tutorial: "computer-science-foundations"
section: "LeetCode"
order: 1340
tags: ["LeetCode","Naver Blog"]
author: "공부기록"
publishedAt: "2025-03-06T18:07:57+09:00"
updatedAt: "2025-03-06T18:07:57+09:00"
draft: false
sourceUrl: "https://blog.naver.com/jword_/223786185984"
sourceId: "223786185984"
sourceCategoryNo: 109
sourceCategory: "LeetCode"
sourceCategoryPath: ["LeetCode"]
sourcePlatform: "naver-blog"
sourceVisibility: "public"
---

#LeetCode #순열과조합 #dynamicfor #백트래킹 #backtracking #dfs #개발자의도구들

​

​

- only 파이썬
- 목표 참고 : [여기](https://m.blog.naver.com/jword_/223768636724)

> dynamic for?
>
> LeetCode(medium 17. Letter Combinations of a Phone Number) 63.1%

문제가 엄청 쉬워보이는데 막상하려고 하니 까다로운 면이 있다.

```text
                                    🤔 각 digit에 해당하는 dic을 만들어서 배열 형태로 저장해서 조합을 만들면 될 것 같다.

🤔 근데 포인터 관리를 어떻게 해야하지??

✅ 자료구조 : dictionary {"2": "abc", ... ,}

✅ [[a, b, c]. [d, e, f]] or ["abc", "def"]
>>> ad, ae, af, bd, be, bf, cd, ce, cf를 만들어야한다.
>>> for문 사용하면 되잖아>

✅ for [a, b, c].. in [[a, b, c], [d, e, f], ...,] or ["abc", "def", ..,]:
       for char1 in [a,b,c]:
            for char2 in [d,e,f]:
                 for char3 in [...]:
                     char1 + char2 + char 3...

>>> 4중첩 for문인데 크기가 작아서 상관은 없을 것 같음
>>> 구현이 문제다

```

근데 이게 생각보다 까다롭다 ...?

​

> 다르게 생각하기

```text
                                    🤔 동적으로 for문을 돌려야하는데 이게 구현이 너무 까다롭다. 좀더 쉬운 방법이 없을까?

🤔 ["abc", "def"]형태를 "abcdef"로 두고 포인터를 체크하면 어떨까?
>>> 그럼 포인터도 digit만큼 동적으로 갯수가 변한다 -> 이 역시 구현이 힘들다.

🤔 idx가 digit = 1 -> 0~2, 2 -> 0~5, 3-> 0~8, 4 -> 0~8인 점을 이용할 수 없을까?

💀 오래 고민해봤는데 결국에는 동적으로 포인터를 생성 해야 한다.
-> 이걸 어떻게 할 수 있을까??

```

> 노가다로 풀어보기

```python
                                    ✅ n = len(digit)

✅ if n == 1 : -> easy
   if n >= 2 : -> difficult for impl

✅ 그냥 if문으로 나눠서 풀어보자 ...

```

```python
                                    class Solution(object):
    def letterCombinations(self, digits):
        """
        :type digits: str
        :rtype: List[str]
        """
        alp = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl", "6": "mno", "7": "pqrs", "8": "tuv", '9': "wxyz"}
        results = []
        strs = []

        n = len(digits)
        if n == 1:
            strings = alp[digits[0]]

            for s in strings:
                results.append(s)

        if n == 2:
            for d in digits:
                strs.append(alp[d])

            for str1 in strs[0]:
                for str2 in strs[1]:
                    results.append(str1 + str2)

        if n == 3:
            for d in digits:
                strs.append(alp[d])

            for str1 in strs[0]:
                for str2 in strs[1]:
                    for str3 in strs[2]:
                        results.append(str1 + str2 + str3)
        if n == 4:
            for d in digits:
                strs.append(alp[d])

            for str1 in strs[0]:
                for str2 in strs[1]:
                    for str3 in strs[2]:
                        for str4 in strs[3]:
                            results.append(str1 + str2 + str3 + str4)
        return results

```

- 도저히 안되겠어서 그냥 노가다로 풀었다.
- 💀❌ 9가 4글자이므로 이 부분을 유의하면서 풀기 !
  - 처음에 for i in range(3)으로 모두 돌려버림
- 이렇게 해도 100 Beats 를 달성했다.
  - 근데 마음에 들지 않아...

> 동적으로 생성되는 for문 어떻게 처리할까?

이번 문제의 핵심사항은 동적으로 생성되는 for문을 어떻게 처리해야하는가에 대한 문제이다. 나는 이 부분을 해결하지 못하였고, 때 마침 입력값이 작았기 때문에 if문으로 나눠서 풀었다. 하지만 이런 풀이방법은 매우 안좋은 풀이방법이다.

-> 문제에서 요구하는 바가 아니다!

​

🗝️ 문제 유형을 찾아보니 이건 Back tracking이다.

- DFS로 풀 수 있다. 생각 조차 못했다...

​

> 백 트랙킹 (back tracking)

- 언제?
  - 입력 n
  - n에 따라 for이 n번 중첩된다.
  - 순열 조합에 특화된 기법

​

```text
                                    ✅ 이전 배열과 현재 배열을 합친다.

✅ 합친 배열을 다음 깊이에 전달한다.

✅ 끝에 도달했다면, 합쳐진 배열을 하나씩 return한다.

```

```python
                                    class Solution(object):
    def letterCombinations(self, digits):
        """
        :type digits: str
        :rtype: List[str]
        """
        if not digits:
            return []

        alp = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl", "6": "mno", "7": "pqrs", "8": "tuv", '9': "wxyz"}
        n = len(digits)

        strs = []

        for d in digits:
            strs.append(alp[d])

        if n == 1:
            result = []
            for s in strs[0]:
                result.append(s)
            return result

        def backtracking(before, path):
            if path == n:
                return before

            curr = alp[digits[path]]

            new_str = []
            for b in before:
                print("b", b)
                for c in curr:
                    new_str.append(b + c)
                    print("c", c)

            path += 1
            maded = backtracking(new_str, path)
            return maded

        result = backtracking(alp[digits[0]], 1)

        return result

```

- 구현했는데 뭔가 아쉽다
  - gpt 피셜 backtacking이 맞기는한데 조금 다른 형태라고 한다.

​

> 제대로 문제풀기

```python
                                    ✅ 모든 각 문자열에 대해 깊이를 생성한다.

🗝️ 내가 작성한 코드는 ["a", "b", "c"]를 넣어서 ["ad", "ae", "af", "bd", ...] 를 만들고
다시 넘겨서 ["adg", ...] 형태를 만든 후 마지막에 return한다.

👉 반면, 아래 코드는 ["a", "b", "c"]가 주어지면 "a", "b", "c"각각 따로 탐색이 이루어진다.

>>> dfs(idx, string)
>>> dfs(1, "a") dfs(1, "b") ,dfs(1, "c") 이런식으로 말이다.

👉 결론적으로 len(string) == len(digits)가 되는 순간 해당 String은 res에 넣어준다.
>>> 각각 개별적으로 문자열을 만든 후 res에 넣어주는 방식

```

```python
                                    class Solution(object):
    def letterCombinations(self, digits):
        """
        :type digits: str
        :rtype: List[str]
        """
        if not digits:
            return []

        alp = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl", "6": "mno", "7": "pqrs", "8": "tuv", '9': "wxyz"}
        n = len(digits)
        result = []

        def backtracking(i, strs):
            if len(strs) == n:
                result.append(strs)
                return

            for c in alp[digits[i]]:
                backtracking(i + 1, strs + c)

        if digits:
            backtracking(0, "")

        return result

```

​
