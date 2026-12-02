---
title: "Burpsuite와 HTTPS"
date: 2026-09-29 19:43:31 +0900
category: Security
subcategory: WEB
tags: [Burp Suite, HTTPS]
---

오늘은 웹해킹의 가장 기본적인 툴인 Burpsuite와 HTTPS 통신 프로토콜에 대해 알아볼 것이다.

HTTP와 HTTPS의 차이가 뭐냐는 질문을 곱씹어보다가 문듯 Burpsuite에서 HTTPS 요청 패킷을 어떻게 평문으로 볼 수 있는지에 대한 의문이 생겼다

먼저 **HTTP**와 **HTTPS**의 차이를 알고가자

**HTTP**는 웹에서 클라이언트와 서버가 데이터를 주고받는 기본적인 통신 규약이다.
80번 포트를 사용하고 모든 데이터를 암호화 되지않은 평문 상태로 전송한다. 이는 스니핑이나 중간자 공격시 세션정보나&nbsp; 중요 정보가 탈취될 수 있는 취약점이 존재한다.

따라서 HTTPS 사용을 권장하는데,

**HTTPS**는 기본적으로 HTTP 통신 규약을 깔고, HTTP에 SSL/TSL이라는 암호화 계층을 덧씌운 프로토콜이다.
443번 포트번호를 사용하고 데이터를 암호화 하여 전송하기 때문에 패킷이 중간에 탈취되더라도 공격자는 내용을 해독할 수 없다.

Burpsuite를 수없이 사용했지만 갑자기 왜 이런 의문이 들었을까 ㅋㅋ..

Burpsuite의 크로미움 브라우저를 사용하면 네트워크 요청 및 응답 패킷을 잡아 평문으로 확인이 가능하다.
HTTPS 요청은 데이터가 암호화되어 중간에서 패킷을 훔쳐도 해독이 불가능한것이 아닌가? 라는 생각은 지극히 정상적이다.

1\. 브라우저에 프록시가 설정되어있기때문에 서버가 아니라 Burp에게 요청을 보낸다.

-   우리가 브라우저에서 "https://google.com"에 접속을 하는것은 사실 구글 서버가 아닌 Burp에게 해당 서버에 요청 해달라고 전달하는 것임 브라우저는 Burp에게 "**CONNECT google.com:443**" 을 보냄

2\. Burp가 진짜 google.com에 에 접속을 함

-   Burp는 google TCP 연결을 하고 TLS 핸드셰이크, 구글 서버가 진짜 구글 인증서를 Burp에게 전달하고 둘이 암호화 키를 만듦
-   구글서버입장에서는 Burp는 하나의 클라이언트일뿐 뒤에 브라우저가 있다는것을 모름
-   Burp와 구글 서버간에 만들어진 키는 두 사이에서 오가는 데이터를 암호화 및 복호화가 가능함

3\. Burp가 브라우저에게 새 인증서를 만들어줌

-   브라우저는 구글서버와 HTTPS 통신을 한다고 생각하므로 Burp는 브라우저와도 TLS 연결을 맺어야함 브라우저는 구글과 연결한다고 생각하기에 구글 인증서를 요청할 것임
-   Burp는 도메인 이름을 google.com으로 적은 새 인증서를 즉석에서 만들고 그 안에 Burp 자신의 공개키를 넣고 Portswigger CA로 서명해서 브라우저에게 전달
-   브라우저는&nbsp; Portswigger CA를 신뢰하도록 설정되어있기에 정상 인증서로 받아들이고 브라우저와 Burp 사이의 암호화 키가 만들어짐

4\. Burp는 브라우저와 Burp 사이의 키, Burp와 구글서버 사이의 키를 둘다 가지고있음

\[요청\]

-   브라우저가 GET / HTTP/1.1, HOST: google.com을 암호화해서 Burp에게 보냄
-   Burp와 브라우저 사이의 키를 통해 복호화 -\> 평문 노출 Proxy, HTTP history 탭에서 확인가능, Intercept 켜져있다면 수정
-   Burp가 브라우저에서 온 요청을&nbsp; Burp와 서버간의 키로 재 암호화해서 구글 서버에 요청
-   Burp 와 서버 사이의 키로 복호화

\[응답\]

-   구글 서버와 Burp 사이의 만들어진 키로 암호화해 Burp에게 응답
-   Burp가 해당 키로 복호화 -\> 응답 평문 노출
-   Burp와 브라우저 사이의 키로 재 암호화해 브라우저에게 응답
-   브라우저는 Burp와 맺은 키로 복호화&nbsp; 이때 브라우저는 구글서버에서 정상적으로 온 응답이라고 판단

**\[curl -v -x http://127.0.0.1:8080 -k https://google.com\]**
**요청 및 응답 부분부분 해석 (전체 X 빠진부분있음)**

![Burp 프록시로 CONNECT 요청을 보내고 200 응답을 받은 curl 출력](/assets/images/posts/burpsuite-https/01.png)

**\*&nbsp;&nbsp; Trying 127.0.0.1:8080... #버프에 접속**
**\> CONNECT google.com:443 HTTP/1.1 #평문으로 CONNECT 요청**
**\< HTTP/1.1 200 Connection established #터널이 열렸다는 버프의 응답**

![127.0.0.1:8080과 연결된 것을 보여주는 curl 출력](/assets/images/posts/burpsuite-https/02.png)

**\* schannel: disabled automatic use of client certificate # TLS 핸드쎄이크**
**\* ALPN: curl offers http/1.1**
**\* ALPN: server did not agree on a protocol. Uses default.**
**\* Established connection to 127.0.0.1 (127.0.0.1 port 8080) #TLS를 맺은 상대가 구글이 아니라 Burp라는것을 확인**

![구글 서버의 301 응답 헤더가 나온 curl 출력](/assets/images/posts/burpsuite-https/03.png)

**\< HTTP/1.1 301 Moved Permanently # 구글이 준 응답을 Burp가 풀었다가 다시 암호화해서 curl에 넘겨준 것**
**\< Location: https://www.google.com/**
**\< Server: gws # 실제 구글 서버가 응답한 게 맞다는 걸 알 수 있음**
