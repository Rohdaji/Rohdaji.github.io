---
title: "[OPNsense] Suricata"
date: 2026-11-25 18:06:55 +0900
category: Project
subcategory: SOTI 보안 인프라 구축
tags: [OPNsense, Suricata]
---

26/11/24

**\[Suricata settings\]**
**Intrusion Detection**이 우리가 말하는 **Suricata**이다.

사용을 하기 위해서는 **Enabled** 체크
Capture mode : IDS (초기 오탐 방지를 위해 먼저 IDS \> IPS 로 넘어갈 것)
Promiscuous mode : 자기 앞으로 온 패킷이 아니어도 선에 흐르는 모든 패킷을 받는 모드
Interfaces : **LANonboard** (내부망 감시)
Pattern matcher : 룰의 문자열 패턴을 패킷에서 찾는 알고리즘(Default)
Logging :
&nbsp;&nbsp;Enable syslog alerts : **X** (suricata&nbsp; 9.0에서 지원하지않을 예정)
&nbsp;&nbsp;&nbsp;&nbsp;만약 syslog alerts를 키게 되면 suricata에서 공격을 탐지했을때, eve.json, syslog 두군데에 같은 알림이 기록되는데 방화벽에 설치된 Wazuh agent는 eve.json, syslog 등 파일을 수집해 Wazuh server로 보내게되는데 그럼 서버는 하나의 공격 탐지를 2건으로 판단하게된다. 그래서 꼭 Enable syslog alerts 를 꺼야한다. Enable syslog alerts 를꺼도 syslog에 적힌 suricata 탐지 로그만 빠질뿐 방화벽 정책이나 패키지 등 내용은 포함된다.

&nbsp;&nbsp;Enable eve syslog output : **X** (eve.json 내용을 syslog로도 복사)
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;마찬가지로 키게되면 eve.json의 내용이 syslog로 복사가되어서 Wazuh agent가 server에 보내게되고 이때 서버에서는 같은 데이터 2개를 받고 한번의 공격을 2건의 공격으로 탐지하기때문에 반드시 꺼야함.
&nbsp;&nbsp;Rotate log : Weekly(로그 파일을 일주일마다 새 파일로 교체)
&nbsp;&nbsp;Save logs : 4 (교체된 옛 로그를 몇개 보관할지 4개 : 4주)

![Intrusion Detection 설정 화면](/assets/images/posts/opnsense-suricata/01.png)

OPNsense에 내장된 Suricata&nbsp; rulesets 들 중 현재 적용한 룰셋

## IP·도메인 평판 목록: 가볍고 오탐이 거의 없어

알려진 악성 IP와 도메인으로 통신하면 바로 알려 줘. 패턴 검사가 아니라 목록 대조라서 CPU 부담도 적어.

| abuse.ch/Feodo Tracker | 뱅킹 악성코드(Emotet, Dridex 등)의 C2 서버 IP |
| abuse.ch/SSL Fingerprint Blacklist | 악성코드가 쓰는 SSL 인증서 |
| abuse.ch/ThreatFox | 최신 악성코드 IOC (IP, 도메인) |
| abuse.ch/URLhaus | 악성코드를 배포하는 URL |
| ET open/botcc | 봇넷 C2 서버 IP |
| ET open/compromised | 해킹당한 것으로 알려진 IP |
| ET open/drop | Spamhaus DROP, 범죄 조직이 쓰는 IP 대역 |
| ET open/ciarmy | 공격을 자주 하는 것으로 알려진 IP |

## 공격 탐지: 핵심

룰셋내용

| emerging-attack\_response | 공격이 성공한 뒤의 응답 탐지 |
| emerging-exploit | 알려진 취약점 공격 |
| emerging-malware | 악성코드 통신 |
| emerging-coinminer | 채굴 악성코드 (VM이 털리면 제일 흔한 증상이야) |
| emerging-shellcode | 셸코드 실행 시도 |
| emerging-sql | SQL 인젝션 |
| emerging-web\_server | 웹 서버 대상 공격 (나중에 솔루션 서비스를 올리면 필요해) |
| emerging-scan | 포트 스캔, 취약점 스캐너 |
| emerging-phishing | 피싱 사이트 접속 |
| emerging-current\_events | 최근 유행하는 공격 |
| emerging-dns | 악성 DNS 질의, DNS 터널링 |

이 후 Intrusion Detection : Log file을 보면 **\<Warning\>--** 으로 시작하는 경고가 나타났다. 오류는 아니라서 동작에는 크게 지장은 없으나 이유는 다음과 같다.

다운로드 받은 rule 중에는 **두 단계로** 동작하는 룰이 있음,
1\. 룰 A가 수상한 트래픽을 감지하고 그 연결에 **표시(flowbit)**을 해놓음
2\. 룰 B가 flowbit 이 있는 연결만 검사해서 알림을띄움
해당 경고는 룰 B는 로드가 됬는데, 표시를 남기는 룰 A가 없다는 뜻임,
룰 A로 부터 flowbit을 받지 못하기에 룰 B 역시 로드만 되고 동작하지않는 상태라는것이다.
룰 A를 찾아 키는 방법과, 룰 B를 끄는 방식이 있지만 룰 A를 찾아 룰 한 쌍을 맞춰 경고를 해결해보자.

![flowbit 경고가 나온 Suricata 로그](/assets/images/posts/opnsense-suricata/02.png)
