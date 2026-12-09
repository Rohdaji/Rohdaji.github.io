---
title: "[WEB] EJS SSTI - 스마트 학생증 발급소"
date: 2026-12-09 10:06:00 +0900
category: Project
subcategory: SOTI CTF
tags: [Web, CTF, SSTI, 출제]
---

SOTI CTF에 출제한 EJS 템플릿 인젝션(SSTI) 문제입니다. 우석대학교 "스마트 학생증 발급소"를 가장했습니다.

## 컨셉

이름·학과·자기소개(bio)와 증명사진을 넣으면 학생증 카드를 만들어 줍니다. "자기소개란이 서식(템플릿 효과)을 지원한다"는 명목으로, 개발자가 **bio를 서버에서 EJS로 한 번 렌더**한 뒤 카드에 끼워 넣습니다. 여기서 SSTI가 터집니다.

- 취약점: Server-Side Template Injection (EJS)
- 목표: bio에 EJS 구문을 주입해 서버의 `flag.txt`를 읽기
- 의도된 payload: `<%- include('flag.txt') %>`

## 동작 원리

입력 3개 중 `name`/`major`는 **데이터로 바인딩**되어 안전하고, `bio`만 **템플릿으로 컴파일**되어 터집니다.

```
bio ─────────────▶ ejs.render(bio, {}, {root, filename})   ← ★ SSTI ★
                      결과 문자열 R
name, major, R ─▶ res.render('student_card', { name, major, bio: R })
                    name  → <%= name %>   (이스케이프, 안전)
                    major → <%= major %>  (이스케이프, 안전)
                    R     → <%- bio %>    (렌더 결과를 그대로 출력)
```

- `<%= x %>` : HTML 이스케이프 출력 → 주입 불가
- `ejs.render(bio)` : bio를 "코드"로 컴파일 → `<% %>`, `<%= %>`, `<%- %>`가 실행됨
- `include()`가 상대경로를 해석하도록 `filename`(`views/student_card.ejs`)·`root`(`views/`)가 지정돼 있어 `include('flag.txt')`는 `views/flag.txt`로 해석됨

## 의도된 풀이

1. bio에 `<%= 7*7 %>` 입력 → 카드 BIO 칸에 `49`가 나오면 SSTI 확정
2. bio에 payload 입력:

```ejs
<%- include('flag.txt') %>
```

3. 학생증 카드 BIO 칸에 `flag.txt` 내용이 그대로 렌더되어 노출

`include`의 인자는 **따옴표로 감싼 문자열**이어야 합니다. `include(flag.txt)`처럼 쓰면 `flag is not defined` 에러가 납니다.

## 언인텐 방지로 신경 쓴 것

EJS SSTI는 본질적으로 임의 JS 실행(RCE)까지 됩니다. 그래서 "RCE 차단"이 아니라 **"터져도 피해를 이 컨테이너·이 FLAG로만 국한"**시키는 격리 전략으로 설계했습니다.

- FLAG는 빌드 시 `STATIC_FLAG`로 넣고, 컨테이너 시작 때 `views/flag.txt`로 기록 후 env unset → `process.env.FLAG`는 빈 값
- 사진 업로드는 디스크에 저장하지 않고 메모리 검증 후 `data:` URI로만 사용 → 웹셸 경로 없음 (확장자·MIME·시그니처 3중 검증, 이중확장자·널바이트 거부)
- CSP(`script-src 'self'`)로 bio가 그대로 출력돼도 스크립트 실행 차단
- `express.urlencoded({ extended: false })` + 본문 64kb 제한으로 프로토타입 오염 표면 축소
- 비루트(`ctf`) 실행

`include('flag.txt')`든 `process` 기반 파일 읽기든 **최종적으로 같은 FLAG**만 얻습니다. 컨테이너엔 다른 비밀값이 없습니다.

## FLAG

형식은 `SOTI{...}`, 전 참가자 공통 고정값(static)입니다.
