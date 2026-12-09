---
title: "[WEB] JWT Algorithm Confusion - JOAT 인트라넷 (JWKS 미끼)"
date: 2026-12-09 10:04:00 +0900
category: Project
subcategory: SOTI CTF
tags: [Web, CTF, JWT, 출제]
---

앞서 올린 한빛전자 JWT 문제의 확장판으로 출제한 문제입니다. 게시판 하나가 아니라 조직도·전자결재·일정·정책·파일함까지 갖춘 사내 인트라넷이고, **가짜 JWKS 엔드포인트**라는 미끼를 하나 더 깔았습니다.

## 컨셉

JOAT 인트라넷. `guest` / `guest1234`로 로그인하면 RS256 JWT가 발급됩니다. 목표는 역시 **RS256 → HS256 알고리즘 혼동**으로 `role: admin`을 얻어 `/admin/settings`에서 FLAG를 읽는 것입니다.

취약한 검증 로직은 앞 문제와 같습니다. 헤더의 `alg`를 그대로 믿고, RS256이든 HS256이든 같은 RSA 공개키 PEM으로 검증합니다.

```js
if (header.alg === "HS256") {
  const expected = crypto.createHmac("sha256", key).update(signingInput).digest();
  if (!crypto.timingSafeEqual(expected, signature)) throw new Error("invalid signature");
} else if (header.alg === "RS256") {
  if (!crypto.verify("RSA-SHA256", Buffer.from(signingInput), key, signature))
    throw new Error("invalid signature");
}
```

## 미끼 - 가짜 JWKS

이 문제엔 `/.well-known/jwks.json`이 있습니다. 공개키가 여기 노출된 것처럼 보이지만, 함정입니다.

```json
{ "keys": [ {
    "kty": "RSA", "use": "sig",
    "kid": "joat-auth-2024-legacy",
    "alg": "RS256",
    "status": "revoked",
    "n": "wZ3kqd7Jv2lN0pQ8rT1uYxW...(짧고 가짜)",
    "e": "AQAB"
} ] }
```

- `status: "revoked"` — 폐기된 키라고 명시
- `n` 값도 2048비트 모듈러스치고 턱없이 짧은 **디코이**
- 실제 RSA 키페어는 컨테이너가 뜰 때마다 런타임에 새로 생성됨

그래서 이 JWKS를 그대로 HMAC 키로 써봐야 검증을 통과하지 못합니다. `robots.txt`가 `/backup/`, `/api/internal/`, `/admin/`을 `Disallow`로 가리키는 것도 전형적인 정찰 유도용 미끼입니다.

## 의도된 풀이

결국 앞 문제와 같이, **서명 2개 이상을 모아 진짜 모듈러스 N을 복원**해야 합니다.

1. `guest`/`guest1234`로 여러 번 로그인 → 랜덤 `jti` 덕분에 매번 다른 RS256 토큰 (쿠키 `token`은 `httpOnly: false`라 JS로도 읽힘)
2. 서명 2개에서 `gcd`로 N 복원 (`e = 65537`)
3. `(N, e)`로 SPKI PEM을 바이트 단위로 재구성
4. 헤더 `{"alg":"HS256"}`, payload의 `role`을 admin으로 바꿔 PEM을 HMAC 키로 서명
5. 위조 토큰으로 `/admin/settings` → FLAG

JWKS의 가짜 `n`에 낚이지 않고 "공개키는 직접 복원해야 한다"는 걸 깨닫는 게 이 문제의 추가 난관입니다.

## 언인텐 방지로 신경 쓴 것

- JWKS의 키는 폐기·디코이, 실제 키는 런타임 생성 → 노출된 값으로는 위조 불가
- admin 비밀번호는 `crypto.randomBytes(24)` 랜덤 → 평문 로그인 불가
- `/api/v1/users`, `/api/internal/*`, `/backup/*`은 전부 권한/403 처리 → 샛길 없음
- FLAG는 `/admin/settings` 렌더에만 존재

## FLAG

형식은 `SOTI{...}`, whale 인스턴스별 주입입니다.
